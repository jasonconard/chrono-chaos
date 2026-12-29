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
import { PadUse } from "./pad-use";
import { type Way, wayTo } from "./pad-way";
import { UiFeel } from "./ui-feel";

const ITEMS = "button:not(:disabled), a[href], input";

/** Une jauge qu'on tient part après ce temps, puis se traverse en celui-là (ms) */
const [HOLD, CROSS] = [350, 2000];
/** Entre deux crans, au plus vite et au plus lent (ms) */
const [FAST, SLOW] = [40, 180];
/** Une direction tenue avance seule après ce temps, puis à ce rythme (ms) */
const [WAIT, PACE] = [400, 130];
/** Le stick : incliné au-delà, relâché en deçà */
const [TILT, REST] = [0.5, 0.35];

const isField = (item: EventTarget | null): item is HTMLInputElement =>
  item instanceof HTMLInputElement;

/**
 * Un menu à la manette : croix ou stick gauche pour choisir (tenir fait défiler), A pour
 * valider, B pour revenir, Start pour lancer le bouton principal. De côté, une jauge
 * change de valeur, et glisse tant qu'on tient. Les flèches du clavier marchent aussi.
 *
 * `data-pad-first` dit où commence la page : sur le choix en cours, s'il y en a un, ou
 * tout en haut (`data-pad-first="top"`).
 */
