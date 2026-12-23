import type { Actions, Source } from "./actions";

/** Course du joystick (px) */
export const STICK_RADIUS = 56;
const DEAD = 0.12;
/** Radians par pixel : un pouce qui traverse la moitié droite fait demi-tour */
const LOOK = { yaw: 0.0075, pitch: 0.006 } as const;

type Role =
  | "stick"
  | "look"
  | "fire"
  | "crouch"
  | "cover"
  | "jump"
  | "reload"
  | "swap"
  | "pause";

interface Finger {
  role: Role;
  /** Dernière position ; pour le joystick, son centre */
  x: number;
  y: number;
}

/** Position du joystick pour l'affichage, ou null s'il est lâché */
export interface StickView {
  /** Centre, dans la surface (px) */
  x: number;
  y: number;
  /** Décalage du pouce (px) */
  dx: number;
  dy: number;
}

/**
 * Joystick sous le pouce gauche, visée en glissant à droite. Les boutons sont les
 * éléments `data-touch` de la surface ; glisser depuis l'un d'eux vise aussi.
 */
export class TouchSource implements Source {
  readonly device = "touch";
  private readonly abort = new AbortController();
  private readonly fingers = new Map<number, Finger>();
  private moveX = 0;
  private moveY = 0;
  private yaw = 0;
  private pitch = 0;
  private shot = false;
  private duck = false;
  private shelter = false;
  private jump = false;
  private reload = false;
  private swap = false;
  private pause = false;
  private on = false;
  private used = false;

  constructor(
    private readonly surface: HTMLElement,
    private readonly onStick: (view: StickView | null) => void = () =>
      undefined,
  ) {
    const { signal } = this.abort;
    const on = (type: string, run: (event: PointerEvent) => void) =>
      surface.addEventListener(
        type,
        (event) => {
          const pointer = event as PointerEvent;
          if (this.on && pointer.pointerType !== "mouse") {
            // (évite les faux événements de souris qui suivent un toucher)
            event.preventDefault();
            run(pointer);
          }
        },
        { signal },
      );
    on("pointerdown", (e) => this.down(e));
    on("pointermove", (e) => this.move(e));
    on("pointerup", (e) => this.up(e));
    on("pointercancel", (e) => this.up(e));
  }

  poll(_dt: number, out: Actions): boolean {
    out.moveX += this.moveX;
    out.moveY += this.moveY;
    out.yaw += this.yaw;
    out.pitch += this.pitch;
    let firing = this.shot;
    let crouching = this.duck;
    let covering = this.shelter;
    for (const finger of this.fingers.values()) {
      firing ||= finger.role === "fire";
      crouching ||= finger.role === "crouch";
      covering ||= finger.role === "cover";
    }
    out.fire ||= firing;
    out.crouch ||= crouching;
    out.cover ||= covering;
    out.jump ||= this.jump;
    out.reload ||= this.reload;
    out.switchWeapon ||= this.swap;
    out.pause ||= this.pause;
    const active = this.used || this.fingers.size > 0;
    this.yaw = this.pitch = 0;
    this.shot =
      this.duck =
      this.shelter =
      this.jump =
      this.reload =
      this.swap =
      this.pause =
      this.used =
        false;
    return active;
  }

  enable(on: boolean): void {
    this.on = on;
    this.fingers.clear();
    this.yaw = this.pitch = 0;
    this.shot =
      this.duck =
      this.shelter =
      this.jump =
      this.reload =
      this.swap =
      this.pause =
      this.used =
        false;
    this.releaseStick();
  }

  dispose(): void {
    this.abort.abort();
  }

  private down(event: PointerEvent): void {
    const { clientX: x, clientY: y, pointerId } = event;
    this.used = true;
    const role = this.roleOf(event);
    this.fingers.set(pointerId, { role, x, y });
    this.shot ||= role === "fire";
    this.duck ||= role === "crouch";
    this.shelter ||= role === "cover";
    this.jump ||= role === "jump";
    this.reload ||= role === "reload";
    this.swap ||= role === "swap";
    this.pause ||= role === "pause";
    if (role === "stick") {
      this.showStick(x, y, 0, 0);
    }
  }

  private roleOf(event: PointerEvent): Role {
    const button = (event.target as Element).closest<HTMLElement>(
      "[data-touch]",
    );
    if (button) {
      return button.dataset["touch"] as Role;
    }
    const { left, width } = this.surface.getBoundingClientRect();
    const free = ![...this.fingers.values()].some((f) => f.role === "stick");
    return free && event.clientX < left + width / 2 ? "stick" : "look";
  }

  private move(event: PointerEvent): void {
    const finger = this.fingers.get(event.pointerId);
    // (le pouce gauche, sur « Couvert », ne dévie pas la visée du droit)
    if (!finger || finger.role === "cover") {
      return;
    }
    let dx = event.clientX - finger.x;
    let dy = event.clientY - finger.y;
    if (finger.role !== "stick") {
      this.yaw -= dx * LOOK.yaw;
      this.pitch -= dy * LOOK.pitch;
      finger.x = event.clientX;
      finger.y = event.clientY;
      return;
    }
    // Au-delà du bord, le centre suit le pouce : le demi-tour reste immédiat
    const length = Math.hypot(dx, dy);
    if (length > STICK_RADIUS) {
      const extra = 1 - STICK_RADIUS / length;
      finger.x += dx * extra;
      finger.y += dy * extra;
      dx -= dx * extra;
      dy -= dy * extra;
    }
    const force = Math.min(1, length / STICK_RADIUS);
    const live = force < DEAD ? 0 : (force - DEAD) / (1 - DEAD) / force;
    this.moveX = (dx / STICK_RADIUS) * live;
    this.moveY = (-dy / STICK_RADIUS) * live;
    this.showStick(finger.x, finger.y, dx, dy);
  }

  private up(event: PointerEvent): void {
    const finger = this.fingers.get(event.pointerId);
    this.fingers.delete(event.pointerId);
    if (finger?.role === "stick") {
      this.releaseStick();
    }
  }

  private releaseStick(): void {
    this.moveX = this.moveY = 0;
    this.onStick(null);
  }

  private showStick(x: number, y: number, dx: number, dy: number): void {
    const { left, top } = this.surface.getBoundingClientRect();
    this.onStick({ x: x - left, y: y - top, dx, dy });
  }
}
