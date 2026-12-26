import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import type { Top } from "../../craft/blueprint";
import { topOf } from "../../craft/dresses";
import { type Height, setHeight, setTop } from "../../craft/tune";
import { EditorState } from "./editor-state";
import { RoomSizeComponent } from "./room-size.component";

const HEIGHTS: readonly { readonly id: Height; readonly name: string }[] = [
  { id: "one", name: "Un étage" },
  { id: "two", name: "Deux étages" },
  { id: "open", name: "Ciel ouvert" },
];
const TOPS: readonly { readonly id: Top | null; readonly name: string }[] = [
  { id: null, name: "Auto" },
  { id: "gable", name: "Pentu" },
  { id: "terrace", name: "Terrasse" },
  { id: "flat", name: "Plat" },
];

/** La hauteur d'une salle, son toit et sa taille */
@Component({
  selector: "app-height-panel",
  imports: [RoomSizeComponent],
  template: `
    <div class="rows">
      <div role="group" aria-label="Hauteur">
        <span>Hauteur</span>
        <div class="options">
          @for (one of heights; track one.id) {
            <button
              class="slant"
              type="button"
              [attr.aria-pressed]="height() === one.id"
              (click)="raise(one.id)"
            >
              {{ one.name }}
            </button>
          }
        </div>
      </div>
      <div role="group" aria-label="Toit">
        <span>Toit</span>
        <div class="options">
          @for (one of tops; track one.id) {
            <button
              class="slant"
              type="button"
              [disabled]="height() === 'open'"
              [attr.aria-pressed]="top() === one.id"
              (click)="cover(one.id)"
            >
              {{ one.name }}
            </button>
          }
        </div>
      </div>
    </div>
    <app-room-size class="size" />
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 28px;
    }
    .rows {
      display: grid;
      flex: 1;
      gap: 6px;

      > div {
        display: grid;
        grid-template-columns: 4.6rem 1fr;
        align-items: center;
        font-weight: 600;
      }
    }
    .options button {
      min-height: 48px;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      .size {
        display: none;
      }
      .rows > div {
        grid-template-columns: 1fr;
        gap: 4px;
      }
      .options button {
        padding: 0 4px;
        font-size: 0.85rem;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeightPanelComponent {
  private readonly state = inject(EditorState);
  protected readonly heights = HEIGHTS;
  protected readonly tops = TOPS;
  protected readonly height = computed((): Height => {
    const hall = this.state.hall();
    return hall && topOf(hall) === "open"
      ? "open"
      : hall?.tall === 2
        ? "two"
        : "one";
  });
  protected readonly top = computed(() => this.state.hall()?.top ?? null);

  protected raise(height: Height) {
    this.state.tune((plan, at) => setHeight(plan, at, height));
  }

  protected cover(top: Top | null) {
    this.state.tune((plan, at) => setTop(plan, at, top));
  }
}
