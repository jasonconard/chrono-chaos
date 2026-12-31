import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { portraitOf } from "../game/creations";
import type { CastId } from "../sim/cast";

const TALL: ReadonlySet<CastId> = new Set([
  ...(["brutus", "xzirr", "vrac", "compost", "canape", "girolle"] as const),
  ...(["thermidor", "cabriole", "cagouille", "hortense"] as const),
  ...(["coprin", "firmin", "toner", "soupape", "planton"] as const),
  "rancune",
]);

/** Le visage d'un personnage : le haut de son image en pied, à la taille voulue */
@Component({
  selector: "app-face",
  template: `<span
    [class.small]="cast() === 'hana'"
    [class.low]="cast() === 'pepin'"
    [class.big]="tall()"
    [style.background-image]="'url(' + image() + ')'"
  ></span>`,
  styles: `
    :host {
      display: block;
      container-type: size;
      border-radius: 4px;
      background: var(--portrait);
      overflow: hidden;
    }
    span {
      /* Part de la largeur de l'image à montrer, et de sa hauteur à sauter */
      --part: 0.6;
      --skip: 0.05;
      --wide: calc(100cqh / var(--part));
      display: block;
      height: 100%;
      background: no-repeat 50% calc(var(--wide) * var(--skip) * -1.83) /
        var(--wide) auto;
    }
    .small {
      --part: 0.52;
      --skip: 0.17;
    }
    /* (son œil est au milieu du parapluie) */
    .low {
      --skip: 0.22;
    }
    .big {
      --part: 0.68;
      --skip: 0.01;
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FaceComponent {
  readonly cast = input.required<CastId>();
  /** Le numéro d'un personnage créé, montré à la place */
  readonly made = input<string | null>(null);
  /** Ceux qui dépassent : antennes, casque, voiles, géranium, ombrelle… */
  protected readonly tall = computed(() => TALL.has(this.cast()));
  protected readonly image = computed(() =>
    portraitOf(this.cast(), this.made()),
  );
}
