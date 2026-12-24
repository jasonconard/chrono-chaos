import {
  Group,
  InstancedMesh,
  type Material,
  type Mesh,
  Object3D,
} from "three/webgpu";
import type { Fighter } from "../sim/fighter";
import { GrazingHead, Hens } from "./beasts";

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
  private readonly hens: Hens;
  private readonly vultures: InstancedMesh;
  private readonly heads: readonly GrazingHead[];
  private readonly pose = new Object3D();

  constructor({ hen, horse, donkey, vulture }: Beasts, material: Material) {
    this.hens = new Hens(hen, material, HENS);
    this.vultures = new InstancedMesh(
      vulture.geometry,
      material,
      VULTURES.length,
    );
    // (dispersés dans toute la carte)
    this.vultures.frustumCulled = false;
    this.heads = [
      new GrazingHead(horse, HORSE),
      new GrazingHead(donkey, DONKEY, 1),
    ];
    this.root.add(this.hens.mesh, this.vultures);
    this.heads.forEach(({ root }) => this.root.add(root));
  }

  update(time: number, dt: number, fighters: readonly Fighter[]): void {
    this.heads.forEach((head) => head.update(time));
    this.hens.update(time, dt, fighters);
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
}
