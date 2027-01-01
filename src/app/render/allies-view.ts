import {
  Color,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Shape,
  ShapeGeometry,
  Vector3,
} from "three/webgpu";
import { eyeIn } from "./eye-in";

const HIDDEN = new Matrix4().makeScale(0, 0, 0);
/** Au-dessus de la tête (m) */
const ABOVE = 0.42;
/** Il grossit avec la distance, pour rester lisible au loin */
const GROW = 0.12;

export const ALLY = new Color("#35e0ff");
export const SICK = new Color("#8dff3a");

/** Un repère au-dessus de chaque allié ou contaminé, visible à travers les murs */
export class AlliesView {
  readonly mesh: InstancedMesh;
  private readonly dummy = new Object3D();

  constructor(private readonly count: number) {
    this.mesh = new InstancedMesh(
      new ShapeGeometry(chevron()),
      new MeshBasicMaterial({
        ...{ color: "#fff", depthTest: false, depthWrite: false },
        ...{ transparent: true, fog: false },
      }),
      count,
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    for (let i = 0; i < count; i++) {
      this.mesh.setColorAt(i, ALLY);
    }
    this.hide();
  }

  /** `head` nul : rien à montrer pour celui-ci */
  set(
    index: number,
    head: Vector3 | null,
    camera: Object3D,
    color = ALLY,
  ): void {
    const { dummy, mesh } = this;
    if (head) {
      const size = Math.max(1, head.distanceTo(eyeIn(camera)) * GROW);
      dummy.position.set(head.x, head.y + ABOVE + size * 0.06, head.z);
      camera.getWorldQuaternion(dummy.quaternion);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
    }
    if (head) {
      mesh.setColorAt(index, color);
      mesh.instanceColor!.needsUpdate = true;
    }
    mesh.setMatrixAt(index, head ? dummy.matrix : HIDDEN);
    mesh.instanceMatrix.needsUpdate = true;
  }

  hide(): void {
    for (let i = 0; i < this.count; i++) {
      this.mesh.setMatrixAt(i, HIDDEN);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Une pointe vers le bas, évidée comme celles des menus */
function chevron(): Shape {
  const shape = new Shape();
  shape.moveTo(-0.13, 0.09);
  shape.lineTo(0, 0.02);
  shape.lineTo(0.13, 0.09);
  shape.lineTo(0, -0.09);
  return shape;
}
