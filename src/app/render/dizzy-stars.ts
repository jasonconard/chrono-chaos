import {
  ExtrudeGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Shape,
  Vector3,
} from "three/webgpu";

const EACH = 4;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

/** Les étoiles qui tournent autour d'une tête sonnée. Un seul draw call. */
export class DizzyStars {
  readonly mesh: InstancedMesh;
  private readonly dummy = new Object3D();
  private readonly shown: boolean[];
  private time = 0;

  constructor(private readonly heads: number) {
    this.mesh = new InstancedMesh(
      star(),
      new MeshBasicMaterial({ color: "#ffd45a" }),
      heads * EACH,
    );
    this.mesh.frustumCulled = false;
    this.shown = Array.from({ length: heads }, () => false);
    for (let i = 0; i < heads * EACH; i++) {
      this.mesh.setMatrixAt(i, HIDDEN);
    }
  }

  tick(dt: number): void {
    this.time += dt;
  }

  /** `head` nul : rien à montrer pour ce personnage */
  set(index: number, head: Vector3 | null): void {
    if (!head && !this.shown[index]) {
      return;
    }
    this.shown[index] = head !== null;
    const { dummy, mesh, time } = this;
    for (let i = 0; i < EACH; i++) {
      if (head) {
        const a = time * 5 + (i / EACH) * Math.PI * 2;
        dummy.position.set(
          head.x + Math.cos(a) * 0.3,
          head.y + 0.36 + Math.sin(a * 2) * 0.04,
          head.z + Math.sin(a) * 0.3,
        );
        dummy.rotation.set(0, time * 7 + i, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index * EACH + i, dummy.matrix);
      } else {
        mesh.setMatrixAt(index * EACH + i, HIDDEN);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}

function star(): ExtrudeGeometry {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? 0.075 : 0.034;
    shape[i === 0 ? "moveTo" : "lineTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false });
}
