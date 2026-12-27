import type { Actions, Source } from "./actions";

/** Course du joystick (px) */
export const STICK_RADIUS = 56;
const DEAD = 0.12;
/** Radians par pixel : un pouce qui traverse la moitié droite fait demi-tour */
const LOOK = { yaw: 0.0075, pitch: 0.006 } as const;

/**
 * Sur « Saut », « Baissé »… : au-delà de cette distance (px) le doigt visait, et rien
 * ne se déclenche ; resté sur place, il déclenche au relâchement ou après `HOLD` (s)
 */
export const SLIP = 12;
export const HOLD = 0.09;

export type TouchButton =
  "fire" | "crouch" | "cover" | "jump" | "reload" | "swap" | "use" | "pause";

type Role = TouchButton | "stick" | "look";

const HELD: ReadonlySet<Role> = new Set<Role>(["fire", "crouch", "cover"]);
const PATIENT: ReadonlySet<Role> = new Set<Role>([
  ...(["jump", "crouch", "reload", "swap", "use"] as const),
]);

interface Finger {
  role: Role;
  /** Temps restant avant de déclencher (s) ; nul une fois le bouton appuyé */
  wait: number;
  /** Chemin depuis le contact (px) */
  slipX: number;
  slipY: number;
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
 * éléments `data-touch` de la surface ; glisser depuis l'un d'eux vise aussi. Hors
 * tir, couverture et pause, ils attendent de savoir si le doigt appuie ou vise.
 */
export class TouchSource implements Source {
  readonly device = "touch";
  private readonly abort = new AbortController();
  private readonly fingers = new Map<number, Finger>();
  private moveX = 0;
  private moveY = 0;
  private yaw = 0;
  private pitch = 0;
  /** Appuyés depuis la dernière lecture, même déjà relâchés */
  private readonly taps = new Set<Role>();
  private on = false;
  private used = false;

  constructor(
    private readonly surface: HTMLElement,
    private readonly onStick: (view: StickView | null) => void = () =>
      undefined,
    private readonly onPress: (button: TouchButton, on: boolean) => void = () =>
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
    on("pointercancel", (e) => this.up(e, true));
  }

  poll(dt: number, out: Actions): boolean {
    out.moveX += this.moveX;
    out.moveY += this.moveY;
    out.yaw += this.yaw;
    out.pitch += this.pitch;
    const { taps } = this;
    for (const finger of this.fingers.values()) {
      if (finger.wait > 0 && (finger.wait -= dt) <= 0) {
        this.press(finger);
      }
      if (finger.wait <= 0 && HELD.has(finger.role)) {
        taps.add(finger.role);
      }
    }
    out.fire ||= taps.has("fire");
    out.crouch ||= taps.has("crouch");
    out.cover ||= taps.has("cover");
    out.jump ||= taps.has("jump");
    out.reload ||= taps.has("reload");
    out.switchWeapon ||= taps.has("swap");
    out.use ||= taps.has("use");
    out.pause ||= taps.has("pause");
    const active = this.used || this.fingers.size > 0;
    this.clear();
    return active;
  }

  enable(on: boolean): void {
    this.on = on;
    this.fingers.forEach((finger) => this.release(finger));
    this.fingers.clear();
    this.clear();
    this.releaseStick();
  }

  dispose(): void {
    this.abort.abort();
  }

  private down(event: PointerEvent): void {
    const { clientX: x, clientY: y, pointerId } = event;
    this.used = true;
    const role = this.roleOf(event);
    const wait = PATIENT.has(role) ? HOLD : 0;
    const finger = { role, wait, slipX: 0, slipY: 0, x, y };
    this.fingers.set(pointerId, finger);
    if (wait === 0) {
      this.press(finger);
    }
    if (role === "stick") {
      this.showStick(x, y, 0, 0);
    }
  }

  private press(finger: Finger): void {
    const { role } = finger;
    finger.wait = 0;
    if (role !== "stick" && role !== "look") {
      this.taps.add(role);
      this.onPress(role, true);
    }
  }

  private release({ role, wait }: Finger): void {
    if (wait <= 0 && role !== "stick" && role !== "look") {
      this.onPress(role, false);
    }
  }

  private clear(): void {
    this.yaw = this.pitch = 0;
    this.used = false;
    this.taps.clear();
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
      finger.slipX += dx;
      finger.slipY += dy;
      if (finger.wait > 0 && Math.hypot(finger.slipX, finger.slipY) > SLIP) {
        finger.role = "look";
        finger.wait = 0;
      }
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

  private up(event: PointerEvent, cancelled = false): void {
    const finger = this.fingers.get(event.pointerId);
    this.fingers.delete(event.pointerId);
    if (!finger) {
      return;
    }
    if (finger.wait > 0 && !cancelled) {
      this.press(finger);
    }
    this.release(finger);
    if (finger.role === "stick") {
      this.releaseStick();
    }
  }

  private releaseStick(): void {
    this.moveX = this.moveY = 0;
    this.onStick(null);
  }

  private showStick(x: number, y: number, dx: number, dy: number): void {
    const { left, top, width } = this.surface.getBoundingClientRect();
    // (sur une télé 3D, la page est serrée de moitié)
    const wide = width ? this.surface.offsetWidth / width || 1 : 1;
    this.onStick({ x: (x - left) * wide, y: y - top, dx: dx * wide, dy });
  }
}
