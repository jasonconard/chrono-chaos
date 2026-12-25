import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from "@angular/core";
import { type Rect, STOREY } from "../../craft/blueprint";
import { houseRect } from "../../craft/house-list";
import type { Orbit } from "../../render/orbit";
import { EditorState } from "./editor-state";

/** Sous terre, on ne voit rien d'autre : le contour du terrain et de ce qu'on a bâti dessus */
@Component({
  selector: "app-footprints",
  template: `
    @if (outlines(); as shown) {
      <svg>
        <polygon class="ground" [attr.points]="shown.ground" />
        @for (points of shown.rooms; track $index) {
          <polygon [attr.points]="points" />
        }
      </svg>
    }
  `,
  styles: `
    svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      fill: none;
      stroke: #35e0ff8c;
      stroke-width: 1.2;
      stroke-dasharray: 5 4;
      pointer-events: none;
    }
    .ground {
      stroke: #ffffff59;
      stroke-dasharray: none;
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FootprintsComponent {
  readonly orbit = input.required<Orbit>();
  /** Change quand la vue bouge */
  readonly sight = input.required<number>();
  private readonly state = inject(EditorState);

  protected readonly outlines = computed(() => {
    const level = this.state.level();
    if (level >= 0) {
      return null;
    }
    this.sight();
    const { ground, halls, houses = [] } = this.state.plan();
    const outline = ({ x, z, w, d }: Rect) =>
      [
        ...([
          [x, z],
          [x + w, z],
          [x + w, z + d],
          [x, z + d],
        ] as const),
      ]
        .map(([i, j]) => this.orbit().project(i, level * STOREY, j))
        .map((spot) => spot.map((at) => at.toFixed(1)).join())
        .join(" ");
    return {
      ground: ground ? outline(ground) : "",
      rooms: [
        ...halls.filter((hall) => !hall.level),
        ...houses.map(houseRect),
      ].map(outline),
    };
  });
}
