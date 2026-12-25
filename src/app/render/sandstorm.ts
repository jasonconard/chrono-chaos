import {
  BackSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
} from "three/webgpu";
import { createRng } from "../sim/rng";

const GRAINS = 220;
/** Côté du cube où les grains tournent en rond autour de l'œil, et sa hauteur (m) */
const BOX = 16;
const HIGH = 6;
/** Vitesse du vent, d'ouest en est (m/s) */
const WIND = { x: 21, z: 5 } as const;
/** Longueur d'une traînée (m) */
const STREAK = 0.55;

const wrapped = (v: number, size: number) =>
  ((((v + size / 2) % size) + size) % size) - size / 2;

/** Le sable qui vole et le ciel qui disparaît ; la brume, elle, est dans Stage */
export class Sandstorm {
  readonly root = new Group();
  private readonly grains: InstancedMesh;
  private readonly veil: Mesh<SphereGeometry, MeshBasicMaterial>;
  private readonly places: readonly { x: number; y: number; z: number }[];
  private readonly matrix = new Matrix4();
  private time = 0;

  constructor(tint: string, grain = "#ffe0a6") {
    const rng = createRng(5);
    this.places = Array.from({ length: GRAINS }, () => ({
      ...{ x: rng() * BOX, y: (rng() - 0.4) * HIGH, z: rng() * BOX },
    }));
    const streak = new PlaneGeometry(STREAK, 0.018);
    streak.rotateY(-Math.atan2(WIND.z, WIND.x));
    this.grains = new InstancedMesh(
      streak,
      new MeshBasicMaterial({
        ...{ color: grain, side: 2, transparent: true, opacity: 0.55 },
        depthWrite: false,
      }),
      GRAINS,
    );
    this.grains.frustumCulled = false;
    // (devant le ciel, derrière tout le reste)
    this.veil = new Mesh(
      new SphereGeometry(100, 12, 8),
      new MeshBasicMaterial({
        ...{ color: tint, side: BackSide, transparent: true, opacity: 0 },
        ...{ depthWrite: false, fog: false },
      }),
    );
    this.root.add(this.veil, this.grains);
  }

  /** `force` : de 0 à 1 */
  update(dt: number, force: number, eye: Object3D): void {
    // (dessinée une fois au chargement, pour que ses programmes soient prêts)
    this.root.visible = force > 0 || this.time === 0;
    this.time += dt;
    if (!this.root.visible) {
      return;
    }
    const { x, y, z } = eye.position;
    this.veil.position.set(x, y, z);
    this.veil.material.opacity = force;
    this.grains.count = Math.round(GRAINS * force);
    for (let i = 0; i < this.grains.count; i++) {
      const at = this.places[i]!;
      this.matrix.makeTranslation(
        x + wrapped(at.x + this.time * WIND.x - x, BOX),
        y + at.y + Math.sin(this.time * 2 + i) * 0.12,
        z + wrapped(at.z + this.time * WIND.z - z, BOX),
      );
      this.grains.setMatrixAt(i, this.matrix);
    }
    this.grains.instanceMatrix.needsUpdate = true;
  }
}
