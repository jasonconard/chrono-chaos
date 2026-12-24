import { Quaternion, Vector3 } from "three/webgpu";
import { surfaceAt } from "../sim/collide";
import { nearby } from "../sim/nearby";
import type { Block } from "../sim/room";

export const LOST = {
  /** La tête roule comme une boule de ce rayon (m) */
  radius: 0.13,
  /** Elle disparaît avant que son corps ne resserve (s), en rapetissant (s) */
  life: 2.95,
  fade: 0.25,
  gravity: 11,
  /** Le bond, vers le haut et vers l'arrière (m/s) */
  up: 3.4,
  away: 2,
  bounce: 0.56,
  /** Frottement au sol (par s) */
  drag: 0.75,
} as const;

/** Plus long, un pas se découpe : elle ne traverse rien (s) */
const STEP = 1 / 60;
/** En dessous, elle ne rebondit plus (m/s) */
const REST = 0.7;

/**
 * La tête d'un mort-vivant, une fois séparée : elle saute, rebondit et roule.
 * Rien ne s'alloue d'une image à l'autre, le même objet sert à chaque fois.
 */
export class LostHead {
  readonly at = new Vector3();
  readonly turn = new Quaternion();
  /** Axe et vitesse de rotation (rad/s) */
  readonly spin = new Vector3();
  private readonly speed = new Vector3();
  private readonly axis = new Vector3();
  private readonly roll = new Quaternion();
  private age = Infinity;
  private knock = 0;

  get live(): boolean {
    return this.age < LOST.life;
  }

  /** De 1 à 0 : elle rapetisse avant de disparaître */
  get size(): number {
    return Math.min(1, Math.max(0, (LOST.life - this.age) / LOST.fade));
  }

  /** `awayX`, `awayZ` : la direction du tir, de longueur 1 */
  launch(
    x: number,
    y: number,
    z: number,
    turn: Quaternion,
    awayX: number,
    awayZ: number,
    random: () => number = Math.random,
  ): void {
    this.age = 0;
    this.at.set(x, y, z);
    this.turn.copy(turn);
    const side = (random() - 0.5) * 1.1;
    const push = LOST.away * (0.85 + random() * 0.3);
    this.speed.set(
      awayX * push - awayZ * side,
      LOST.up * (0.9 + random() * 0.2),
      awayZ * push + awayX * side,
    );
    // (elle part en culbute, et un peu en toupie)
    this.spin.set(awayZ * 9, (random() - 0.5) * 8, -awayX * 9);
  }

  stop(): void {
    this.age = Infinity;
  }

  /** Rend la force du rebond (m/s), nulle s'il n'y en a pas eu */
  step(dt: number, blocks: readonly Block[]): number {
    this.knock = 0;
    for (let left = dt; left > 1e-6 && this.live; left -= STEP) {
      this.advance(Math.min(left, STEP), blocks);
    }
    return this.knock;
  }

  private advance(dt: number, blocks: readonly Block[]): void {
    const { at, speed, spin, axis } = this;
    this.age += dt;
    speed.y -= LOST.gravity * dt;
    at.addScaledVector(speed, dt);
    let down = false;
    const around = nearby(blocks, at.x, at.z);
    for (let i = 0; i < around.length; i++) {
      down = this.touch(around[i]!) || down;
    }
    if (down) {
      const keep = Math.exp(-LOST.drag * dt);
      speed.x *= keep;
      speed.z *= keep;
      // (posée, elle tourne juste assez pour ne pas glisser)
      const grip = 1 - Math.exp(-18 * dt);
      spin.x += (speed.z / LOST.radius - spin.x) * grip;
      spin.y -= spin.y * grip;
      spin.z += (-speed.x / LOST.radius - spin.z) * grip;
    }
    const rate = spin.length();
    if (rate > 1e-4) {
      axis.copy(spin).divideScalar(rate);
      this.turn.premultiply(this.roll.setFromAxisAngle(axis, rate * dt));
    }
  }

  /** La repousse hors d'un bloc ; vrai si elle repose dessus */
  private touch(block: Block): boolean {
    const { at, speed } = this;
    const { min, max } = block;
    const x = Math.min(max[0], Math.max(min[0], at.x));
    const z = Math.min(max[2], Math.max(min[2], at.z));
    const top = surfaceAt(block, x, z);
    const y = Math.min(top, Math.max(min[1], at.y));
    let nx = at.x - x;
    let ny = at.y - y;
    let nz = at.z - z;
    let gap = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (gap >= LOST.radius) {
      return false;
    }
    if (gap < 1e-5) {
      // (le centre est dedans : au plus court, par le dessus)
      nx = nz = 0;
      ny = 1;
      gap = at.y - top;
    } else {
      nx /= gap;
      ny /= gap;
      nz /= gap;
    }
    const out = LOST.radius - gap;
    at.set(at.x + nx * out, at.y + ny * out, at.z + nz * out);
    const into = speed.x * nx + speed.y * ny + speed.z * nz;
    if (into < 0) {
      const bounces = -into > REST;
      const back = -into * (1 + (bounces ? LOST.bounce : 0));
      speed.set(
        ...([speed.x + nx * back, speed.y + ny * back] as const),
        speed.z + nz * back,
      );
      if (bounces) {
        this.knock = Math.max(this.knock, -into);
      }
    }
    return ny > 0.6;
  }
}