@Directive({
  selector: "[appPadMenu]",
  host: { "(document:keydown)": "keyDown($event)" },
})
export class PadMenuDirective {
  /** La page lit la manette et les flèches elle-même, pour l'instant */
  readonly padOff = input(false);
  /** Start lance le bouton principal ; ou revient, où « Jouer » serait une surprise */
  readonly start = input<"main" | "back">("main");
  /** L'écran choisit son premier bouton lui-même, un peu après : rien avant */
  readonly later = input(false);
  readonly back = output<void>();
  /** L1 et R1 : l'onglet d'avant, ou le suivant */
  readonly turned = output<1 | -1>();
  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly feel = inject(UiFeel);
  private readonly edges = new PadEdges();
  private readonly use = inject(PadUse);
  private tilted: Way | null = null;
  /** La direction tenue, et quand avancer encore (ms) */
  private going: { readonly way: Way; next: number } | null = null;
  /** La colonne qu'on descend, et le dernier bouton qu'elle a donné */
  private lane: { readonly x: number | null; readonly on: Element } | null =
    null;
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
    const way = this.wayOf(pad);
    if (way || pad.buttons.some((button) => button.pressed)) {
      this.use.take();
    }
    if (this.asleep()) {
      this.holding = null;
      this.going = way && { way, next: Infinity };
      return;
    }
    // (rien de choisi : la direction ne fait que montrer où l'on est)
    const shown = this.use.on && !this.later() && this.show();
    this.slide(way, now);
    if (way !== this.going?.way) {
      this.going = way && { way, next: now + WAIT };
      if (shown) {
        this.feel.play("move");
      } else if (way) {
        this.move(way);
      }
    } else if (this.going && now >= this.going.next) {
      this.going.next = now + PACE;
      this.move(this.going.way, true);
    }
    if (way) {
      return;
    }
    if (pressed(PAD.a)) {
      this.chosen()?.click();
    } else if (pressed(PAD.start) && this.start() === "main") {
      this.launch();
    } else if (pressed(PAD.b) || pressed(PAD.start)) {
      this.leave();
    } else if (pressed(PAD.lb) || pressed(PAD.rb)) {
      this.feel.play("move");
      this.turned.emit(pressed(PAD.rb) ? 1 : -1);
    }
  }

  /** La croix d'abord, sinon le stick, du côté où il penche le plus */
  private wayOf({ axes, buttons }: PadLike): Way | null {
    const cross = (["down", "up", "right", "left"] as const).find(
      (way) => buttons[PAD[way]]?.pressed,
    );
    const [x = 0, y = 0] = axes;
    const flat = Math.abs(x) > Math.abs(y);
    const far = Math.max(Math.abs(x), Math.abs(y));
    this.tilted =
      far <= (this.tilted ? REST : TILT)
        ? null
        : flat
          ? x > 0
            ? "right"
            : "left"
          : y > 0
            ? "down"
            : "up";
    return cross ?? this.tilted;
  }

  private leave(): void {
    this.feel.play("back");
    this.back.emit();
  }

  /** Le bouton principal de l'écran ; s'il n'y en a pas, Start revient */
  private launch(): void {
    if (this.later() && !this.within()) {
      return;
    }
    const main = [
      ...this.host.querySelectorAll<HTMLElement>(".button-main"),
    ].filter((item) => !item.closest("[inert]"));
    if (main.length) {
      // (« Jouer » vient après « Nouvelle carte ». Éteint, il ne fait rien)
      main.at(-1)!.click();
    } else {
      this.leave();
    }
  }

  /** Le bouton choisi, parmi ceux de ce menu */
  private within(): HTMLElement | undefined {
    return this.items().find((item) => item === document.activeElement);
  }

  private chosen(): HTMLElement | undefined {
    return this.within() ?? (this.later() ? undefined : this.first());
  }

  /**
   * Où commence la page : le choix en cours, sinon le premier bouton sous l'en-tête. Rien
   * tant que la page se remplit : A n'y ferait que revenir. */
  private first(): HTMLElement | undefined {
    // (un champ de texte ouvrirait le clavier du téléphone)
    const items = this.items().filter(
      (item) => !isField(item) || item.type === "range",
    );
    const opening = items.filter((item) => item.closest("[data-pad-first]"));
    const chosen = opening.find(
      (item) =>
        item.getAttribute("aria-pressed") === "true" &&
        !item.closest("[data-pad-first='top']"),
    );
    return (
      chosen ?? opening[0] ?? items.find((item) => !item.closest("header"))
    );
  }

  /** Plus rien n'est choisi (page ouverte, étape changée) : on le remontre */
  private show(): boolean {
    const now = document.activeElement;
    const lost = !now || now === document.body || !!now.closest("[inert]");
    const first = lost ? this.first() : undefined;
    first?.focus({ focusVisible: true } as FocusOptions);
    return !!first;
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
    this.use.drop();
    // (dans un champ de texte, elles déplacent le curseur)
    if (way && !(side && isField(target) && target.type !== "range")) {
      event.preventDefault();
      this.move(way.toLowerCase() as Way);
    }
  }

  /** Tant qu'on tient un côté, la jauge choisie continue de glisser */
  private slide(way: Way | null, now: number): void {
    const gauge = document.activeElement;
    const side = way === "right" ? 1 : way === "left" ? -1 : 0;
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
      this.notch(gauge, side);
    }
  }

  private notch(gauge: HTMLInputElement, side: number): void {
    gauge[side > 0 ? "stepUp" : "stepDown"]();
    gauge.dispatchEvent(new Event("input", { bubbles: true }));
  }

  private items(): HTMLElement[] {
    // (derrière une question ouverte, rien ne se choisit)
    return [...this.host.querySelectorAll<HTMLElement>(ITEMS)].filter(
      (item) => !item.closest("[inert]"),
    );
  }

  /** Le bouton d'à côté. En défilant tout seul, on ne boucle pas. */
  private move(way: Way, flowing = false): void {
    const now = document.activeElement;
    const side = way === "left" || way === "right";
    if (side && isField(now) && now.type === "range") {
      // (tenue, la jauge glisse à son propre rythme)
      if (!flowing) {
        this.notch(now, way === "right" ? 1 : -1);
      }
      return;
    }
    const next = this.within()
      ? this.beside(way, flowing)
      : (this.first() ?? this.items()[0]);
    if (next && next !== now) {
      this.feel.play("move");
      next.focus({ focusVisible: true } as FocusOptions);
    }
  }

  private beside(way: Way, flowing: boolean): HTMLElement | undefined {
    const all = this.items().map((item) => ({
      item,
      rect: item.getBoundingClientRect(),
    }));
    const seen = all.filter(({ rect }) => rect.width > 0);
    const now = document.activeElement!;
    const ahead = way === "down" || way === "right" ? 1 : -1;
    // (sans mise en page, l'ordre de la page)
    if (!seen.length) {
      const at = all.findIndex(({ item }) => item === now) + ahead;
      return all[flowing ? at : (at + all.length) % all.length]?.item;
    }
    const at = seen.findIndex(({ item }) => item === now);
    const boxes = seen.map(({ item, rect }) => ({
      ...{ left: rect.left, right: rect.right },
      ...{ top: rect.top, bottom: rect.bottom },
      kin: item.closest("li")?.parentElement ?? item.parentElement,
    }));
    const lane = this.lane?.on === now ? this.lane.x : null;
    const found = wayTo(boxes, at, way, lane, !flowing);
    const next = seen[found.at]?.item;
    this.lane = next ? { x: found.lane, on: next } : null;
    return next;
  }
}
