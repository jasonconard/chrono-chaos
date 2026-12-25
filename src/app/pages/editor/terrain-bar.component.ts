import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";
import { TerrainState, highsOf, metres } from "./terrain-state";

/** Ce qu'on peut faire du plateau, de la rampe, du bassin ou de la clôture choisis */
@Component({
  selector: "app-terrain-bar",
  imports: [IconComponent],
  template: `
    <div class="cut what">
      <b>{{ land.name() }}</b>
      <small>{{ land.about() }}</small>
    </div>
    @if (highs(); as shown) {
      <div class="steps" role="group" [attr.aria-label]="shown.name">
        @for (one of shown.all; track one) {
          <button
            class="slant"
            type="button"
            [attr.aria-pressed]="shown.now === one"
            (click)="land.raise(one)"
          >
            {{ metres(one) }}
          </button>
        }
      </div>
    }
    @if (depth(); as now) {
      <div class="steps" role="group" aria-label="Profondeur">
        <button
          class="slant"
          type="button"
          [attr.aria-pressed]="now === 'low'"
          (click)="land.deepen(false)"
        >
          On patauge
        </button>
        <button
          class="slant"
          type="button"
          [attr.aria-pressed]="now === 'deep'"
          (click)="land.deepen(true)"
        >
          On s’y noie
        </button>
      </div>
    }
    @if (wide()) {
      <div class="sizes">
        @for (one of sizes(); track one.size) {
          <div role="group" [attr.aria-label]="one.name">
            <span>{{ one.name }}</span>
            <button
              class="button"
              type="button"
              [attr.aria-label]="one.name + ' : un mètre de moins'"
              (click)="land.grow(one.size, -1)"
            >
              <app-icon name="minus" />
            </button>
            <output>{{ one.long }} m</output>
            <button
              class="button"
              type="button"
              [attr.aria-label]="one.name + ' : un mètre de plus'"
              (click)="land.grow(one.size, 1)"
            >
              <app-icon name="plus" />
            </button>
          </div>
        }
      </div>
    }
    <div class="acts">
      <button class="cut" type="button" (click)="land.turn()">
        <app-icon name="turn" />Tourner
      </button>
      <button class="cut" type="button" (click)="land.copy()">
        <app-icon name="copy" />Copier
      </button>
      <button class="cut delete" type="button" (click)="state.remove()">
        <app-icon name="trash" />Supprimer
      </button>
      <button class="cut yes" type="button" (click)="state.choose(null)">
        <app-icon name="check" />Terminé
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      gap: 9px;
    }
    .what {
      --corner: 11px;
      display: flex;
      flex: 0 0 122px;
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
        color: var(--dim);
      }
    }
    .steps {
      display: flex;
      flex: 1 1 280px;
      align-items: center;

      button {
        flex: 1;
        min-width: 0;
        height: 62px;
        padding: 0 4px;
        font-size: 0.92rem;
        font-weight: 700;
      }
    }
    .acts {
      display: flex;
      flex: 1 1 330px;
      gap: 7px;

      button {
        --corner: 10px;
        display: flex;
        flex: 1 1 0;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 5px;
        min-width: 0;
        height: 62px;
        padding: 0 4px;
        font-size: 0.8rem;
        font-weight: 700;
      }

      app-icon {
        font-size: 1.25rem;
        color: var(--accent);
      }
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

      &:focus-visible {
        --edge: #fff;
      }
    }
    .sizes {
      display: grid;
      gap: 4px;

      > div {
        display: grid;
        grid-template-columns: 1fr 48px 4rem 48px;
        align-items: center;
        font-weight: 600;
      }

      output {
        text-align: center;
      }

      button {
        --corner: 9px;
        width: 48px;
        padding: 0;
      }
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        flex-direction: column;
        gap: 14px;
      }
      .what,
      .steps,
      .acts {
        flex: none;
      }
      .steps button {
        height: 48px;
      }
      .acts {
        display: grid;
        grid-template-columns: 1fr 1fr;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TerrainBarComponent {
  /** Le panneau de l'ordinateur : la taille s'y règle aussi au bouton */
  readonly wide = input.required<boolean>();
  protected readonly state = inject(EditorState);
  protected readonly land = inject(TerrainState);
  protected readonly metres = metres;

  protected readonly highs = computed(() => {
    const piece = this.land.piece();
    if (piece?.kind !== "mound") {
      return null;
    }
    const now = piece.one.high;
    const name = now < 0 ? "Profondeur" : "Hauteur";
    return { name, now, all: highsOf(now) };
  });
  protected readonly depth = computed(() => {
    const piece = this.land.piece();
    return piece?.kind === "pool" ? (piece.one.deep ? "deep" : "low") : null;
  });
  protected readonly sizes = computed(() => {
    const { w, d } = this.land.area() ?? { w: 0, d: 0 };
    return [
      { size: "w", name: "Longueur", long: w } as const,
      { size: "d", name: "Largeur", long: d } as const,
    ].filter(({ long }) => long > 0);
  });
}
