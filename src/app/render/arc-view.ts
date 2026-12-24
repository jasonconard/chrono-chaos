import {
  BoxGeometry,
  CircleGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Quaternion,
  RingGeometry,
  Vector3,
} from "three/webgpu";
import type { Path } from "../sim/arc";

const DASHES = 60;
/**
 * D'où part le trait, dans le repère de la caméra (m). Le vol part de l'œil : montré
 * tel quel, il se confondrait avec le viseur. Il rejoint le vrai point d'impact.
 */
const START = { x: 0.55, y: -0.42, z: -0.9 } as const;
/** Épaisseur du trait à un mètre : il garde à peu près la même à l'écran (m) */
const THICK = 0.008;
const UP = new Vector3(0, 0, 1);
/** Le cercle où se colle une mine, et la largeur de son rayon (m) */
const SPOT = 0.3;
const BEAM = 0.025;
/** D'un canon : au bout de combien de points le trait suit le vrai vol */
const JOIN = 9;

/** La trajectoire d'une bombe qu'on s'apprête à lancer, et la zone de l'explosion */
export class ArcView {
  readonly root = new Group();
  private readonly dashes: InstancedMesh;
  private readonly zone: Mesh;
  /** Le rayon qu'aurait la mine */
  private readonly beam: Mesh;
  private readonly dummy = new Object3D();
  private readonly start = new Vector3();
  private readonly eye = new Vector3();
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly turn = new Quaternion();
  private readonly normal = new Vector3();
  private join = 1;

  constructor() {
    const paint = (color: string, opacity: number) =>
      new MeshBasicMaterial({
        ...{ color, transparent: true, opacity },
        ...{ depthWrite: false },
      });
    this.dashes = new InstancedMesh(
      new BoxGeometry(1, 1, 1),
      paint("#fff6e0", 0.95),
      DASHES,
    );
    this.dashes.frustumCulled = false;
    this.zone = new Mesh(new RingGeometry(0.93, 1, 40), paint("#e8341c", 0.8));
    // (le bord se perd souvent dans les murs : le fond, lui, se voit toujours)
    this.zone.add(
      new Mesh(new CircleGeometry(0.93, 40), paint("#e8341c", 0.2)),
    );
    this.beam = new Mesh(
      new BoxGeometry(BEAM, BEAM, 1).translate(0, 0, 0.5),
      paint("#ff2a1c", 0.55),
    );
    this.beam.scale.setScalar(0.001);
    // (dessinée une fois au chargement, sans rien montrer)
    this.dashes.count = 1;
    this.dashes.setMatrixAt(0, this.dummy.matrix.makeScale(0, 0, 0));
    this.zone.scale.setScalar(0.001);
    this.root.add(this.dashes, this.zone, this.beam);
  }

  /** `muzzle` : le bout du canon, pour une arme longue ; sinon le trait part de la main */
  update(
    path: Path,
    camera: Object3D,
    blast: number,
    muzzle: Vector3 | null = null,
  ): void {
    const { root, dashes, dummy, from, to } = this;
    root.visible = path.count > 1;
    if (!root.visible) {
      return;
    }
    const { start, eye } = this;
    camera.getWorldPosition(eye);
    if (muzzle) {
      start.copy(muzzle);
    } else {
      camera.localToWorld(start.set(START.x, START.y, START.z));
    }
    // (d'un canon, il rejoint vite la vraie ligne : l'arme ne le cache pas)
    this.join = muzzle ? Math.min(JOIN, path.count - 1) : path.count - 1;
    let count = 0;
    for (let i = 0; i + 1 < path.count; i++) {
      this.point(path, i, start, from);
      this.point(path, i + 1, start, to);
      dummy.position.lerpVectors(from, to, 0.5);
      dummy.lookAt(to);
      const thick = THICK * Math.max(1, dummy.position.distanceTo(eye));
      // (un petit vide entre deux tirets)
      dummy.scale.set(thick, thick, from.distanceTo(to) * 0.68);
      dummy.updateMatrix();
      dashes.setMatrixAt(count++, dummy.matrix);
    }
    dashes.count = count;
    dashes.visible = count > 0;
    dashes.instanceMatrix.needsUpdate = true;
    const { hit } = path;
    this.zone.visible = hit !== null;
    this.beam.visible = hit !== null && path.beam > 0;
    if (hit) {
      const { x, y, z, nx, ny, nz } = hit;
      const lift = 0.04;
      // (sur quelqu'un, le cercle se dessine à ses pieds)
      const flat = hit.fighter;
      this.normal.set(nx, ny, nz);
      this.turn.setFromUnitVectors(
        UP,
        flat ? this.normal.set(0, 1, 0) : this.normal,
      );
      this.zone.quaternion.copy(this.turn);
      this.zone.position.set(
        x + (flat ? 0 : nx * lift),
        flat ? flat.body.y + lift : y + ny * lift,
        z + (flat ? 0 : nz * lift),
      );
      // (une mine : l'endroit exact où elle se colle, et son rayon)
      this.zone.scale.setScalar(path.beam > 0 ? SPOT : blast);
      this.beam.position.copy(this.zone.position);
      this.beam.quaternion.copy(this.turn);
      this.beam.scale.set(1, 1, Math.max(0.001, path.beam));
    }
  }

  private point(
    { points }: Path,
    i: number,
    hand: Vector3,
    out: Vector3,
  ): void {
    const k = Math.max(0, 1 - i / this.join) ** 1.5;
    const [x, y, z] = [points[0]!, points[1]!, points[2]!];
    out.fromArray(points, i * 3);
    out.x += (hand.x - x) * k;
    out.y += (hand.y - y) * k;
    out.z += (hand.z - z) * k;
  }
}
