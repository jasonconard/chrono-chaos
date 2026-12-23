import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from "three/webgpu";
import type { Arrow } from "../sim/arrows";
import { STEP } from "../sim/fixed-loop";
import { BOW } from "../sim/weapon";

/** Flèches plantées gardées dans le décor */
const STUCK = 24;
/** La pointe disparaît d'autant dans le mur (m) */
const SINK = 0.05;
/** Temps pour passer de l'arc à la vraie trajectoire, qui part de l'œil (s) */
const JOIN = 0.14;

const HIDDEN = new Matrix4().makeScale(0, 0, 0);

/** Les flèches en vol et plantées : un seul maillage instancié, un draw call */
export class ArrowsView {
  readonly mesh: InstancedMesh;
  private readonly starts: readonly Vector3[];
  private readonly shown: boolean[];
  private readonly dummy = new Object3D();
  private nextStuck = 0;

  constructor(private readonly arrows: readonly Arrow[]) {
    this.starts = arrows.map(() => new Vector3());
    this.shown = arrows.map(() => true);
    this.mesh = new InstancedMesh(
      arrowGeometry(),
      new MeshBasicMaterial({ vertexColors: true }),
      arrows.length + STUCK,
    );
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.clean();
  }

  /** Une flèche part : `from`, la pointe de celle qui était encochée */
  launch(arrow: Arrow, from: Vector3): void {
    const { x, y, z } = arrow;
    this.starts[this.arrows.indexOf(arrow)]
      ?.copy(from)
      .sub(this.dummy.position.set(x, y, z));
  }

  /** Elle reste plantée là où elle a touché */
  stick({ vx, vy, vz }: Arrow, x: number, y: number, z: number): void {
    const { dummy } = this;
    const speed = Math.hypot(vx, vy, vz) || 1;
    const k = SINK / speed;
    dummy.position.set(x + vx * k, y + vy * k, z + vz * k);
    this.set(this.arrows.length + this.nextStuck, vx, vy, vz);
    this.nextStuck = (this.nextStuck + 1) % STUCK;
  }

  /** `alpha` : fraction du pas en cours */
  update(alpha: number): void {
    this.arrows.forEach((arrow, i) => {
      if (!arrow.live || arrow.def !== BOW) {
        if (this.shown[i]) {
          this.shown[i] = false;
          this.mesh.setMatrixAt(i, HIDDEN);
          this.mesh.instanceMatrix.needsUpdate = true;
        }
        return;
      }
      this.shown[i] = true;
      const { x, y, z, vx, vy, vz, age } = arrow;
      const late = STEP * (1 - alpha);
      const join = Math.max(0, 1 - Math.max(0, age - late) / JOIN);
      const start = this.starts[i]!;
      this.dummy.position
        .set(x - vx * late, y - vy * late, z - vz * late)
        .addScaledVector(start, join);
      this.set(i, vx, vy, vz);
    });
  }

  clean(): void {
    for (let i = 0; i < this.mesh.count; i++) {
      this.mesh.setMatrixAt(i, HIDDEN);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  private set(i: number, vx: number, vy: number, vz: number): void {
    const { dummy, mesh } = this;
    const { x, y, z } = dummy.position;
    dummy.lookAt(x + vx, y + vy, z + vz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Hampe, pointe et plumes, bien plus grosses que nature : vue par l'archer, une vraie
 * flèche serait un point invisible. La pointe est à l'origine, l'avant vers +z.
 */
export function arrowGeometry(): BufferGeometry {
  const points: number[] = [];
  const colors: number[] = [];
  const ink = new Color();
  const face = (color: string, ...corners: number[][]) => {
    ink.set(color);
    for (const corner of corners) {
      points.push(...corner);
      colors.push(ink.r, ink.g, ink.b);
    }
  };
  const around = (i: number, n: number, r: number, z: number) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r, z];
  };
  for (let i = 0; i < 5; i++) {
    const ring = (r: number, z: number) => [
      around(i, 5, r, z),
      around(i + 1, 5, r, z),
    ];
    const [a, b] = ring(0.014, -0.86);
    const [c, d] = ring(0.014, -0.08);
    face("#9a6a3a", a!, b!, d!, a!, d!, c!);
    face("#5c3a1a", b!, a!, [0, 0, -0.86]);
    const [e, f] = ring(0.036, -0.1);
    face("#cfd8e4", e!, f!, [0, 0, 0]);
    face("#8b95a4", f!, e!, [0, 0, -0.08]);
  }
  ["#d8382c", "#f3ead2", "#f3ead2"].forEach((color, i) => {
    const near = [around(i, 3, 0.01, -0.6), around(i, 3, 0.01, -0.83)];
    const far = [around(i, 3, 0.085, -0.68), around(i, 3, 0.095, -0.88)];
    face(color, near[0]!, far[0]!, far[1]!, near[0]!, far[1]!, near[1]!);
    face(color, near[0]!, far[1]!, far[0]!, near[0]!, near[1]!, far[1]!);
    // (l'arrière est un triangle plein : de dos, on voit une étoile)
    const wide = around(i + 0.22, 3, 0.05, -0.87);
    face(color, near[1]!, wide, far[1]!, near[1]!, far[1]!, wide);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}
