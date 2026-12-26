import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from "@angular/core";
import { MODULES, type Module } from "../../craft/modules";
import { EditorState } from "./editor-state";
import { EraPickerComponent } from "./era-picker.component";
import { EraState } from "./era-state";

/** Les salles à poser : une bande au téléphone, une grille à l'ordinateur */
@Component({
  selector: "app-rooms-band",
  imports: [EraPickerComponent],
  template: `
    <app-era-picker [(era)]="shop.era" [(open)]="choosing" />
    @for (one of modules(); track one.id) {
      <button
        class="cut"
        type="button"
        [attr.aria-pressed]="state.held()?.name === one.name"
        [disabled]="state.full()"
        (click)="picked.emit(one)"
      >
        <img
          [src]="'assets/editor/' + one.id + '.webp'"
          alt=""
          width="192"
          height="144"
          decoding="async"
        />
        <span>{{ one.name }}</span>
      </button>
    }
    @if (state.full()) {
      <p role="status">Carte pleine</p>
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
      flex: 1 0 86px;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      height: 74px;
      padding: 4px 4px 6px;
      font-size: 0.8rem;
      font-weight: 700;

      &[aria-pressed="true"] {
        --fill: #0b5a76;
        color: var(--accent);
      }
    }
    img {
      width: auto;
      height: 46px;
    }
    p {
      align-self: center;
      font-weight: 700;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        overflow: visible;
      }
      button {
        height: 84px;
      }
      img {
        height: 54px;
      }
      p {
        grid-column: 1 / -1;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomsBandComponent {
  protected readonly state = inject(EditorState);
  protected readonly shop = inject(EraState);
  protected readonly choosing = signal(false);
  protected readonly modules = computed(() =>
    this.choosing() ? [] : MODULES.filter(this.shop.mine),
  );
  readonly picked = output<Module>();
}
