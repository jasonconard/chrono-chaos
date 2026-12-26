import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
} from "three/webgpu";
import { STEP } from "../sim/fixed-loop";
import type { Spit } from "../sim/perks";

/** L'acide, et ce qu'il éclabousse */
export const ACID = "#8fe03a";
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
/** Une grosse goutte, et deux plus petites qui la suivent : rayon (m), retard (s) */
const DROPS = [
  [0.13, 0],
  [0.085, 0.035],
  [0.055, 0.07],
] as const;

/** Les crachats de la horde, en un seul maillage */
export class AcidView {
  readonly mesh: InstancedMesh;
  private readonly dummy = new Object3D();

  constructor(private readonly spits: readonly Spit[]) {
    this.mesh = new InstancedMesh(
      new IcosahedronGeometry(1, 1),
      new MeshBasicMaterial(),
      spits.length * DROPS.length,
    );
    const tones = [new Color("#b8f45e"), new Color(ACID), new Color(ACID)];
    for (let i = 0; i < this.mesh.count; i++) {
      this.mesh.setMatrixAt(i, HIDDEN);
      this.mesh.setColorAt(i, tones[i % DROPS.length]!);
    }
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** `alpha` : fraction du pas en cours */
  update(alpha: number): void {
    const { mesh, dummy } = this;
    mesh.visible = this.spits.some(({ live }) => live);
    if (!mesh.visible) {
      return;
    }
    this.spits.forEach(({ live, x, y, z, vx, vy, vz, age }, i) =>
      DROPS.forEach(([size, behind], k) => {
        const at = i * DROPS.length + k;
        if (!live || age < behind) {
          mesh.setMatrixAt(at, HIDDEN);
          return;
        }
        const late = behind + STEP * (1 - alpha);
        const wave = 1 + Math.sin(age * 34 + k) * 0.18;
        dummy.position.set(x - vx * late, y - vy * late, z - vz * late);
        dummy.scale.set(size * wave, size / wave, size * wave);
        dummy.updateMatrix();
        mesh.setMatrixAt(at, dummy.matrix);
      }),
    );
    mesh.instanceMatrix.needsUpdate = true;
  }
}
