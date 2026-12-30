import {
  AdditiveBlending,
  Color,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  TorusGeometry,
} from "three/webgpu";
import { LARSEN } from "../sim/larsen";

/** Larsens visibles à la fois, et les ondes de chacun */
const COUNT = 3;
const RINGS = 5;
/** Temps d'une onde pour aller au bout, et l'écart avec la suivante (s) */
const TRAVEL = 0.38;
const GAP = 0.055;
/** Elles naissent devant le micro, pas dans l'œil (m) */
const FROM = 0.9;
/** Largeur à la naissance et au bout : le cône de ceux qu'elles poussent (m) */
const SMALL = 0.16;
const LARGE = 1.7;
const TINTS = ["#ff5fc8", "#5fe0ff"] as const;

const HIDDEN = new Matrix4().makeScale(0, 0, 0);

/** Le larsen du micro : des anneaux qui s'ouvrent en avançant. Un seul maillage. */
export class LarsenView {
  readonly mesh: InstancedMesh;
  private readonly waves = Array.from({ length: COUNT }, () => ({
    ...{ x: 0, y: 0, z: 0, yaw: 0, age: Infinity },
  }));
  private readonly dummy = new Object3D();
  private readonly ink = new Color();
  private readonly tints = TINTS.map((tint) => new Color(tint));

  constructor() {
    this.mesh = new InstancedMesh(
      new TorusGeometry(1, 0.045, 4, 28),
      new MeshBasicMaterial({
        ...{ transparent: true, depthWrite: false, fog: false },
        blending: AdditiveBlending,
      }),
      COUNT * RINGS,
    );
    this.mesh.frustumCulled = false;
    this.clear();
  }

  /** Il part de la bouche de celui qui tient le micro, vers où il regarde */
  start(x: number, y: number, z: number, yaw: number): void {
    const wave = this.waves.reduce((a, b) => (b.age > a.age ? b : a));
    Object.assign(wave, { x, y, z, yaw, age: 0 });
  }

  clear(): void {
    for (const wave of this.waves) {
      wave.age = Infinity;
    }
    for (let i = 0; i < this.mesh.count; i++) {
      this.mesh.setMatrixAt(i, HIDDEN);
      this.mesh.setColorAt(i, this.ink.set("#000000"));
    }
    this.mesh.visible = false;
  }

  update(dt: number): void {
    const { mesh, dummy, ink } = this;
    const last = TRAVEL + GAP * RINGS;
    mesh.visible = this.waves.some(({ age }) => age < last);
    if (!mesh.visible) {
      return;
    }
    this.waves.forEach((wave, h) => {
      wave.age += dt;
      for (let r = 0; r < RINGS; r++) {
        const i = h * RINGS + r;
        const t = (wave.age - r * GAP) / TRAVEL;
        if (!(t > 0 && t < 1)) {
          mesh.setMatrixAt(i, HIDDEN);
          continue;
        }
        const far = FROM + (LARSEN.reach - FROM) * t;
        dummy.position.set(
          wave.x - Math.sin(wave.yaw) * far,
          wave.y,
          wave.z - Math.cos(wave.yaw) * far,
        );
        dummy.rotation.y = wave.yaw;
        dummy.scale.setScalar(SMALL + (LARGE - SMALL) * t);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(
          i,
          ink.copy(this.tints[r % 2]!).multiplyScalar((1 - t) ** 1.2),
        );
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }
}
