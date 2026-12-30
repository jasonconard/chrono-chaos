import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
} from "three/webgpu";
import { STEP } from "../sim/fixed-loop";
import { type Spit, wet } from "../sim/perks";

/** L'acide, et ce qu'il éclabousse */
export const ACID = "#8fe03a";
/** L'eau du kappa */
export const WATER = "#5fc8f0";
const TONES = {
  acid: ["#b8f45e", ACID, ACID].map((tone) => new Color(tone)),
  water: ["#c8f2ff", WATER, WATER].map((tone) => new Color(tone)),
} as const;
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
  private readonly water: boolean[] = [];

  constructor(private readonly spits: readonly Spit[]) {
    this.mesh = new InstancedMesh(
      new IcosahedronGeometry(1, 1),
      new MeshBasicMaterial(),
      spits.length * DROPS.length,
    );
    for (let i = 0; i < this.mesh.count; i++) {
      this.mesh.setMatrixAt(i, HIDDEN);
      this.mesh.setColorAt(i, TONES.acid[i % DROPS.length]!);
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
    this.tint();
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

  /** Chacun sa couleur, réécrite seulement quand elle change */
  private tint(): void {
    this.spits.forEach(({ live, by }, i) => {
      const water = wet(by);
      if (!live || this.water[i] === water) {
        return;
      }
      this.water[i] = water;
      const tones = water ? TONES.water : TONES.acid;
      tones.forEach((tone, k) =>
        this.mesh.setColorAt(i * DROPS.length + k, tone),
      );
      this.mesh.instanceColor!.needsUpdate = true;
    });
  }
}
