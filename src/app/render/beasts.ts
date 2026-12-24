import {
  Group,
  InstancedMesh,
  type Material,
  type Mesh,
  Object3D,
} from "three/webgpu";
import type { Fighter } from "../sim/fighter";

/** Une poule s'écarte de qui s'approche à moins de `SCARE` mètres */
const SCARE = 2.6;
const FLIGHT = 1.4;
/** Le cou, dans le modèle des bêtes : là où la tête pivote (m) */
const NECK = { y: 1.1, z: 0.5 };

/** Une bête immobile dont la tête bouge : place, sens (rad), taille, jusqu'où elle descend */
export interface Grazer {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
  readonly k: number;
  readonly low: number;
}

/** La tête d'un cheval ou d'un âne, posée sur le corps dessiné dans le décor */
export class GrazingHead {
  readonly root = new Group();
  private readonly neck = new Group();

  constructor(
    mesh: Mesh,
    { x, y, z, turn, k, low }: Grazer,
    private readonly shift = 0,
  ) {
    this.low = low;
    this.root.position.set(x, y, z);
    this.root.rotation.y = turn;
    this.root.scale.setScalar(k);
    this.neck.position.set(0, NECK.y, NECK.z);
    mesh.position.set(0, -NECK.y, -NECK.z);
    mesh.receiveShadow = true;
    this.neck.add(mesh);
    this.root.add(this.neck);
  }

  private readonly low: number;

  update(time: number): void {
    const { shift, neck } = this;
    // Longtemps la tête en bas, puis un regard alentour
    const wave = Math.sin(time * 0.45 + shift * 2);
    const down = Math.min(1, Math.max(0, wave * 2.2 + 0.9));
    neck.rotation.x = down * this.low + Math.sin(time * 3.1 + shift) * 0.02;
    neck.rotation.y = (1 - down) * Math.sin(time * 0.8 + shift) * 0.35;
  }
}

/** Des poules qui picorent dans leur coin et s'écartent des combattants */
export class Hens {
  readonly mesh: InstancedMesh;
  /** De combien chaque poule s'est écartée (x, z) */
  private readonly away: readonly { x: number; z: number }[];
  private readonly pose = new Object3D();

  constructor(
    { geometry }: Mesh,
    material: Material,
    private readonly spots: readonly (readonly [x: number, z: number])[],
  ) {
    this.mesh = new InstancedMesh(geometry, material, spots.length);
    // (dispersées dans toute la carte)
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.away = spots.map(() => ({ x: 0, z: 0 }));
  }

  update(time: number, dt: number, fighters: readonly Fighter[]): void {
    this.spots.forEach(([x, z], i) => this.hen(i, x, z, time, dt, fighters));
    this.mesh.instanceMatrix.needsUpdate = true;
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
      if (health > 0 && Math.abs(body.y) < 1 && far < SCARE && far > 0.01) {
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
    this.mesh.setMatrixAt(i, pose.matrix);
  }
}
