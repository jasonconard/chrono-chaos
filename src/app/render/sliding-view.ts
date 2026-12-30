import {
  type BufferGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Slider } from "../game/sliders";
import { tintedBox } from "./tint";

/** Les vitres des portes automatiques : deux par passage, qui rentrent dans le mur */
export class SlidingView {
  readonly root: InstancedMesh;
  private readonly pose = new Object3D();
  private readonly shown: number[];

  constructor(private readonly doors: readonly Slider[]) {
    this.root = new InstancedMesh(
      leaf(),
      new MeshLambertMaterial({
        ...{ vertexColors: true, transparent: true, depthWrite: false },
      }),
      doors.length * 2,
    );
    this.root.frustumCulled = false;
    this.shown = doors.map(() => -1);
    this.update();
  }

  /** Ne réécrit que les vitres qui bougent */
  update(): void {
    const { pose, root, shown } = this;
    this.doors.forEach((door, i) => {
      const { gap, x, y, z, wide, high } = door;
      if (gap === shown[i]) {
        return;
      }
      shown[i] = gap;
      const half = wide / 2;
      const slid = gap * gap * (3 - 2 * gap) * (half - 0.04);
      for (const [k, side] of [-1, 1].entries()) {
        pose.position.set(x + side * (half / 2 + slid), y, z);
        pose.rotation.y = side > 0 ? 0 : Math.PI;
        pose.scale.set(half, high, 1);
        pose.updateMatrix();
        root.setMatrixAt(i * 2 + k, pose.matrix);
      }
      root.instanceMatrix.needsUpdate = true;
    });
  }
}

/** Une vitre de 1 m sur 1 m : son cadre, et une bande à hauteur d'œil pour la voir */
function leaf(): BufferGeometry {
  const [glass, frame, band] = ["#bfe6f2", "#c8d2da", "#2f8a5a"];
  const T = 0.03;
  const box = (
    x: readonly [number, number],
    y: readonly [number, number],
    thick: number,
    hex: string,
    alpha: number,
  ): BufferGeometry => {
    const part = tintedBox(x, y, [-thick / 2, thick / 2], hex);
    const color = part.getAttribute("color");
    const clear = Array.from({ length: color.count }, (_, i) => [
      ...[color.getX(i), color.getY(i), color.getZ(i), alpha],
    ]);
    part.setAttribute("color", new Float32BufferAttribute(clear.flat(), 4));
    return part;
  };
  return mergeGeometries([
    box([-0.44, 0.44], [0.05, 0.97], 0.012, glass, 0.22),
    box([-0.44, 0.44], [0.5, 0.54], 0.016, band, 0.9),
    box([-0.5, -0.44], [0, 1], T, frame, 1),
    box([0.44, 0.5], [0, 1], T, frame, 1),
    box([-0.44, 0.44], [0, 0.05], T, frame, 1),
    box([-0.44, 0.44], [0.97, 1], T, frame, 1),
  ]);
}
