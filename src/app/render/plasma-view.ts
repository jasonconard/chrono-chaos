import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from "three/webgpu";
import type { Arrow } from "../sim/arrows";
import { STEP } from "../sim/fixed-loop";
import type { WeaponDef } from "../sim/weapon";

/** Couleur de la bille, de ses éclaboussures et du canon */
export const PLASMA = "#ff8a2a";
/** Rayon de la bille, bien plus grosse que nature (m) */
const RADIUS = 0.075;
/** Temps pour passer du canon à la vraie trajectoire, qui part de l'œil (s) */
const JOIN = 0.14;

const HIDDEN = new Matrix4().makeScale(0, 0, 0);

/** Ce qui vole en rebondissant un nombre de fois compté */
export const isPlasma = ({ id, flight }: WeaponDef): boolean =>
  flight?.bounces !== undefined && id !== "plush";

/** Les billes du postillonneur : un cœur clair et une traîne, un seul maillage */
export class PlasmaView {
  readonly mesh: InstancedMesh;
  private readonly starts: readonly Vector3[];
  /** Rebonds déjà montrés, et l'âge de la bille au dernier */
  private readonly seen: { bounced: number; age: number }[];
  private readonly dummy = new Object3D();

  constructor(private readonly arrows: readonly Arrow[]) {
    this.starts = arrows.map(() => new Vector3());
    this.seen = arrows.map(() => ({ bounced: 0, age: -1 }));
    this.mesh = new InstancedMesh(
      new IcosahedronGeometry(RADIUS, 1),
      new MeshBasicMaterial({
        // (en s'ajoutant au décor, elle disparaîtrait devant un sol clair)
        ...{ transparent: true, opacity: 0.88, depthWrite: false },
      }),
      arrows.length * 2,
    );
    // (la traîne d'abord : le cœur se dessine par-dessus)
    const [tail, core] = [new Color(PLASMA), new Color("#fff3b0")];
    arrows.forEach((_, i) => {
      this.mesh.setMatrixAt(i * 2, HIDDEN);
      this.mesh.setMatrixAt(i * 2 + 1, HIDDEN);
      this.mesh.setColorAt(i * 2, tail);
      this.mesh.setColorAt(i * 2 + 1, core);
    });
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  /** Une bille part : `from`, le bout du canon */
  launch(arrow: Arrow, from: Vector3): void {
    const i = this.arrows.indexOf(arrow);
    const { x, y, z } = arrow;
    this.starts[i]?.copy(from).sub(this.dummy.position.set(x, y, z));
    Object.assign(this.seen[i] ?? {}, { bounced: 0, age: -1 });
  }

  /** `alpha` : fraction du pas en cours */
  update(alpha: number): void {
    const { mesh, dummy } = this;
    mesh.visible = this.arrows.some(({ live, def }) => live && isPlasma(def));
    if (!mesh.visible) {
      return;
    }
    this.arrows.forEach((arrow, i) => {
      const { live, def, bounced, age } = arrow;
      if (!live || !isPlasma(def)) {
        mesh.setMatrixAt(i * 2, HIDDEN);
        mesh.setMatrixAt(i * 2 + 1, HIDDEN);
        return;
      }
      const seen = this.seen[i]!;
      if (seen.bounced !== bounced) {
        seen.bounced = bounced;
        seen.age = age;
      }
      // (au pas du rebond, elle ne recule pas : elle sortirait du mur)
      const late = seen.age === age ? 0 : STEP * (1 - alpha);
      const { x, y, z, vx, vy, vz } = arrow;
      dummy.position
        .set(x - vx * late, y - vy * late, z - vz * late)
        .addScaledVector(
          this.starts[i]!,
          Math.max(0, 1 - Math.max(0, age - late) / JOIN),
        );
      const { x: px, y: py, z: pz } = dummy.position;
      dummy.lookAt(px + vx, py + vy, pz + vz);
      // (elle tremblote comme une goutte)
      const wave = 1 + Math.sin(age * 60 + i) * 0.14;
      dummy.scale.set(0.62 * wave, 0.62 / wave, 0.9);
      dummy.updateMatrix();
      mesh.setMatrixAt(i * 2 + 1, dummy.matrix);
      dummy.scale.set(1.25 / wave, 1.25 * wave, 3.4);
      dummy.translateZ(-RADIUS * 2.2);
      dummy.updateMatrix();
      mesh.setMatrixAt(i * 2, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}
