import {
  BoxGeometry,
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from "three/webgpu";
import { Fireballs } from "./fireballs";
import type { ShotHit } from "../sim/world";
import type { Block } from "../sim/room";

const CHIPS = 120;
const HOLES = 40;
const TRACERS = 6;
const TRACER_LIFE = 0.055;
/** Le trait commence un peu devant le canon : trop près de l'œil, il serait énorme */
const TRACER_GAP = 1.6;
const GRAVITY = 9;

const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const FORWARD = new Vector3(0, 0, 1);

/** Éclats selon la matière touchée */
const DUST: Record<Block["look"] | "target" | "fighter", readonly string[]> = {
  floor: ["#b26a4a", "#8a4c36", "#d69a72"],
  wall: ["#5d6a5f", "#454f49", "#98a498"],
  crate: ["#d08a2c", "#8c4f18", "#f0b75a"],
  sand: ["#e8c08a", "#c99a62"],
  plank: ["#b98a58", "#6e4a2c"],
  siding: ["#efe4cf", "#a07a56"],
  stone: ["#d8cfc0", "#9a8f82"],
  rock: ["#d8895c", "#9a5534"],
  hay: ["#f0cf6a", "#c79c3e"],
  target: ["#fff1d6", "#c8281c", "#8a5530"],
  // (des étoiles et de la poussière, pas de sang)
  fighter: ["#fff1d6", "#ffce7a", "#ffb03a"],
};

const DROPS = ["#e4f7ff", "#9fd6e8", "#5fa6c2"] as const;

/** Ce qui reste d'un yōkai */
const INK = ["#14101c", "#2b2536", "#3d3550"] as const;
const PAPER = ["#f4ead2", "#e8dcc0", "#d8402c", "#f4ead2"] as const;

interface Chip {
  readonly at: Vector3;
  readonly speed: Vector3;
  life: number;
  size: number;
}

/**
 * Éclats, douilles, impacts et traits de balle. Tout est créé une fois et réutilisé :
 * trois maillages instanciés, donc trois draw calls au plus.
 */
export class Effects {
  readonly root = new Group();
  private readonly chips = instances(new BoxGeometry(1, 1, 1), CHIPS);
  private readonly holes = instances(new CircleGeometry(0.045, 7), HOLES);
  private readonly tracers = instances(new BoxGeometry(1, 1, 1), TRACERS);
  private readonly bits: Chip[] = Array.from({ length: CHIPS }, () => ({
    at: new Vector3(),
    speed: new Vector3(),
    life: 0,
    size: 0,
  }));
  private readonly fire = new Fireballs();
  private readonly tracerLife = new Float32Array(TRACERS);
  private nextChip = 0;
  private nextHole = 0;
  private nextTracer = 0;
  private readonly dummy = new Object3D();
  private readonly color = new Color();
  private readonly turn = new Quaternion();
  private readonly normal = new Vector3();

  constructor() {
    this.root.add(this.chips, this.holes, this.tracers, this.fire.root);
    const ink = this.color.set("#1c1410");
    for (let i = 0; i < HOLES; i++) {
      this.holes.setColorAt(i, ink);
    }
    const spark = this.color.set("#ffe2a0");
    for (let i = 0; i < TRACERS; i++) {
      this.tracers.setColorAt(i, spark);
    }
  }

  /** `mark` : laisse un trou dans le mur */
  impact(hit: ShotHit, mark = true): void {
    const { x, y, z, nx, ny, nz, block, target, fighter } = hit;
    const colors =
      DUST[fighter ? "fighter" : target ? "target" : (block?.look ?? "wall")];
    for (let i = 0; i < 9; i++) {
      this.chip(
        ...([x, y, z] as const),
        nx * 1.8 + (Math.random() - 0.5) * 2.6,
        ny * 1.8 + Math.random() * 2.4,
        nz * 1.8 + (Math.random() - 0.5) * 2.6,
        0.018 + Math.random() * 0.03,
        colors[i % colors.length]!,
      );
    }
    // (une cible bouge et tombe : elle ne garde pas d'impact)
    if (block && mark) {
      const { dummy } = this;
      const lift = 0.004;
      dummy.position.set(x + nx * lift, y + ny * lift, z + nz * lift);
      this.turn.setFromUnitVectors(FORWARD, this.normal.set(nx, ny, nz));
      dummy.quaternion.copy(this.turn);
      dummy.scale.setScalar(0.8 + Math.random() * 0.5);
      dummy.updateMatrix();
      this.holes.setMatrixAt(this.nextHole, dummy.matrix);
      this.holes.instanceMatrix.needsUpdate = true;
      this.nextHole = (this.nextHole + 1) % HOLES;
    }
  }

  tracer(from: Vector3, x: number, y: number, z: number): void {
    const { dummy } = this;
    dummy.position.set(x, y, z);
    const length = dummy.position.distanceTo(from) - TRACER_GAP;
    if (length <= 0) {
      return;
    }
    // Milieu du trait, entre l'impact et son début
    dummy.position.lerp(from, length / 2 / (length + TRACER_GAP));
    dummy.lookAt(x, y, z);
    dummy.scale.set(0.014, 0.014, length);
    dummy.updateMatrix();
    this.tracers.setMatrixAt(this.nextTracer, dummy.matrix);
    this.tracers.instanceMatrix.needsUpdate = true;
    this.tracerLife[this.nextTracer] = TRACER_LIFE;
    this.nextTracer = (this.nextTracer + 1) % TRACERS;
  }

  /** L'éclair au bout du revolver d'un adversaire */
  flash({ x, y, z }: Vector3): void {
    this.chip(x, y, z, 0, 0.4, 0, 0.17, "#ffd98a", 0.06);
    this.chip(x, y, z, 0, 0.4, 0, 0.1, "#fff6d8", 0.09);
  }

  /** Un nuage à l'endroit où quelqu'un réapparaît */
  puff(x: number, y: number, z: number): void {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const lift = 0.2 + (i % 3) * 0.6;
      this.chip(
        ...([x + Math.cos(a) * 0.3, y + lift, z + Math.sin(a) * 0.3] as const),
        ...([Math.cos(a) * 2, 2.2 + Math.random(), Math.sin(a) * 2] as const),
        0.07 + Math.random() * 0.06,
        i % 2 ? "#fff1d6" : "#ffce7a",
      );
    }
  }

  /** Une explosion : une boule de feu brève, puis des éclats partout */
  blast(x: number, y: number, z: number): void {
    this.fire.burst(x, y + 0.3, z);
    for (let i = 0; i < 34; i++) {
      const a = i * 2.4;
      const up = 1 - (i / 34) * 1.2;
      const flat = Math.sqrt(Math.max(0, 1 - up * up));
      const fast = 3 + Math.random() * 5;
      const [dx, dz] = [Math.cos(a) * flat, Math.sin(a) * flat];
      this.chip(
        ...([x + dx * 0.4, y + 0.3 + up * 0.4, z + dz * 0.4] as const),
        ...([dx * fast, up * fast + 2, dz * fast] as const),
        0.05 + Math.random() * 0.09,
        ["#ffb03a", "#fff1d6", "#4a3a34", "#ff6a1c"][i % 4]!,
      );
    }
  }

  /** Une bille de plasma s'écrase : des gouttes de lumière qui jaillissent du mur */
  splat({ x, y, z }: Pick<Vector3, "x" | "y" | "z">, color: string): void {
    for (let i = 0; i < 8; i++) {
      const drift = () => (Math.random() - 0.5) * 3.4;
      const tone = i % 3 === 0 ? "#fff0c8" : color;
      const size = 0.025 + Math.random() * 0.035;
      const life = 0.22 + Math.random() * 0.2;
      this.chip(x, y, z, drift(), drift() + 1, drift(), size, tone, life);
    }
  }

  /** De l'eau qui gicle ; `hard` : une gerbe */
  splash(x: number, y: number, z: number, hard: boolean): void {
    const count = hard ? 22 : 6;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + Math.random();
      const out = hard ? 0.7 + Math.random() * 1.6 : 0.5 + Math.random() * 0.7;
      const up = hard ? 2 + Math.random() * 3 : 0.9 + Math.random() * 1.2;
      const from = hard ? 0.22 : 0.12;
      this.chip(
        ...([x + Math.cos(a) * from, y + 0.02] as const),
        ...([z + Math.sin(a) * from, Math.cos(a) * out] as const),
        ...([up, Math.sin(a) * out] as const),
        (hard ? 0.05 : 0.028) + Math.random() * 0.035,
        DROPS[i % DROPS.length]!,
        hard ? 0.45 + Math.random() * 0.3 : 0.25 + Math.random() * 0.15,
      );
    }
  }

  /** Un yōkai s'en va : une bouffée d'encre, et des papiers qui retombent */
  ink(x: number, y: number, z: number): void {
    for (let i = 0; i < 42; i++) {
      const a = i * 2.4;
      const out = 0.12 + (i % 5) * 0.07;
      const [dx, dz] = [Math.cos(a), Math.sin(a)];
      const paper = i % 3 === 0;
      const up = paper ? 3 + Math.random() * 2 : 2.2 + Math.random() * 2.4;
      this.chip(
        ...([x + dx * out, y + 0.2 + (i / 42) * 1.4, z + dz * out] as const),
        ...([dx * (0.6 + Math.random()), up, dz * 0.9] as const),
        paper ? 0.035 + Math.random() * 0.025 : 0.05 + Math.random() * 0.06,
        paper ? PAPER[i % PAPER.length]! : INK[i % INK.length]!,
        paper ? 0.9 + Math.random() * 0.5 : 0.45 + Math.random() * 0.4,
      );
    }
  }

  /** La fumée que laisse une roquette */
  trail({ x, y, z }: Vector3): void {
    const drift = () => (Math.random() - 0.5) * 0.5;
    const tone = Math.random() < 0.3 ? "#ffb35c" : "#b8b4b0";
    const size = 0.07 + Math.random() * 0.05;
    this.chip(x, y, z, drift(), 2.6 + drift(), drift(), size, tone, 0.5);
  }

  /** Une volute de fumée, d'une machine cassée */
  smoke({ x, y, z }: Vector3): void {
    const drift = () => (Math.random() - 0.5) * 0.25;
    const tone = Math.random() < 0.5 ? "#4a4744" : "#6d6864";
    const size = 0.07 + Math.random() * 0.06;
    this.chip(x, y, z, drift(), 0.75, drift(), size, tone, 0.9);
  }

  /** Les six douilles tombent du barillet */
  casings(from: Vector3): void {
    for (let i = 0; i < 6; i++) {
      this.chip(
        from.x + (Math.random() - 0.5) * 0.04,
        from.y,
        from.z + (Math.random() - 0.5) * 0.04,
        (Math.random() - 0.5) * 0.8,
        -0.4 - Math.random() * 0.5,
        (Math.random() - 0.5) * 0.8,
        0.013,
        "#f0b440",
      );
    }
  }

  update(dt: number): void {
    this.fire.update(dt);
    const { dummy } = this;
    // (rien à dessiner la plupart du temps ; même programme que les trous, donc prêt)
    this.chips.visible = this.bits.some(({ life }) => life > dt);
    this.tracers.visible = this.tracerLife.some((life) => life > dt);
    for (let i = 0; i < CHIPS; i++) {
      const bit = this.bits[i]!;
      if (bit.life <= 0) {
        continue;
      }
      bit.life -= dt;
      if (bit.life <= 0) {
        this.chips.setMatrixAt(i, HIDDEN);
      } else {
        bit.speed.y -= GRAVITY * dt;
        bit.at.addScaledVector(bit.speed, dt);
        dummy.position.copy(bit.at);
        dummy.rotation.set(bit.life * 11 + i, bit.life * 7 + i, 0);
        dummy.scale.setScalar(
          bit.size * Math.min(1, bit.life * (bit.size > 0.09 ? 20 : 5)),
        );
        dummy.updateMatrix();
        this.chips.setMatrixAt(i, dummy.matrix);
      }
      this.chips.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < TRACERS; i++) {
      const life = this.tracerLife[i]!;
      if (life > 0) {
        this.tracerLife[i] = life - dt;
        if (life <= dt) {
          this.tracers.setMatrixAt(i, HIDDEN);
          this.tracers.instanceMatrix.needsUpdate = true;
        }
      }
    }
  }

  private chip(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    size: number,
    color: string,
    life = 0.45 + Math.random() * 0.35,
  ): void {
    const i = this.nextChip;
    this.nextChip = (i + 1) % CHIPS;
    const bit = this.bits[i]!;
    bit.at.set(x, y, z);
    bit.speed.set(vx, vy, vz);
    bit.life = life;
    bit.size = size;
    this.chips.setColorAt(i, this.color.set(color));
    this.chips.instanceColor!.needsUpdate = true;
  }
}

function instances(
  geometry: BoxGeometry | CircleGeometry,
  count: number,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, new MeshBasicMaterial(), count);
  mesh.frustumCulled = false;
  const white = new Color("#ffffff");
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, HIDDEN);
    mesh.setColorAt(i, white);
  }
  return mesh;
}
