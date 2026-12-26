import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { KeeperService } from "../net/keeper.service";
import { IconComponent } from "./icon.component";

/** Garder la carte d'un ami, ou une carte inventée ; rien quand il n'y en a pas */
@Component({
  selector: "app-keep-map",
  imports: [IconComponent],
  template: `
    @if (keeper.state(); as state) {
      <!-- (le même bouton ensuite : à la manette, on ne perd pas sa place) -->
      <button
        class="button"
        type="button"
        [attr.aria-disabled]="state === 'kept' ? true : null"
        (click)="keeper.keep()"
      >
        @if (state === "kept") {
          <app-icon name="check" />Dans vos cartes
        } @else {
          <app-icon name="install" />
          <span>Garder<span class="rest"> cette carte</span></span>
        }
      </button>
      @if (state === "refused") {
        <small role="alert">
          Cet appareil a refusé l’enregistrement : son stockage est plein ou
          bloqué.
        </small>
      }
    }
  `,
  styles: `
    :host {
      display: contents;
    }
    /* (toute la largeur, dans une grille) */
    .button,
    small {
      grid-column: 1 / -1;
    }
    .button {
      justify-content: flex-start;
    }
    [aria-disabled] {
      cursor: default;
    }
    [aria-disabled]:not(:focus-visible) {
      --edge: transparent;
      --fill: transparent;
    }
    small {
      color: #ffa14a;
      font-size: 0.8rem;
      font-weight: 600;
      line-height: 1.2;
    }
    /* Au bout d'une ligne : court à l'œil, entier à l'oreille, pour laisser sa place au nom */
    :host(.tight) .rest {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    :host(.tight) .button {
      flex: none;
      max-width: 8.6rem;
      padding-inline: 12px;
      font-size: 0.95rem;
      line-height: 1.1;
    }
    :host(.tight) small {
      flex-basis: 100%;
      padding: 2px 4px 6px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KeepMapComponent {
  protected readonly keeper = inject(KeeperService);
}
