import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from "three/webgpu";

/** Rayons visibles à la fois : au-delà, le plus ancien disparaît */
const COUNT = 8;
/** Épaisseur du cœur, puis du halo (m) */
const CORE = 0.012;
const HALO = 0.045;
/** Le trait commence devant le canon : trop près de l'œil, il serait énorme (m) */
const GAP = 1.2;

const HIDDEN = new Matrix4().makeScale(0, 0, 0);

interface Beam {
  readonly from: Vector3;
  readonly to: Vector3;
  left: number;
  life: number;
}

/** Ce qu'il reste d'éclat (0 à 1) : plein un instant, puis il s'éteint doucement */
export const glowOf = (left: number, life: number): number =>
  Math.min(1, Math.max(0, left / life) * 1.35) ** 1.5;

/**
 * Les rayons du fusil cafteur, qui restent dans l'air et montrent d'où l'on a tiré. Un seul
 * maillage instancié, absent s'il n'y en a pas.
 */
export class BeamsView {
  readonly mesh: InstancedMesh;
  private readonly beams: readonly Beam[] = Array.from(
    { length: COUNT },
    () => ({ from: new Vector3(), to: new Vector3(), left: 0, life: 1 }),
  );
  private readonly dummy = new Object3D();
  private readonly ink = new Color();
  private readonly core = new Color("#f2fdff");
  private readonly halo = new Color("#2fb8ff");

  constructor() {
    this.mesh = new InstancedMesh(
      new CylinderGeometry(1, 1, 1, 6, 1, true)
        .rotateX(Math.PI / 2)
        .translate(0, 0, 0.5),
      new MeshBasicMaterial({
        ...{ transparent: true, depthWrite: false, fog: false },
        blending: AdditiveBlending,
      }),
      COUNT * 2,
    );
    this.mesh.frustumCulled = false;
    this.clear();
  }

  /** Un tir de `from` jusqu'au point touché, visible `life` secondes */
  shoot(from: Vector3, x: number, y: number, z: number, life: number): void {
    const beam = this.beams.reduce((a, b) => (b.left < a.left ? b : a));
    beam.to.set(x, y, z);
    const far = beam.to.distanceTo(from);
    if (far <= GAP) {
      return;
    }
    beam.from.copy(from).lerp(beam.to, GAP / far);
    beam.left = beam.life = life;
  }

  clear(): void {
    const { mesh, ink } = this;
    for (const beam of this.beams) {
      beam.left = 0;
    }
    for (let i = 0; i < mesh.count; i++) {
      mesh.setMatrixAt(i, HIDDEN);
      mesh.setColorAt(i, ink.set("#000000"));
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = false;
  }

  update(dt: number): void {
    const { mesh, ink } = this;
    if (!this.beams.some(({ left }) => left > 0)) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    this.beams.forEach((beam, i) => {
      const glow = glowOf(beam.left, beam.life);
      // (il s'évase en s'éteignant)
      this.place(i * 2, beam, CORE * glow);
      this.place(i * 2 + 1, beam, glow > 0 ? HALO * (1.7 - 0.7 * glow) : 0);
      mesh.setColorAt(i * 2, ink.copy(this.core).multiplyScalar(glow));
      mesh.setColorAt(i * 2 + 1, ink.copy(this.halo).multiplyScalar(glow));
      beam.left = Math.max(0, beam.left - dt);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }

  private place(i: number, { from, to }: Beam, thick: number): void {
    if (thick === 0) {
      this.mesh.setMatrixAt(i, HIDDEN);
      return;
    }
    const { dummy } = this;
    dummy.position.copy(from);
    dummy.lookAt(to);
    dummy.scale.set(thick, thick, from.distanceTo(to));
    dummy.updateMatrix();
    this.mesh.setMatrixAt(i, dummy.matrix);
  }
}
