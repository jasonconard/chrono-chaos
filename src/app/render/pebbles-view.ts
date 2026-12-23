import {
  Euler,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from "three/webgpu";
import type { Arrow } from "../sim/arrows";
import { STEP } from "../sim/fixed-loop";
import { SLING } from "../sim/weapon";

/** Plus gros que nature, pour le suivre des yeux (m) */
const RADIUS = 0.085;
/** Tours par seconde, en vol */
const SPIN = 5;
/** Temps pour passer de la fourche à la vraie trajectoire, qui part de l'œil (s) */
const JOIN = 0.14;

const HIDDEN = new Matrix4().makeScale(0, 0, 0);

/** Les cailloux du lance-pierre en vol : un seul maillage, absent s'il n'y en a pas */
export class PebblesView {
  readonly mesh: InstancedMesh;
  private readonly starts: readonly Vector3[];
  private readonly at = new Vector3();
  private readonly turn = new Quaternion();
  private readonly angles = new Euler();
  private readonly size = new Vector3(1, 0.85, 1.1);
  private readonly matrix = new Matrix4();

  constructor(private readonly arrows: readonly Arrow[]) {
    this.starts = arrows.map(() => new Vector3());
    this.mesh = new InstancedMesh(
      new IcosahedronGeometry(RADIUS, 0),
      new MeshLambertMaterial({
        ...{ color: "#e6dfcd", emissive: "#7d7665", flatShading: true },
      }),
      arrows.length,
    );
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.visible = false;
  }

  /** Un caillou part : `from`, sa place dans la poche */
  launch(arrow: Arrow, from: Vector3): void {
    const { x, y, z } = arrow;
    this.starts[this.arrows.indexOf(arrow)]
      ?.copy(from)
      .sub(this.at.set(x, y, z));
  }

  /** `alpha` : fraction du pas en cours */
  update(alpha: number): void {
    const { mesh, at, turn, angles, size, matrix } = this;
    const late = STEP * (1 - alpha);
    mesh.visible = false;
    this.arrows.forEach(({ live, def, x, y, z, vx, vy, vz, age }, i) => {
      if (!live || def !== SLING) {
        mesh.setMatrixAt(i, HIDDEN);
        return;
      }
      mesh.visible = true;
      const flown = Math.max(0, age - late);
      const spin = flown * SPIN * Math.PI * 2;
      at.set(x - vx * late, y - vy * late, z - vz * late).addScaledVector(
        this.starts[i]!,
        Math.max(0, 1 - flown / JOIN),
      );
      turn.setFromEuler(angles.set(spin, i, spin * 0.4));
      mesh.setMatrixAt(i, matrix.compose(at, turn, size));
    });
    if (mesh.visible) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
