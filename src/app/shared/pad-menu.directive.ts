import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
} from "@angular/core";
import { PAD, PadEdges, PadLike, firstPad } from "../input/gamepad";
import { UiFeel } from "./ui-feel";

const ITEMS = "button:not(:disabled), a[href], input";

/** Une jauge qu'on tient part après ce temps, puis se traverse en celui-là (ms) */
const [HOLD, CROSS] = [350, 2000];
/** Entre deux crans, au plus vite et au plus lent (ms) */
const [FAST, SLOW] = [40, 180];

const isField = (item: EventTarget | null): item is HTMLInputElement =>
  item instanceof HTMLInputElement;

/**
 * Un menu à la manette : croix ou stick gauche pour choisir, A pour valider, B ou
 * Start pour revenir. De côté, une jauge change de valeur, et glisse tant qu'on tient. Les
 * flèches du clavier marchent aussi.
 */
@Directive({
  selector: "[appPadMenu]",
  host: { "(document:keydown)": "keyDown($event)" },
})
export class PadMenuDirective {
  /** La page lit la manette et les flèches elle-même, pour l'instant */
  readonly padOff = input(false);
  readonly back = output<void>();
  /** L1 et R1 : l'onglet d'avant, ou le suivant */
  readonly turned = output<1 | -1>();
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly feel = inject(UiFeel);
  private readonly edges = new PadEdges();
  private tilted = 0;
  /** Le côté qu'on tient sur une jauge, et quand passer le cran suivant (ms) */
  private holding: { readonly side: number; next: number } | null = null;

  constructor() {
    let request = 0;
    const poll = () => {
      request = requestAnimationFrame(poll);
      const pad = firstPad();
      if (pad) {
        this.update(pad);
      } else {
        this.edges.reset();
      }
    };
    afterNextRender(() => poll());
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(request));
  }

  update(pad: PadLike, now = performance.now()): void {
    const pressed = this.edges.update(pad);
    if (this.asleep()) {
      this.holding = null;
      return;
    }
    const y = pad.axes[1] ?? 0;
    const x = pad.axes[0] ?? 0;
    const main = Math.abs(x) > Math.abs(y) ? x : y;
    const tilt = Math.abs(main) > 0.5 ? Math.sign(main) : 0;
    const moved = tilt !== this.tilted ? tilt : 0;
    this.tilted = tilt;
    const flat = Math.abs(x) > Math.abs(y);
    this.slide(pad, flat ? tilt : 0, now);
    if (pressed(PAD.down) || (moved > 0 && !flat)) {
      this.move(1, "y");
    } else if (pressed(PAD.up) || (moved < 0 && !flat)) {
      this.move(-1, "y");
    } else if (pressed(PAD.right) || moved > 0) {
      this.move(1, "x");
    } else if (pressed(PAD.left) || moved < 0) {
      this.move(-1, "x");
    } else if (pressed(PAD.a)) {
      const items = this.items();
      (items.find((item) => item === document.activeElement) ?? items[0])
        // (le premier bouton est le choix évident)
        ?.click();
    } else if (pressed(PAD.b) || pressed(PAD.start)) {
      this.feel.play("back");
      this.back.emit();
    } else if (pressed(PAD.lb) || pressed(PAD.rb)) {
      this.feel.play("move");
      this.turned.emit(pressed(PAD.rb) ? 1 : -1);
    }
  }

  /** La page lit la manette elle-même, ou un écran est posé par-dessus */
  private asleep(): boolean {
    return this.padOff() || !!this.host.closest("[inert]");
  }

  protected keyDown(event: KeyboardEvent): void {
    // (à l'ouverture d'un écran, rien n'est choisi : la touche arrive à la page)
    const ours =
      event.target === document.body ||
      this.host.contains(event.target as Node | null);
    if (this.asleep() || !ours || !this.items().length) {
      return;
    }
    const [, way] = /^Arrow(Down|Right|Up|Left)$/.exec(event.code) ?? [];
    const { target } = event;
    const side = way === "Left" || way === "Right";
    // (dans un champ de texte, elles déplacent le curseur)
    if (way && !(side && isField(target) && target.type !== "range")) {
      event.preventDefault();
      const step = way === "Down" || way === "Right" ? 1 : -1;
      this.move(step, way === "Down" || way === "Up" ? "y" : "x");
    }
  }

  /** Tant qu'on tient un côté, la jauge choisie continue de glisser */
  private slide({ buttons }: PadLike, tilt: number, now: number): void {
    const gauge = document.activeElement;
    const side = buttons[PAD.right]?.pressed
      ? 1
      : buttons[PAD.left]?.pressed
        ? -1
        : tilt;
    if (!side || !isField(gauge) || gauge.type !== "range") {
      this.holding = null;
      return;
    }
    if (this.holding?.side !== side) {
      // (le premier cran vient de l'appui lui-même)
      this.holding = { side, next: now + HOLD };
      return;
    }
    if (now >= this.holding.next) {
      const notches = (+gauge.max - +gauge.min) / (+gauge.step || 1);
      this.holding.next = now + Math.min(SLOW, Math.max(FAST, CROSS / notches));
      this.move(side > 0 ? 1 : -1, "x");
    }
  }

  private items(): HTMLElement[] {
    // (derrière une question ouverte, rien ne se choisit)
    return [...this.host.querySelectorAll<HTMLElement>(ITEMS)].filter(
      (item) => !item.closest("[inert]"),
    );
  }

  /** Le plus proche de ce côté ; sinon le suivant dans l'ordre de la page */
  private move(step: 1 | -1, axis: "x" | "y"): void {
    const now = document.activeElement;
    if (axis === "x" && isField(now) && now.type === "range") {
      now[step > 0 ? "stepUp" : "stepDown"]();
      now.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    this.feel.play("move");
    const items = this.items();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = at < 0 ? 0 : (at + step + items.length) % items.length;
    (nearest(items, items[at], step, axis) ?? items[next])?.focus({
      focusVisible: true,
    } as FocusOptions);
  }
}

function nearest(
  items: readonly HTMLElement[],
  from: HTMLElement | undefined,
  step: 1 | -1,
  axis: "x" | "y",
): HTMLElement | null {
  if (!from) {
    return null;
  }
  const middle = (item: HTMLElement) => {
    const { left, top, width, height } = item.getBoundingClientRect();
    const [x, y] = [left + width / 2, top + height / 2];
    return axis === "x" ? [x, y] : [y, x];
  };
  const [a, b] = middle(from) as [number, number];
  let best: HTMLElement | null = null;
  let least = Infinity;
  for (const item of items) {
    const [c, d] = middle(item) as [number, number];
    const ahead = (c - a) * step;
    // (de côté, un écart compte double : on reste dans sa ligne ou sa colonne)
    const far = ahead + Math.abs(d - b) * (axis === "x" ? 6 : 2);
    if (ahead > 4 && far < least && (axis === "y" || Math.abs(d - b) < 40)) {
      best = item;
      least = far;
    }
  }
  return best;
}
