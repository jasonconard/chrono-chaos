import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import type { Dismantled } from "../../craft/dismantle";
import { IconComponent } from "../../shared/icon.component";
import { HouseState } from "./house-state";

/** Un bâtiment démonté pour voir : ce qui change, puis valider ou renoncer */
@Component({
  selector: "app-apart-bar",
  imports: [IconComponent],
  template: `
    <div class="cut news" role="status">
      <b>Démonté, il devient des salles à modifier</b>
      <p>{{ apart().changes.join(". ") }}.</p>
      @if (gone(); as text) {
        <p class="warn">{{ text }}</p>
      }
      @if (houses.why(); as text) {
        <p class="warn">{{ text }}</p>
      }
    </div>
    <button class="button" type="button" (click)="houses.cancel()">
      <app-icon name="close" />Annuler
    </button>
    <!-- (éteint mais pas désactivé : il dit pourquoi) -->
    <button
      class="button go"
      type="button"
      [attr.aria-disabled]="houses.fits() ? null : true"
      (click)="houses.put()"
    >
      <app-icon name="hammers" />Démonter
    </button>
  `,
  host: { class: "apart" },
  styles: `
    :host {
      display: flex;
      align-items: flex-end;
      gap: 8px;
    }
    .news {
      --corner: 11px;
      flex: 1;
      min-width: 0;
      padding: 8px 14px;
      font-size: 0.82rem;
      font-weight: 600;
      line-height: 1.25;

      b {
        color: #ffb02a;
        font-size: 0.95rem;
      }

      p {
        margin: 2px 0 0;
      }
    }
    .warn {
      color: #ff9a3a;
    }
    .button {
      flex: none;
      height: 62px;
    }
    .go {
      --edge: #ffe3b0;
      --fill: #ffb02a;
      color: var(--ink);

      app-icon {
        color: inherit;
      }

      &:focus-visible {
        --edge: #fff;
      }
    }
    [aria-disabled] {
      opacity: 0.45;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
      }
      .news {
        flex: none;
        padding: 12px 16px;
        font-size: 0.95rem;
        line-height: 1.4;

        b {
          font-size: 1.05rem;
        }

        p {
          margin-top: 6px;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApartBarComponent {
  readonly apart = input.required<Dismantled>();
  protected readonly houses = inject(HouseState);
  /** Ce qui n'a trouvé aucune place */
  protected readonly gone = computed((): string => {
    const { lost } = this.apart();
    return lost === 0
      ? ""
      : lost === 1
        ? "1 objet s’en va, faute de place"
        : `${lost} objets s’en vont, faute de place`;
  });
}
