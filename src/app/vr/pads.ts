import type { Actions, Source } from "../input/actions";
import { type PadLike, PadEdges, stick } from "../input/gamepad";
import { MOVE } from "../sim/player";
import { Turner } from "./turn";

/** Les deux manettes du casque ; nulle : éteinte, ou remplacée par la main nue */
export interface Held {
  readonly left: PadLike | null;
  readonly right: PadLike | null;
}

/** Disposition « xr-standard » : la même des deux côtés, X et Y à gauche, A et B à droite */
const PAD = { trigger: 0, stick: 3, low: 4, high: 5, menu: 12 } as const;
const AXES = { x: 2, y: 3 } as const;

/** Vitesse de promenade (m/s) : celle du jeu donne vite la nausée */
const STROLL = 3 / MOVE.speed;
/** Tenir Y aussi longtemps pour sortir (s) */
const HOLD = 0.8;
/**
 * Avant de s'accroupir, le temps de ralentir : sinon on glisserait. Puis assez longtemps pour
 * qu'un appui bref ne reste pas accroupi (s)
 */
const DUCK = { after: 0.12, least: 0.3 } as const;

/** Les manettes d'un casque. La tête regarde : elles n'y touchent pas. */
export class VrPads implements Source {
  readonly device = "gamepad";
  /** Le bouton d'action aurait-il ici un effet que la visite sait montrer ? */
  mayUse: () => boolean = () => true;
  /** Il est accroupi pour de vrai */
  low = false;
  private readonly left = new PadEdges();
  private readonly right = new PadEdges();
  private readonly turner: Turner;
  private on = false;
  private fast = false;
  private turn = 0;
  private asked = false;
  private leave = 0;
  private menu = false;
  private ducking = 0;
  private down = 0;

  constructor(
    private readonly find: () => Held,
    smooth: boolean,
    /** Une arme dans la main droite : la gâchette tire, B recharge, X accroupit, le stick change d'arme */
    private readonly armed = false,
  ) {
    this.turner = new Turner(smooth);
  }

  /** On veut sortir */
  get leaving(): boolean {
    return this.menu || this.leave >= HOLD;
  }

  /** De combien tourner depuis la dernière lecture (rad) */
  turned(): number {
    const { turn } = this;
    this.turn = 0;
    return turn;
  }

  /** On a demandé du monde, ou qu'il s'en aille */
  called(): boolean {
    const { asked } = this;
    this.asked = false;
    return asked;
  }

  poll(dt: number, out: Actions): boolean {
    if (!this.on) {
      return false;
    }
    const { left, right } = this.find();
    this.steer(right, dt, out);
    this.walk(left, dt, out);
    return left !== null || right !== null;
  }

  enable(on: boolean): void {
    this.on = on;
    this.left.reset();
    this.right.reset();
    this.leave = this.ducking = this.down = 0;
  }

  dispose(): void {
    this.on = false;
  }

  private steer(pad: PadLike | null, dt: number, out: Actions): void {
    if (!pad) {
      this.right.reset();
      if (!this.armed) {
        this.ducking = this.down = 0;
      }
      return;
    }
    const pressed = this.right.update(pad);
    this.turn += this.turner.step(pad.axes[AXES.x] ?? 0, dt);
    out.jump ||= pressed(PAD.low);
    if (this.armed) {
      out.fire ||= pad.buttons[PAD.trigger]?.pressed ?? false;
      out.reload ||= pressed(PAD.high);
      out.switchWeapon ||= pressed(PAD.stick);
    } else {
      out.use ||= pressed(PAD.trigger) && this.mayUse();
      this.duck(pad.buttons[PAD.high]?.pressed ?? false, dt, out);
    }
  }

  private duck(held: boolean, dt: number, out: Actions): void {
    this.ducking = held || this.low ? this.ducking + dt : 0;
    if (this.ducking > DUCK.after) {
      this.down = Math.max(this.down, DUCK.least);
    }
    out.crouch ||= this.down > 0;
    this.down = Math.max(0, this.down - dt);
  }

  private walk(pad: PadLike | null, dt: number, out: Actions): void {
    if (!pad) {
      this.left.reset();
      this.leave = 0;
      if (this.armed) {
        this.ducking = this.down = 0;
      }
      return;
    }
    const pressed = this.left.update(pad);
    if (pressed(PAD.stick)) {
      this.fast = !this.fast;
    }
    out.use ||= pressed(PAD.trigger) && this.mayUse();
    if (this.armed) {
      this.duck(pad.buttons[PAD.low]?.pressed ?? false, dt, out);
    } else {
      this.asked ||= pressed(PAD.low);
    }
    this.menu ||= pressed(PAD.menu);
    this.leave = pad.buttons[PAD.high]?.pressed ? this.leave + dt : 0;
    const [x, y] = stick(pad.axes[AXES.x] ?? 0, pad.axes[AXES.y] ?? 0);
    const slow = this.ducking > 0 || this.down > 0;
    const pace = this.fast && !slow ? 1 : STROLL;
    out.moveX += x * pace;
    out.moveY -= y * pace;
  }
}
