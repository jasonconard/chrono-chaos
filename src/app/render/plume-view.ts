import {
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  Vector3,
} from "three/webgpu";
import { attribute, uv, vec2 } from "three/tsl";

const PUFFS = 96;
const LIFE = 2.6;
/** Une bouffée monte, grossit et s'efface (m/s, m) */
const RISE = 1.15;
const [SMALL, WIDE] = [0.35, 1.5];
const TONES = { pale: "#b9b7b4", dark: "#3a3740" } as const;

interface Puff {
  readonly at: Vector3;
  readonly drift: Vector3;
  age: number;
  thick: number;
}

/** La fumée des moteurs : des bouffées en gros pixels, réutilisées, un seul draw call */
export class PlumeView {
  readonly mesh: InstancedMesh;
  private readonly veil = new InstancedBufferAttribute(
    new Float32Array(PUFFS),
    1,
  );
  private readonly puffs: readonly Puff[] = Array.from(
    { length: PUFFS },
    () => ({
      at: new Vector3(),
      drift: new Vector3(),
      ...{ age: LIFE, thick: 0 },
    }),
  );
  private readonly matrix = new Matrix4();
  private readonly size = new Vector3();
  private readonly tint = new Color();
  private next = 0;
  private warmed = false;

  constructor() {
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false },
    });
    // (un disque en gros pixels, moins épais au bord)
    const cell = uv().mul(12).floor().add(0.5).div(12);
    const far = cell.sub(vec2(0.5)).length().mul(2);
    const soft = far.oneMinus().max(0).mul(1.6).min(1);
    material.opacityNode = soft.mul(attribute<"float">("veil", "float"));
    const flat = new PlaneGeometry(1, 1);
    flat.setAttribute("veil", this.veil);
    this.mesh = new InstancedMesh(flat, material, PUFFS);
    this.mesh.frustumCulled = false;
    const nowhere = new Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < PUFFS; i++) {
      this.mesh.setMatrixAt(i, nowhere);
      this.mesh.setColorAt(i, this.tint.set(TONES.dark));
    }
  }

  puff(at: Record<"x" | "y" | "z", number>, pale: boolean): void {
    const puff = this.puffs[this.next]!;
    const side = () => (Math.random() - 0.5) * 0.3;
    puff.at.set(at.x, at.y, at.z);
    puff.drift.set(side() + 0.12, RISE * (0.8 + Math.random() * 0.4), side());
    puff.age = 0;
    puff.thick = pale ? 0.7 : 0.95;
    this.mesh.setColorAt(
      this.next,
      this.tint.set(TONES[pale ? "pale" : "dark"]),
    );
    this.mesh.instanceColor!.needsUpdate = true;
    this.next = (this.next + 1) % PUFFS;
  }

  update(dt: number, eye: Object3D): void {
    const { mesh, matrix, size, veil } = this;
    // (dessinée une fois au chargement, pour que son programme soit prêt)
    mesh.visible = !this.warmed || this.puffs.some(({ age }) => age < LIFE);
    this.warmed = true;
    if (!mesh.visible) {
      return;
    }
    this.puffs.forEach((puff, i) => {
      puff.age = Math.min(LIFE, puff.age + dt);
      const k = puff.age / LIFE;
      puff.at.addScaledVector(puff.drift, dt);
      const wide = k < 1 ? SMALL + (WIDE - SMALL) * Math.sqrt(k) : 0;
      matrix.compose(puff.at, eye.quaternion, size.setScalar(wide));
      mesh.setMatrixAt(i, matrix);
      veil.setX(i, puff.thick * Math.min(1, k * 8) * (1 - k));
    });
    mesh.instanceMatrix.needsUpdate = true;
    veil.needsUpdate = true;
  }
}
