import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  viewChild,
} from "@angular/core";
import type { HudState } from "../game/hud-state";
import type { StealthHud } from "../game/stealth-hud";
import type { StickView, TouchButton } from "../input/touch";
import { WEAPON_NAMES } from "../game/weapon-names";
import { IconComponent } from "../shared/icon.component";
import { StickComponent } from "./stick.component";

/** Durée de l'éclat après un appui (ms) */
const AFTERGLOW = 160;

const DOOR = "M6 21V3h9v18M3 21h18M12 12h.01";
/** Le dessin du bouton d'action : une porte, un bouton, un canon sur pied, un écran,
 * une sortie */
const USES = {
  // (une main grande ouverte)
  Assommer:
    "M8 12.5V6a1.500 1.500 0 0 1 3 0v4.500V4.500a1.500 1.500 0 0 1 3 0v6V6a1.500 1.500 0 0 1 3 0v8.500c0 4-2.300 6.500-5.500 6.500-2.700 0-4.200-1.300-5.500-3.700l-2-3.800a1.500 1.500 0 0 1 2.600-1.500z",
  ...{ Ouvrir: DOOR, Fermer: DOOR },
  Appuyer: "M4 21h16M7 21v-4h10v4M12 3v9M8 9l4 4 4-4",
  Talisman:
    "M7.5 2.5h9v19h-9zM10 6.5h4M12 6.5v5M9.8 9h4.4M10.5 14.5h3M10.5 17.5h3",
  Tourelle: "M3 8h11M14 5h6v6h-6zM17 11v4M11 21l6-6 6 6",
  Caméras: "M3 5h18v12H3zM8 21h8M12 17v4M8 9l3 2-3 2",
  Quitter: "M10 4H5v16h5M10 12h10M16 8l4 4-4 4",
} as const;

/** Un poing fermé, le pouce devant */
const FIST =
  "M6 10.500V8a1.500 1.500 0 0 1 3 0V7a1.500 1.500 0 0 1 3 0 1.500 1.500 0 0 1 3 0v1a1.500 1.500 0 0 1 3 0v6c0 3.500-2.200 6-5.500 6-4 0-6.500-2.500-6.500-6v-2a1.500 1.500 0 0 1 1.500-1.500H12a1.500 1.500 0 0 1 0 3H9.500M9 8v2.500M12 7v3.500M15 7v4";

/** Le dessin des contrôles tactiles. `TouchSource` lit les `data-touch`. */
@Component({
  selector: "app-touch-pad",
  imports: [IconComponent, StickComponent],
  template: `
    <app-stick />
    <button type="button" class="pause" data-touch="pause" aria-label="Pause">
      <i></i>
    </button>
    <button
      type="button"
      class="cover"
      data-touch="cover"
      [class.none]="!shelter() && stance() !== 'cover'"
      [class.active]="stance() === 'cover'"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3l7 2.6V11c0 4.6-3 8-7 10-4-2-7-5.4-7-10V5.6z" />
      </svg>
      Couvert
    </button>
    <button
      type="button"
      class="crouch"
      data-touch="crouch"
      [class.active]="low()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" />
      </svg>
      {{ low() ? "Debout" : "Baissé" }}
    </button>
    <button type="button" class="jump" data-touch="jump">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" />
      </svg>
      Saut
    </button>
    @if (stealth(); as s) {
      @if (s.cans > 0) {
        <button
          type="button"
          class="reload"
          data-touch="reload"
          [class.active]="s.hand === 'can'"
        >
          <app-icon name="can" />
          {{ s.hand === "can" ? "Ranger" : "Canette" }}
        </button>
      }
    } @else if (!melee()) {
      <button type="button" class="reload" data-touch="reload">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 12a7 7 0 1 1-2-5l2 2M19 4v5h-5" />
        </svg>
        Charger
      </button>
    }
    @if (stealth()?.hand !== "can" && other(); as id) {
      <button
        type="button"
        class="swap"
        data-touch="swap"
        [attr.aria-label]="'Prendre : ' + names[id]"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 8h15l-4-4M20 16H5l4 4" />
        </svg>
        {{ names[id] }}
      </button>
    }
    @if ((camera()?.of ?? 0) > 1) {
      <button
        type="button"
        class="swap"
        data-touch="swap"
        aria-label="Caméra suivante"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path [attr.d]="USES['Caméras']" />
        </svg>
        Suivante
      </button>
    }
    @if (door(); as action) {
      <button
        type="button"
        class="use"
        data-touch="use"
        [class.strike]="action === 'Assommer'"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path [attr.d]="USES[action]" />
        </svg>
        {{ action }}
      </button>
    }
    @if (stealth()?.hand === "fists") {
      <button type="button" class="fire" data-touch="fire">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path [attr.d]="FIST" />
        </svg>
        Frapper
      </button>
    } @else if (stealth()?.hand !== "can") {
      <button type="button" class="fire" data-touch="fire" aria-label="Tir">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2v5M12 17v5M2 12h5M17 12h5M12 5.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 1 0 0-13M12 12h.01"
          />
        </svg>
      </button>
    } @else {
      <button
        type="button"
        class="fire"
        data-touch="fire"
        [class.empty]="stealth()?.cans === 0"
      >
        <app-icon name="can" />
        Lancer
      </button>
    }
  `,
  styleUrl: "./touch-pad.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TouchPadComponent {
  /** Montre « Couvert » : un obstacle est à portée */
  readonly shelter = input(false);
  /** L'autre arme portée : le bouton la montre, et n'existe que s'il y en a une */
  readonly other = input<HudState["other"]>(null);
  /** Derrière une caméra : le même bouton passe à la suivante */
  readonly camera = input<HudState["camera"]>(null);
  /** Une porte ou une tourelle est à portée */
  readonly door = input<HudState["door"]>(null);
  readonly stance = input<HudState["stance"]>("stand");
  /** Arme de corps à corps : rien à recharger */
  readonly melee = input(false);
  /** L'infiltration : ce qu'on a en main et en poche ; nul ailleurs */
  readonly stealth = input<Pick<StealthHud, "cans" | "hand"> | null>(null);
  protected readonly low = computed(
    () => this.stance() === "crouch" || this.stance() === "slide",
  );
  protected readonly names = WEAPON_NAMES;
  protected readonly USES = USES;
  protected readonly FIST = FIST;
  private readonly stick = viewChild.required(StickComponent);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fading = new Map<
    TouchButton,
    ReturnType<typeof setTimeout>
  >();

  /** Allume un bouton. Un appui très bref reste visible un instant. */
  press(button: TouchButton, on: boolean): void {
    clearTimeout(this.fading.get(button));
    const classes = this.host.nativeElement.querySelector(
      `[data-touch=${button}]`,
    )?.classList;
    if (on) {
      classes?.add("pressed");
    } else {
      const off = () => classes?.remove("pressed");
      this.fading.set(button, setTimeout(off, AFTERGLOW));
    }
  }

  moveStick(view: StickView | null): void {
    this.stick().move(view);
  }
}
