import {
  Group,
  InstancedMesh,
  type Material,
  type Mesh,
  Object3D,
} from "three/webgpu";
import type { Fighter } from "../sim/fighter";
import { GrazingHead, Hens } from "./beasts";

/** Les poules de la cour et de l'écurie (x, z) */
const HENS = [
  [-9.2, 7.6],
  [-15.2, 7.4],
  [-16.8, 12.6],
  [-11.4, -11.6],
  [5.4, 7.4],
  [13.6, -12.2],
  [-3.6, 6.8],
] as const;
const HORSE = {
  ...{ x: -17.9, y: 0, z: 8.7 },
  ...{ turn: Math.PI / 2, k: 0.88, low: 0.4 },
};
/** Les rats longent les murs des cachots, d'un trou à l'autre : départ et arrivée (x, z) */
const RATS = [
  [-9.6, -0.98, -5.4, -0.98],
  [6.6, 0.98, 3.9, 0.98],
  [-5.75, -3.4, -5.75, -6],
  [-2.6, 7.38, 0.4, 7.38],
] as const;
const DUNGEON = -3.6;
/** Les livres qui s'ennuient, au-dessus de la bibliothèque puis dans le laboratoire */
const BOOKS = [
  { x: 16, y: 2.75, z: 8.2, wide: 0.9, speed: 0.5 },
  { x: 13.6, y: 2.95, z: 8.6, wide: 0.5, speed: -0.7 },
  { x: 16.4, y: 6.1, z: 8.8, wide: 1, speed: 0.42 },
] as const;

export interface CastleBeasts {
  readonly hen: Mesh;
  readonly horse: Mesh;
  readonly rat: Mesh;
  readonly book: Mesh;
}

/** Ce qui vit à Froidecuisse, et n'arrête aucune balle */
export class CastleLife {
  readonly root = new Group();
  private readonly hens: Hens;
  private readonly head: GrazingHead;
  private readonly rats: InstancedMesh;
  private readonly books: InstancedMesh;
  private readonly pose = new Object3D();

  constructor({ hen, horse, rat, book }: CastleBeasts, material: Material) {
    this.hens = new Hens(hen, material, HENS);
    this.head = new GrazingHead(horse, HORSE);
    this.rats = new InstancedMesh(rat.geometry, material, RATS.length);
    this.books = new InstancedMesh(book.geometry, material, BOOKS.length);
    // (dispersés dans toute la carte)
    this.rats.frustumCulled = this.books.frustumCulled = false;
    this.rats.receiveShadow = this.books.receiveShadow = true;
    this.root.add(this.hens.mesh, this.head.root, this.rats, this.books);
  }

  update(time: number, dt: number, fighters: readonly Fighter[]): void {
    this.hens.update(time, dt, fighters);
    this.head.update(time);
    RATS.forEach((run, i) => this.rat(run, i, time));
    this.rats.instanceMatrix.needsUpdate = true;
    BOOKS.forEach((book, i) => this.fly(book, i, time));
    this.books.instanceMatrix.needsUpdate = true;
  }

  /** Une course, une pause à renifler, et retour */
  private rat(
    [fromX, fromZ, toX, toZ]: (typeof RATS)[number],
    i: number,
    time: number,
  ): void {
    const { pose } = this;
    const round = (time * 0.09 + i * 0.31) % 1;
    const back = round >= 0.5;
    const run = Math.min(1, ((round * 2) % 1) / 0.35);
    const along = back ? 1 - run : run;
    const way = back ? -1 : 1;
    const [dx, dz] = [(toX - fromX) * way, (toZ - fromZ) * way];
    const still = run >= 1;
    pose.position.set(
      fromX + (toX - fromX) * along,
      DUNGEON + (still ? 0 : Math.abs(Math.sin(time * 22)) * 0.02),
      fromZ + (toZ - fromZ) * along,
    );
    const sniff = still ? Math.sin(time * 5 + i) * 0.35 : 0;
    pose.rotation.set(0, Math.atan2(dx, dz) + sniff, 0, "YXZ");
    pose.scale.setScalar(1);
    pose.updateMatrix();
    this.rats.setMatrixAt(i, pose.matrix);
  }

  /** Il tourne en rond ; ses pages battent */
  private fly(
    { x, y, z, wide, speed }: (typeof BOOKS)[number],
    i: number,
    time: number,
  ): void {
    const { pose } = this;
    const at = time * speed + i * 2;
    const flap = Math.sin(time * 7 + i * 1.9);
    pose.position.set(
      x + Math.cos(at) * wide,
      y + Math.sin(time * 1.3 + i) * 0.12 - flap * 0.03,
      z + Math.sin(at) * wide,
    );
    pose.rotation.set(0.25, -at, speed * 0.4, "YXZ");
    pose.scale.set(1.15 - Math.abs(flap) * 0.15, 1 + flap * 1.6, 1.15);
    pose.updateMatrix();
    this.books.setMatrixAt(i, pose.matrix);
  }
}
