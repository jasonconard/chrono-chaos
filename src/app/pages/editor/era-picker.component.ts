import {
  ChangeDetectionStrategy,
  Component,
  computed,
  model,
} from "@angular/core";
import type { Era } from "../../craft/blueprint";
import { UNIVERSES } from "./era-state";
import { SwatchComponent } from "./swatch.component";

/**
 * En tête d'une bande : l'univers où l'on est. Le toucher montre les autres à la place de
 * ce que la bande propose ; en choisir un y revient. Rien ne change sur la carte.
 */
@Component({
  selector: "app-era-picker",
  imports: [SwatchComponent],
  template: `
    @if (all.length > 1) {
      <button
        class="cut now"
        type="button"
        [attr.aria-expanded]="open()"
        (click)="open.set(!open())"
      >
        <app-swatch [paints]="now().paints" />
        <small>Univers</small>
        <span>{{ now().name }}</span>
      </button>
      @if (open()) {
        @for (one of all; track one.id) {
          <button
            class="cut"
            type="button"
            [attr.aria-pressed]="one.id === era()"
            (click)="choose(one.id)"
          >
            <app-swatch [paints]="one.paints" />
            <span>{{ one.name }}</span>
          </button>
        }
      }
    }
  `,
  styles: `
    // (ses boutons sont des cases de la bande, comme les autres)
    :host {
      display: contents;
    }
    button {
      --corner: 9px;
      display: flex;
      flex: 0 0 94px;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      height: 74px;
      padding: 6px 4px;
      font-size: 0.8rem;
      font-weight: 700;
      line-height: 1;

      &[aria-pressed="true"] {
        --fill: #0b5a76;
        color: var(--accent);
      }
    }
    app-swatch {
      width: calc(100% - 6px);
      height: 42px;
    }
    // Toujours en vue, même quand la bande défile
    .now {
      --edge: #ffd42a;
      position: sticky;
      left: 0;
      z-index: 1;

      app-swatch {
        height: 28px;
      }
      small {
        font-size: 0.72rem;
        font-weight: 600;
        color: var(--dim);
      }
      span {
        color: #ffd42a;
      }
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      button {
        height: 84px;

        app-swatch {
          height: 48px;
        }
      }
      .now {
        // (son cadre se place par rapport à lui)
        position: relative;
        grid-column: 1 / -1;
        flex-direction: row;
        justify-content: start;
        gap: 12px;
        height: 52px;
        padding: 0 12px;
        font-size: 0.95rem;

        app-swatch {
          width: 64px;
          height: 32px;
        }
        small {
          font-size: 0.85rem;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EraPickerComponent {
  readonly era = model.required<Era>();
  /** La bande montre les univers au lieu de ce qu'elle propose */
  readonly open = model(false);
  protected readonly all = UNIVERSES;
  protected readonly now = computed(
    () => UNIVERSES.find(({ id }) => id === this.era()) ?? UNIVERSES[0]!,
  );

  protected choose(era: Era) {
    this.era.set(era);
    this.open.set(false);
  }
}
