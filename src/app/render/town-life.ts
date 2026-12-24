import {
  Group,
  InstancedMesh,
  type Material,
  type Mesh,
  Object3D,
} from "three/webgpu";
import type { Fighter } from "../sim/fighter";

/** Les poules : leur coin de rue (x, z), hors des passages étroits */
const HENS = [
  [-19.6, 5.3],
  [-20.9, 6.0],
  [-9.4, 4.0],
  [-14.2, 15.9],
  [2.9, 8.6],
  [13.9, 3.6],
  [23.8, 10.6],
  [10.6, -16.2],
] as const;
/** Une poule s'écarte de qui s'approche à moins de `SCARE` mètres */
const SCARE = 2.6;
const FLIGHT = 1.4;

/** Le cou, dans le modèle des bêtes : là où la tête pivote (m) */
const NECK = { y: 1.1, z: 0.5 };
/** Les bêtes dont la tête bouge : place, sens (rad), taille, jusqu'où elle descend */
const HORSE = { x: -12.45, y: 0, z: -2.4, turn: -Math.PI / 2, k: 1, low: 0.75 };
const DONKEY = { x: -15.05, y: 0, z: 13, turn: Math.PI, k: 0.86, low: 0.28 };

/** Les vautours : centre du cercle, rayon, hauteur, vitesse (rad/s) */
const VULTURES = [
  { x: 6, z: -4, wide: 17, y: 21, speed: 0.16 },
  { x: 10, z: -6, wide: 12, y: 25, speed: -0.13 },
  { x: 24, z: -10, wide: 9, y: 18, speed: 0.21 },
] as const;

export interface Beasts {
  readonly hen: Mesh;
  readonly horse: Mesh;
  readonly donkey: Mesh;
  readonly vulture: Mesh;
}

/** Les bêtes de Trou-les-Mouches : elles vivent leur vie et n'arrêtent aucune balle */
export class TownLife {
  readonly root = new Group();
  private readonly hens: InstancedMesh;
  private readonly vultures: InstancedMesh;
  private readonly heads: readonly { mesh: Object3D; low: number }[];
  /** De combien chaque poule s'est écartée (x, z) */
  private readonly away = HENS.map(() => ({ x: 0, z: 0 }));
  private readonly pose = new Object3D();

  constructor({ hen, horse, donkey, vulture }: Beasts, material: Material) {
    this.hens = new InstancedMesh(hen.geometry, material, HENS.length);
    this.vultures = new InstancedMesh(
      vulture.geometry,
      material,
      VULTURES.length,
    );
    // (dispersés dans toute la carte)
    this.hens.frustumCulled = this.vultures.frustumCulled = false;
    this.heads = [
      { mesh: this.head(horse, HORSE), low: HORSE.low },
      { mesh: this.head(donkey, DONKEY), low: DONKEY.low },
    ];
    this.root.add(this.hens, this.vultures);
  }

  update(time: number, dt: number, fighters: readonly Fighter[]): void {
    this.heads.forEach(({ mesh, low }, i) => {
      // Longtemps la tête en bas, puis un regard alentour
      const wave = Math.sin(time * 0.45 + i * 2);
      const down = Math.min(1, Math.max(0, wave * 2.2 + 0.9));
      mesh.rotation.x = down * low + Math.sin(time * 3.1 + i) * 0.02;
      mesh.rotation.y = (1 - down) * Math.sin(time * 0.8 + i) * 0.35;
    });
    HENS.forEach(([x, z], i) => this.hen(i, x, z, time, dt, fighters));
    this.hens.instanceMatrix.needsUpdate = true;
    VULTURES.forEach(({ x, z, wide, y, speed }, i) => {
      const at = time * speed + i * 2.1;
      const { pose } = this;
      pose.position.set(
        x + Math.cos(at) * wide,
        y + Math.sin(time * 0.5 + i) * 0.8,
        z + Math.sin(at) * wide,
      );
      // (le long du cercle, penché vers le centre)
      const way = Math.sign(speed);
      pose.rotation.set(0, (way > 0 ? 0 : Math.PI) - at, way * 0.35, "YXZ");
      pose.scale.setScalar(1.3);
      pose.updateMatrix();
      this.vultures.setMatrixAt(i, pose.matrix);
    });
    this.vultures.instanceMatrix.needsUpdate = true;
  }

  private head(
    mesh: Mesh,
    { x, y, z, turn, k }: Omit<typeof HORSE, "low">,
  ): Object3D {
    const body = new Group();
    body.position.set(x, y, z);
    body.rotation.y = turn;
    body.scale.setScalar(k);
    const neck = new Group();
    neck.position.set(0, NECK.y, NECK.z);
    mesh.position.set(0, -NECK.y, -NECK.z);
    neck.add(mesh);
    body.add(neck);
    this.root.add(body);
    return neck;
  }

  private hen(
    i: number,
    x: number,
    z: number,
    time: number,
    dt: number,
    fighters: readonly Fighter[],
  ): void {
    const away = this.away[i]!;
    const step = Math.floor(time * 0.35 + i * 0.37);
    // Un petit tour autour de son coin, par à-coups
    const spot = step * 2.4 + i;
    let [wantX, wantZ] = [Math.cos(spot) * 0.5, Math.sin(spot) * 0.5];
    let scared = false;
    for (const { body, health } of fighters) {
      const [dx, dz] = [x + away.x - body.x, z + away.z - body.z];
      const far = Math.hypot(dx, dz);
      if (health > 0 && body.y < 1 && far < SCARE && far > 0.01) {
        scared = true;
        wantX = (dx / far) * FLIGHT;
        wantZ = (dz / far) * FLIGHT;
      }
    }
    const [gapX, gapZ] = [wantX - away.x, wantZ - away.z];
    const gap = Math.hypot(gapX, gapZ);
    const walk = Math.min(gap, dt * (scared ? 3.4 : 0.5));
    const { pose } = this;
    if (gap > 0.02) {
      away.x += (gapX / gap) * walk;
      away.z += (gapZ / gap) * walk;
      pose.rotation.set(0, Math.atan2(gapX, gapZ), 0, "YXZ");
    } else {
      // Arrivée : elle picore
      const peck = Math.max(0, Math.sin(time * 7 + i * 1.7));
      pose.rotation.set(peck * 0.75, spot, 0, "YXZ");
    }
    const hop = scared ? Math.abs(Math.sin(time * 16 + i)) * 0.16 : 0;
    pose.position.set(x + away.x, hop, z + away.z);
    pose.scale.setScalar(0.95);
    pose.updateMatrix();
    this.hens.setMatrixAt(i, pose.matrix);
  }
}
