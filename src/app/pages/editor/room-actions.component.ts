import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { IconComponent } from "../../shared/icon.component";
import { DecorState } from "./decor-state";
import { EditorState } from "./editor-state";
import { HandState } from "./hand-state";
import { HouseState } from "./house-state";

/** Ce qu'on peut faire de ce qui est choisi : une salle, un escalier, un bâtiment */
@Component({
  selector: "app-room-actions",
  imports: [IconComponent],
  template: `
    <button class="cut" type="button" (click)="hand.move()">
      <app-icon name="drag" />Déplacer
    </button>
    <button class="cut" type="button" (click)="hand.turn()">
      <app-icon name="turn" />Tourner
    </button>
    @if (houses.house()) {
      <button class="cut" type="button" (click)="houses.dismantle()">
        <app-icon class="hammers" name="hammers" />Démonter
      </button>
    }
    @if (state.hall()) {
      <button class="cut tool" type="button" (click)="state.use('walls')">
        <app-icon name="door" />Murs
      </button>
      <button class="cut tool" type="button" (click)="state.use('dress')">
        <app-icon name="roller" />Habillage
      </button>
      <button class="cut tool" type="button" (click)="state.use('height')">
        <app-icon name="tall" />Hauteur
      </button>
      <button
        class="cut"
        type="button"
        [disabled]="state.full()"
        (click)="decor.furnish()"
      >
        <app-icon name="chair" />Meubler
      </button>
    }
    <button
      class="cut"
      type="button"
      [disabled]="state.full()"
      (click)="hand.copy()"
    >
      <app-icon name="copy" />Copier
    </button>
    <button class="cut delete" type="button" (click)="state.remove()">
      <app-icon name="trash" />Supprimer
    </button>
  `,
  styles: `
    :host {
      display: flex;
      gap: 7px;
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
    .hammers {
      color: #ffb02a;
    }
    .delete app-icon {
      color: #ff8a7a;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      // (murs, habillage et hauteur ont leurs onglets en dessous)
      .tool {
        display: none;
      }
      :host {
        display: grid;
        grid-template-columns: 1fr 1fr;
      }
      button {
        flex-direction: row;
        justify-content: flex-start;
        gap: 8px;
        height: 48px;
        padding: 0 10px;
        font-size: 0.92rem;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomActionsComponent {
  protected readonly state = inject(EditorState);
  protected readonly decor = inject(DecorState);
  protected readonly hand = inject(HandState);
  protected readonly houses = inject(HouseState);
}
