import {
  ChangeDetectionStrategy,
  Component,
  inject,
  output,
} from "@angular/core";
import { HOUSES, type HouseSpec } from "../../craft/house-list";
import { EditorState } from "./editor-state";
import { HouseState } from "./house-state";

/** Chacun, et sa photo de 160 × 90 px */
const SPECS = HOUSES.map((spec) => ({
  ...spec,
  photo: `url(assets/editor/batiments/${spec.id}.webp)`,
}));

/** Les bâtiments connus à poser : une bande au téléphone, une grille à l'ordinateur */
@Component({
  selector: "app-houses-band",
  template: `
    @if (houses.off(); as reason) {
      <p>{{ reason }}</p>
    } @else {
      @for (one of specs; track one.id) {
        <button
          class="cut"
          type="button"
          [attr.aria-pressed]="houses.held()?.id === one.id"
          [disabled]="state.full()"
          (click)="taken.emit(one)"
        >
          <i [style.background-image]="one.photo"></i>
          <span>{{ one.name }}</span>
        </button>
      }
      @if (state.full()) {
        <p role="status">Carte pleine</p>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 7px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    button {
      --corner: 9px;
      display: flex;
      flex: 1 0 92px;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      height: 74px;
      padding: 5px 5px 6px;
      font-size: 0.8rem;
      font-weight: 700;
      line-height: 1;

      &[aria-pressed="true"] {
        --fill: #0b5a76;
        color: var(--accent);
      }
    }
    // (sans sa photo, il reste un fond uni)
    i {
      height: 45px;
      aspect-ratio: 16 / 9;
      background: var(--portrait) center / cover;
    }
    p {
      align-self: center;
      min-height: 48px;
      align-content: center;
      font-weight: 700;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        overflow: visible;
      }
      button {
        height: 104px;
      }
      i {
        height: 72px;
      }
      p {
        grid-column: 1 / -1;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HousesBandComponent {
  protected readonly state = inject(EditorState);
  protected readonly houses = inject(HouseState);
  protected readonly specs = SPECS;
  readonly taken = output<HouseSpec>();
}
