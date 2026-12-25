import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import type { Side } from "../../craft/blueprint";
import { SMALLEST, resize } from "../../craft/tune";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";

/** Agrandir d'un côté ; s'il est pris, de l'autre */
const WAYS: Readonly<Record<"w" | "d", readonly [Side, Side]>> = {
  ...{ w: ["e", "w"], d: ["s", "n"] },
};

/** La taille de la salle choisie, mètre par mètre : sans traîner de poignée */
@Component({
  selector: "app-room-size",
  imports: [IconComponent],
  template: `
    @for (one of sizes(); track one.size) {
      <div role="group" [attr.aria-label]="one.name">
        <span>{{ one.name }}</span>
        <button
          class="button"
          type="button"
          [attr.aria-label]="one.name + ' : un mètre de moins'"
          [disabled]="one.long <= least"
          (click)="grow(one.size, -1)"
        >
          <app-icon name="minus" />
        </button>
        <output>{{ one.long }} m</output>
        <button
          class="button"
          type="button"
          [attr.aria-label]="one.name + ' : un mètre de plus'"
          (click)="grow(one.size, 1)"
        >
          <app-icon name="plus" />
        </button>
      </div>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 4px;
    }
    div {
      display: grid;
      grid-template-columns: 5.4rem 48px 3.4rem 48px;
      align-items: center;
      font-weight: 600;
    }
    output {
      text-align: center;
    }
    button {
      width: 48px;
      padding: 0;
      --corner: 9px;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      div {
        grid-template-columns: 1fr 48px 4rem 48px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomSizeComponent {
  private readonly state = inject(EditorState);
  protected readonly least = SMALLEST;
  protected readonly sizes = computed(() => {
    const hall = this.state.hall();
    return hall
      ? ([
          { size: "w", name: "Longueur", long: hall.w },
          { size: "d", name: "Largeur", long: hall.d },
        ] as const)
      : [];
  });

  protected grow(size: "w" | "d", by: 1 | -1) {
    this.state.tune((plan, at) => {
      const [first, second] = WAYS[size];
      const done = resize(plan, at, first, by);
      return "refused" in done ? resize(plan, at, second, by) : done;
    });
  }
}
