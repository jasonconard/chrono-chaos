/** Ce qu'on lit d'un `PointerEvent` ; la position se compte depuis le coin de la maquette */
export interface PointerLike {
  readonly pointerId: number;
  readonly pointerType: string;
  readonly button: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly timeStamp: number;
}

/** Ce que les gestes demandent, en pixels ; (x, y) : autour de quoi la vue bouge */
export interface Moves {
  tap(x: number, y: number): void;
  /** Vrai : ce qui est sous le doigt se laisse traîner */
  grab(x: number, y: number): boolean;
  drag(x: number, y: number): void;
  /** `kept` faux : un second doigt arrive, ce geste n'a pas eu lieu */
  drop(kept: boolean): void;
  hover(x: number, y: number): void;
  pan(dx: number, dy: number, x: number, y: number): void;
  zoom(factor: number, x: number, y: number): void;
  /** Dans le sens des aiguilles */
  turn(radians: number, x?: number, y?: number): void;
}

interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Un toucher : moins de 8 px et de 300 ms */
const STILL = 8;
const BRIEF = 300;
/** Sous cet angle, deux doigts ne font que pincer (rad) */
const TWIST = 0.1;
/** Le clic droit tourne la vue (rad par pixel), la molette zoome */
export const SPIN = 0.008;
const WHEEL = 0.0015;

/**
 * Doigts et souris sur la maquette. Un doigt traîne ce qui se laisse prendre, sinon
 * déplace la vue ; deux doigts la pincent et la tournent. Rien ne dépend de la page : elle
 * branche ses événements dessus.
 */
export class Gestures {
  /** Les doigts posés, deux au plus, dans l'ordre */
  private readonly fingers = new Map<number, Spot>();
  /** `wait` : on ne sait pas encore ; `idle` : ce doigt ne compte plus */
  private mode: "idle" | "wait" | "drag" | "pan" | "turn" | "two" = "idle";
  private start: Spot = { x: 0, y: 0 };
  private since = 0;
  private last: Spot = { x: 0, y: 0 };
  /** De combien les deux doigts ont tourné ; nul une fois que la vue tourne avec eux */
  private twist: number | null = 0;

  constructor(private readonly moves: Moves) {}

  down(e: PointerLike): void {
    if (this.fingers.size >= 2) {
      return;
    }
    const spot = at(e);
    this.fingers.set(e.pointerId, spot);
    this.last = spot;
    if (this.fingers.size === 2) {
      this.release();
      this.mode = "two";
      this.twist = 0;
      return;
    }
    this.start = spot;
    this.since = e.timeStamp;
    this.mode = e.button === 2 ? "turn" : "wait";
  }

  move(e: PointerLike): void {
    const before = this.fingers.get(e.pointerId);
    const now = at(e);
    if (!before) {
      if (e.pointerType === "mouse" && this.fingers.size === 0) {
        this.last = now;
        this.moves.hover(now.x, now.y);
      }
      return;
    }
    const pair = [...this.fingers.values()];
    this.fingers.set(e.pointerId, now);
    this.last = now;
    if (this.mode === "two") {
      this.pinch(pair, [...this.fingers.values()]);
    } else {
      this.slide(before, now);
    }
  }

  up(e: PointerLike): void {
    if (!this.fingers.delete(e.pointerId)) {
      return;
    }
    if (this.mode === "two") {
      // (le doigt qui reste déplace la vue)
      this.mode = "pan";
      return;
    }
    if (this.mode === "drag") {
      this.moves.drop(true);
    } else if (this.mode === "wait" && e.timeStamp - this.since < BRIEF) {
      this.moves.tap(e.offsetX, e.offsetY);
    }
    this.mode = "idle";
  }

  /** Le système a repris la main : tout revient comme avant ce geste */
  cancel(): void {
    this.release();
    this.fingers.clear();
    this.mode = "idle";
  }

  /** La souris peut être sur un médaillon : la maquette ne l'a pas vue y arriver */
  wheel(delta: number, x = this.last.x, y = this.last.y): void {
    this.moves.zoom(Math.exp(-delta * WHEEL), x, y);
  }

  /** Remet ce qu'on traînait là où on l'avait pris */
  private release(): void {
    if (this.mode === "drag") {
      this.moves.drag(this.start.x, this.start.y);
      this.moves.drop(false);
    }
  }

  private slide(before: Spot, now: Spot): void {
    let from = before;
    if (this.mode === "wait") {
      const { x, y } = this.start;
      if (Math.hypot(now.x - x, now.y - y) < STILL) {
        return;
      }
      this.mode = this.moves.grab(x, y) ? "drag" : "pan";
      from = this.start;
    }
    if (this.mode === "drag") {
      this.moves.drag(now.x, now.y);
    } else if (this.mode === "pan") {
      this.moves.pan(now.x - from.x, now.y - from.y, now.x, now.y);
    } else if (this.mode === "turn") {
      // (le devant de la carte suit la souris)
      this.moves.turn(-(now.x - from.x) * SPIN);
    }
  }

  private pinch(before: readonly Spot[], now: readonly Spot[]): void {
    const [was, is] = [hand(before), hand(now)];
    const { x, y } = is;
    if (x !== was.x || y !== was.y) {
      this.moves.pan(x - was.x, y - was.y, x, y);
    }
    if (Math.abs(is.gap - was.gap) > 1e-6) {
      this.moves.zoom(is.gap / was.gap, x, y);
    }
    let turned = is.angle - was.angle;
    turned -= Math.round(turned / (2 * Math.PI)) * 2 * Math.PI;
    if (this.twist !== null) {
      this.twist += turned;
      if (Math.abs(this.twist) < TWIST) {
        return;
      }
      turned = this.twist - Math.sign(this.twist) * TWIST;
      this.twist = null;
    }
    if (turned !== 0) {
      this.moves.turn(turned, x, y);
    }
  }
}

const at = ({ offsetX: x, offsetY: y }: PointerLike): Spot => ({ x, y });

/** Deux doigts : leur milieu, leur écart et leur angle */
function hand([one, two]: readonly Spot[]) {
  const [dx, dy] = [two!.x - one!.x, two!.y - one!.y];
  return {
    x: one!.x + dx / 2,
    y: one!.y + dy / 2,
    gap: Math.max(1, Math.hypot(dx, dy)),
    angle: Math.atan2(dy, dx),
  };
}
