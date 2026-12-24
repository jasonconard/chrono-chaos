import type { Actions, Source } from "./actions";

/** Le strict nécessaire d'une `Gamepad` du navigateur */
export interface PadLike {
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly pressed: boolean; value: number }[];
}

/** Disposition « standard » du navigateur */
export const PAD = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  lb: 4,
  rb: 5,
  lt: 6,
  rt: 7,
  start: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
} as const;

const DEAD = 0.15;
const FULL = 0.95;
/** Vitesse de visée à fond (rad/s) et courbe : précis au centre, vif au bord */
const LOOK = { yaw: 3.8, pitch: 2.4, curve: 2 } as const;

export function firstPad(): PadLike | null {
  const pads = navigator.getGamepads?.().filter((pad) => pad?.connected) ?? [];
  return pads.find((pad) => pad?.mapping === "standard") ?? pads[0] ?? null;
}

/** Zone morte ronde et courbe ; rend un vecteur de longueur 0 à 1 */
export function stick(x: number, y: number, curve = 1): [number, number] {
  const length = Math.hypot(x, y);
  if (length <= DEAD) {
    return [0, 0];
  }
  const force = Math.min(1, (length - DEAD) / (FULL - DEAD)) ** curve;
  return [(x / length) * force, (y / length) * force];
}

/** Les appuis nouveaux. Ce qui est déjà tenu à la première lecture ne compte pas. */
export class PadEdges {
  private held: boolean[] | null = null;

  update(pad: PadLike): (button: number) => boolean {
    const before = this.held;
    const now = pad.buttons.map((button) => button.pressed);
    this.held = now;
    return (button) =>
      before !== null && !before[button] && now[button] === true;
  }

  reset(): void {
    this.held = null;
  }
}

export class GamepadSource implements Source {
  readonly device = "gamepad";
  private readonly edges = new PadEdges();
  private on = false;
  private used = false;

  constructor(private readonly find: () => PadLike | null = firstPad) {}

  poll(dt: number, out: Actions): boolean {
    if (!this.on) {
      return false;
    }
    const pad = this.find();
    if (!pad) {
      // Manette débranchée ou déchargée en pleine partie
      out.pause ||= this.used;
      this.used = false;
      this.edges.reset();
      return false;
    }
    const [mx, my] = stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
    const [lx, ly] = stick(pad.axes[2] ?? 0, pad.axes[3] ?? 0, LOOK.curve);
    const pressed = this.edges.update(pad);
    const fire = (pad.buttons[PAD.rt]?.value ?? 0) > 0.3;
    out.moveX += mx;
    out.moveY -= my;
    out.yaw -= lx * LOOK.yaw * dt;
    out.pitch -= ly * LOOK.pitch * dt;
    out.fire ||= fire;
    out.crouch ||= pad.buttons[PAD.b]?.pressed === true;
    out.cover ||= (pad.buttons[PAD.lt]?.value ?? 0) > 0.3;
    out.jump ||= pressed(PAD.a);
    out.reload ||= pressed(PAD.x);
    out.switchWeapon ||= pressed(PAD.y);
    out.use ||= pressed(PAD.rb);
    out.pause ||= pressed(PAD.start);
    const active =
      mx !== 0 ||
      my !== 0 ||
      lx !== 0 ||
      ly !== 0 ||
      pad.buttons.some((button) => button.pressed);
    this.used ||= active;
    return active;
  }

  enable(on: boolean): void {
    this.on = on;
    this.edges.reset();
  }

  dispose(): void {
    this.on = false;
  }
}
