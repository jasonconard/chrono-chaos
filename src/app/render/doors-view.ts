import {
  BufferGeometry,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Door } from "../sim/doors";
import { tintedBox } from "./tint";

/** Jour sous le battant, au-dessus, et son épaisseur (m) */
const LEAF = { foot: 0.18, head: 0.04, thick: 0.045 } as const;
/** Ouverte, elle se range contre la cloison (rad) */
const WIDE = Math.PI / 2;

/** Les battants d'une sorte de portes : un seul maillage pour toutes. Ils pivotent sur leurs gonds. */
export class DoorsView {
  readonly root: InstancedMesh;
  private readonly pose = new Object3D();
  private readonly shown: number[];

  /** `secret` : le battant d'un passage secret, qui bouche tout le passage */
  constructor(
    private readonly doors: readonly Door[],
    private readonly secret: BufferGeometry | Mesh | null = null,
  ) {
    const dressed = secret instanceof Mesh ? secret : null;
    this.root = new InstancedMesh(
      dressed?.geometry ?? (secret as BufferGeometry | null) ?? leaf(),
      dressed?.material ??
        new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      Math.max(1, doors.length),
    );
    this.root.count = doors.length;
    // (dispersées dans toute l'arène)
    this.root.frustumCulled = false;
    this.shown = doors.map(() => -1);
    this.update();
  }

  /** Ne réécrit que les battants qui bougent */
  update(): void {
    const { pose, root, shown } = this;
    this.doors.forEach((door, i) => {
      if (door.turn === shown[i]) {
        return;
      }
      shown[i] = door.turn;
      const { x, y, z, along, wide, high, hinge, into } = door;
      const k = door.turn * door.turn * (3 - 2 * door.turn);
      const edge = (hinge * wide) / 2;
      const alongX = along === "x";
      pose.position.set(x + (alongX ? edge : 0), y, z + (alongX ? 0 : edge));
      // (le battant part des gonds vers l'autre bord ; ouvert, il pointe vers `into`)
      const [ax, az] = alongX ? [-hinge, 0] : [0, -hinge];
      const [bx, bz] = alongX ? [0, into] : [into, 0];
      const [c, s] = [Math.cos(k * WIDE), Math.sin(k * WIDE)];
      pose.rotation.set(0, Math.atan2(-(az * c + bz * s), ax * c + bx * s), 0);
      const [foot, head] = this.secret ? [0, 0] : [LEAF.foot, LEAF.head];
      pose.scale.set(wide - 0.02, high - foot - head, 1);
      pose.position.y += foot;
      pose.updateMatrix();
      root.setMatrixAt(i, pose.matrix);
      root.instanceMatrix.needsUpdate = true;
    });
  }
}

/** Un battant de 1 m sur 1 m, gonds à gauche : le panneau, son cadre et son verrou */
function leaf(): BufferGeometry {
  const box = (
    [x0, x1]: readonly [number, number],
    [y0, y1]: readonly [number, number],
    thick: number,
    hex: string,
  ): BufferGeometry =>
    tintedBox([x0, x1], [y0, y1], [-thick / 2, thick / 2], hex);
  const { thick } = LEAF;
  return mergeGeometries([
    box([0, 1], [0, 1], thick, "#3f68b8"),
    box([0.1, 0.9], [0.07, 0.46], thick + 0.014, "#4d78cc"),
    box([0.1, 0.9], [0.54, 0.93], thick + 0.014, "#4d78cc"),
    box([0.03, 0.97], [0, 0.035], thick + 0.02, "#9aa4b4"),
    box([0.9, 0.98], [0.44, 0.53], thick + 0.05, "#c9d0da"),
    box([0.925, 0.955], [0.47, 0.5], thick + 0.07, "#c03a40"),
  ]);
}
