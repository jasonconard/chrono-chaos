import type { Actions, Source } from "./actions";

/**
 * `event.code` nomme la place de la touche, pas sa lettre : KeyW est Z sur un
 * clavier AZERTY. ZQSD et WASD sont donc les mêmes quatre codes.
 */
const KEYS = {
  forward: ["KeyW", "ArrowUp"],
  back: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  jump: ["Space"],
  crouch: ["KeyC", "ShiftLeft"],
  cover: ["KeyE"],
  reload: ["KeyR"],
  switchWeapon: ["KeyQ"],
  use: ["KeyF"],
  walk: ["KeyX"],
  pause: ["Escape", "KeyP"],
} as const;
/** Au pas : deux fois moins vite, et bien moins de bruit */
const WALK = 0.5;
const HANDLED = new Set<string>(Object.values(KEYS).flat());

/** Radians par pixel de souris */
const LOOK = 0.0022;
/** Un geste de molette dure moins que cela (ms) */
const WHEEL = 250;

export class KeyboardMouseSource implements Source {
  readonly device = "keyboard";
  private readonly abort = new AbortController();
  private readonly held = new Set<string>();
  /** Appuis depuis la dernière lecture */
  private readonly pressed = new Set<string>();
  /** Un appui passe au pas, un autre fait recourir */
  private walks = false;
  private button = false;
  /** Le dernier appui vient d'un doigt, pas d'une souris */
  private finger = false;
  /** Clic droit tenu */
  private shelter = false;
  private shot = false;
  /** Un cran de molette, et l'heure du dernier */
  private wheel = false;
  private wheelAt = 0;
  private yaw = 0;
  private pitch = 0;
  private on = false;
  private used = false;

  constructor(
    private readonly surface: HTMLElement,
    /** La souris vient d'être capturée, ou libérée (Échap) */
    private readonly onLock: (locked: boolean) => void,
  ) {
    const { signal } = this.abort;
    window.addEventListener("keydown", (e) => this.keyDown(e), { signal });
    window.addEventListener("keyup", (e) => this.held.delete(e.code), {
      signal,
    });
    window.addEventListener("blur", () => this.release(), { signal });
    window.addEventListener("mouseup", (e) => this.mouseUp(e), { signal });
    window.addEventListener(
      "pointerdown",
      ({ pointerType }) => (this.finger = pointerType !== "mouse"),
      { signal, capture: true },
    );
    surface.addEventListener("mousedown", (e) => this.mouseDown(e), { signal });
    surface.addEventListener("contextmenu", (e) => e.preventDefault(), {
      signal,
    });
    surface.addEventListener("wheel", (e) => this.turnWheel(e), {
      signal,
      passive: false,
    });
    document.addEventListener("mousemove", (e) => this.mouseMove(e), {
      signal,
    });
    document.addEventListener(
      "pointerlockchange",
      () => this.onLock(this.locked),
      { signal },
    );
  }

  /** Au pas, jusqu'au prochain appui */
  get walking(): boolean {
    return this.walks;
  }

  get locked(): boolean {
    return document.pointerLockElement === this.surface;
  }

  /** Capture la souris. Le navigateur peut refuser : un clic réessaiera. */
  async lock(): Promise<void> {
    if (this.locked) {
      return;
    }
    try {
      // (sans l'accélération du système, quand c'est possible)
      await this.surface.requestPointerLock?.({ unadjustedMovement: true });
    } catch (error) {
      if ((error as DOMException).name === "NotSupportedError") {
        await Promise.resolve(this.surface.requestPointerLock()).catch(
          () => undefined,
        );
      }
    }
  }

  poll(_dt: number, out: Actions): boolean {
    const down = (codes: readonly string[]) =>
      codes.some((code) => this.held.has(code)) ? 1 : 0;
    const hit = (codes: readonly string[]) =>
      codes.some((code) => this.pressed.has(code));
    this.walks = hit(KEYS.walk) ? !this.walks : this.walks;
    const pace = this.walks ? WALK : 1;
    out.moveX += (down(KEYS.right) - down(KEYS.left)) * pace;
    out.moveY += (down(KEYS.forward) - down(KEYS.back)) * pace;
    out.yaw += this.yaw;
    out.pitch += this.pitch;
    out.fire ||= this.button || this.shot;
    out.crouch ||= down(KEYS.crouch) === 1 || hit(KEYS.crouch);
    out.cover ||= this.shelter || down(KEYS.cover) === 1 || hit(KEYS.cover);
    out.jump ||= hit(KEYS.jump);
    out.reload ||= hit(KEYS.reload);
    out.switchWeapon ||= this.wheel || hit(KEYS.switchWeapon);
    out.use ||= hit(KEYS.use);
    out.pause ||= hit(KEYS.pause);
    const active = this.used || this.held.size > 0;
    this.pressed.clear();
    this.yaw = this.pitch = 0;
    this.shot = this.wheel = this.used = false;
    return active;
  }

  enable(on: boolean): void {
    this.on = on;
    this.release();
  }

  dispose(): void {
    this.abort.abort();
    if (this.locked) {
      document.exitPointerLock();
    }
  }

  private release(): void {
    this.held.clear();
    this.pressed.clear();
    this.button = this.shelter = this.shot = false;
    this.wheel = this.used = false;
    this.yaw = this.pitch = 0;
  }

  private keyDown(event: KeyboardEvent): void {
    if (!this.on || !HANDLED.has(event.code)) {
      return;
    }
    event.preventDefault();
    // (Ctrl + Z défait, il ne fait pas avancer)
    if (!event.repeat && !event.ctrlKey && !event.metaKey) {
      this.held.add(event.code);
      this.pressed.add(event.code);
      this.used = true;
    }
  }

  private mouseDown(event: MouseEvent): void {
    // (Safari fait suivre un toucher d'un faux clic)
    if (!this.on || this.finger) {
      return;
    }
    this.used = true;
    if (!this.locked) {
      void this.lock();
    } else if (event.button === 0) {
      this.button = this.shot = true;
    } else if (event.button === 2) {
      this.shelter = true;
    }
  }

  private mouseUp(event: MouseEvent): void {
    if (event.button === 0) {
      this.button = false;
    } else if (event.button === 2) {
      this.shelter = false;
    }
  }

  private turnWheel(event: WheelEvent): void {
    if (!this.on || !this.locked) {
      return;
    }
    event.preventDefault();
    // (une rafale compte pour un seul cran)
    this.wheel ||= event.timeStamp - this.wheelAt > WHEEL;
    this.wheelAt = event.timeStamp;
    this.used = true;
  }

  private mouseMove(event: MouseEvent): void {
    if (!this.on || !this.locked) {
      return;
    }
    this.yaw -= event.movementX * LOOK;
    this.pitch -= event.movementY * LOOK;
    this.used = true;
  }
}
