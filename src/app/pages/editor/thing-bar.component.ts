import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import { isPlacard } from "../../craft/placards";
import { SHAPES } from "../../craft/shapes";
import { IconComponent } from "../../shared/icon.component";
import { DecorState } from "./decor-state";
import { EditorState } from "./editor-state";
import { spanOf } from "./outline";

/** Un cran de hauteur (m) */
const NOTCH = 0.1;

const metres = (long: number): string => long.toFixed(1).replace(".", ",");

/** Ce qu'on peut faire de l'objet qu'on tient, ou de celui qu'on a choisi */
@Component({
  selector: "app-thing-bar",
  imports: [IconComponent],
  template: `
    <div class="cut what">
      <b>{{ name() }}</b>
      <small>{{ about() }}</small>
    </div>
    @if (decor.raising() && !decor.carried()) {
      <div class="raise" role="group" aria-label="Hauteur">
        <button
          class="cut"
          type="button"
          aria-label="Plus bas"
          (click)="decor.raise(-notch)"
        >
          <app-icon name="minus" />
        </button>
        <output>{{ high() }}</output>
        <button
          class="cut"
          type="button"
          aria-label="Plus haut"
          (click)="decor.raise(notch)"
        >
          <app-icon name="plus" />
        </button>
      </div>
      <button class="cut yes" type="button" (click)="decor.raising.set(false)">
        <app-icon name="check" />Terminé
      </button>
    } @else {
      <button class="cut" type="button" (click)="decor.turn()">
        <app-icon name="turn" />Tourner
      </button>
      <button
        class="cut"
        type="button"
        [attr.aria-pressed]="decor.magnet()"
        (click)="decor.magnet.set(!decor.magnet())"
      >
        <app-icon name="magnet" />Aimant
      </button>
      @if (decor.carried()) {
        <button class="cut" type="button" (click)="decor.cancel()">
          <app-icon name="close" />Annuler
        </button>
        <button
          class="cut yes"
          type="button"
          [attr.aria-disabled]="decor.landed()?.refused ? true : null"
          (click)="decor.put()"
        >
          <app-icon name="check" />Poser
        </button>
      } @else {
        <button class="cut" type="button" (click)="decor.raising.set(true)">
          <app-icon name="tall" />Hauteur
        </button>
        <button
          class="cut"
          type="button"
          [disabled]="state.full()"
          (click)="decor.copy()"
        >
          <app-icon name="copy" />Copier
        </button>
        @if (sign()) {
          <button class="cut" type="button" (click)="decor.compose()">
            <app-icon name="pencil" />Texte
          </button>
        } @else {
          <button class="cut" type="button" (click)="decor.replace()">
            <app-icon name="swap" />Remplacer
          </button>
        }
        <button class="cut delete" type="button" (click)="state.remove()">
          <app-icon name="trash" />Supprimer
        </button>
        <button class="cut yes" type="button" (click)="state.choose(null)">
          <app-icon name="check" />Terminé
        </button>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 7px;
    }
    .what {
      --corner: 11px;
      display: flex;
      flex: 0 0 172px;
      flex-direction: column;
      justify-content: center;
      height: 62px;
      padding: 0 12px;

      b {
        color: var(--accent);
        font-size: 1rem;
      }

      small {
        font-size: 0.8rem;
        font-weight: 600;
        line-height: 1.15;
        color: var(--dim);
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
      }
    }
    button {
      --corner: 10px;
      display: flex;
      flex: 1 1 0;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      min-width: 0;
      height: 62px;
      padding: 0 2px;
      font-size: 0.78rem;
      font-weight: 700;
    }
    app-icon {
      font-size: 1.25rem;
      color: var(--accent);
    }
    button[aria-pressed="true"] {
      --edge: var(--accent);
      --fill: #0b5a76;
      color: var(--text);
      filter: none;
    }
    .delete app-icon {
      color: #ff8a7a;
    }
    .yes {
      --edge: #d5f8ff;
      --fill: var(--accent);
      color: var(--ink);

      app-icon {
        color: inherit;
      }
    }
    [aria-disabled] {
      opacity: 0.45;
    }
    .raise {
      display: flex;
      flex: 4 1 0;
      gap: 7px;
      align-items: center;
    }
    output {
      flex: 1.6 1 0;
      font-size: 1.1rem;
      font-weight: 700;
      text-align: center;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .what,
      .raise {
        grid-column: 1 / -1;
      }
      button {
        flex-direction: row;
        justify-content: flex-start;
        gap: 8px;
        height: 48px;
        padding: 0 10px;
        font-size: 0.92rem;
      }
      .raise button {
        justify-content: center;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThingBarComponent {
  protected readonly state = inject(EditorState);
  protected readonly decor = inject(DecorState);
  protected readonly notch = NOTCH;

  protected readonly name = computed(
    () => this.decor.carried()?.name ?? this.decor.spec()?.name ?? "Objet",
  );
  /** Une pancarte : on y écrit, au lieu de la remplacer */
  protected readonly sign = computed(() => {
    const thing = this.decor.thing();
    return !!thing && isPlacard(thing);
  });
  protected readonly about = computed(() => {
    const held = this.decor.carried();
    const spec = this.decor.spec();
    if (held && !held.from) {
      return "Touchez où le mettre";
    }
    if (!spec) {
      return "";
    }
    if (this.sign()) {
      const { text } = this.decor.thing()!;
      return text ? `« ${text} »` : "Rien d’écrit";
    }
    const { wide, deep } = spanOf(spec.box);
    const solid = !SHAPES[spec.id]
      ? "Se traverse"
      : spec.family === "extras"
        ? "On en fait le tour"
        : "Solide";
    return `${solid}, ${metres(wide)} × ${metres(deep)} m`;
  });
  protected readonly high = computed(() => {
    const { y = 0 } = this.decor.thing() ?? {};
    return y ? `${metres(y)} m du sol` : "Au sol";
  });
}
