import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
} from "@angular/core";
import { SIDES } from "../../craft/blueprint";
import { houseRect } from "../../craft/house-list";
import { IconComponent } from "../../shared/icon.component";
import { EdgesState } from "./edges-state";
import { EditorState } from "./editor-state";
import { RIM_KINDS, SIDE_NAMES } from "./labels";

/** Ce qui ferme chaque côté du terrain : on touche un côté du plan, puis on choisit */
@Component({
  selector: "app-edges-panel",
  imports: [IconComponent],
  template: `
    @if (edges.off(); as reason) {
      <p>{{ reason }}</p>
    } @else {
      <div class="plan" role="group" aria-label="Le côté à régler">
        <svg [attr.viewBox]="map().box" aria-hidden="true">
          @for (one of map().rects; track $index) {
            <rect
              [class.ground]="$first"
              [attr.x]="one.x"
              [attr.y]="one.z"
              [attr.width]="one.w"
              [attr.height]="one.d"
            />
          }
        </svg>
        @for (one of sides(); track one.side) {
          <button
            class="cut"
            type="button"
            [style.grid-area]="one.side"
            [attr.aria-label]="one.label"
            [attr.aria-pressed]="edges.side() === one.side"
            (click)="edges.side.set(one.side)"
          >
            <app-icon [name]="one.icon" />
          </button>
        }
      </div>
      <div class="rims" role="group" [attr.aria-label]="name()">
        <b>{{ name() }}</b>
        @for (one of kinds; track one.kind) {
          <button
            class="cut"
            type="button"
            [attr.aria-pressed]="edges.rim() === one.kind"
            (click)="edges.set(one.kind)"
          >
            <app-icon [name]="one.icon" />{{ one.name }}
          </button>
        }
        <button
          class="cut all"
          type="button"
          title="Mettre ce bord sur les quatre côtés"
          [attr.aria-disabled]="edges.even() ? true : null"
          (click)="edges.spread()"
        >
          Partout
        </button>
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 14px;
    }
    .plan {
      display: grid;
      flex: none;
      grid-template: "n n n" 48px "w ground e" 104px "s s s" 48px / 48px 104px 48px;
      gap: 4px;
    }
    svg {
      grid-area: ground;
      width: 100%;
      height: 100%;
      fill: #35e0ff40;
      stroke: var(--accent);
      stroke-width: 1px;

      rect {
        vector-effect: non-scaling-stroke;
      }

      .ground {
        fill: #ffffff14;
        stroke: #ffffff59;
      }
    }
    button {
      --corner: 9px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      min-width: 0;
      min-height: 48px;
      padding: 0 2px;
      font-size: 0.82rem;
      font-weight: 700;
      line-height: 1.1;
    }
    app-icon {
      font-size: 1.15rem;
      color: var(--accent);
    }
    [aria-pressed="true"] app-icon {
      color: inherit;
    }
    .rims {
      display: grid;
      flex: 1;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      align-content: space-between;

      button:not(.all) {
        min-height: 58px;
      }
    }
    b,
    .all {
      grid-column: 1 / -1;
    }
    .all[aria-disabled] {
      opacity: 0.45;
    }
    p {
      min-height: 48px;
      align-content: center;
      font-weight: 600;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        flex-direction: column;
      }
      .plan {
        align-self: center;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EdgesPanelComponent {
  protected readonly edges = inject(EdgesState);
  private readonly state = inject(EditorState);
  protected readonly kinds = RIM_KINDS;
  protected readonly name = computed(() => SIDE_NAMES[this.edges.side()]);

  protected readonly sides = computed(() =>
    SIDES.map((side) => {
      const { name, icon } = RIM_KINDS.find(
        ({ kind }) => kind === this.edges.rimOf(side),
      )!;
      return {
        ...{ side, icon },
        label: `${SIDE_NAMES[side]} : ${name.toLowerCase()}`,
      };
    }),
  );
  /** Le terrain vu du dessus, le nord en haut, et ce qui est bâti au rez-de-chaussée */
  protected readonly map = computed(() => {
    const { ground, halls, houses = [] } = this.state.plan();
    const { x, z, w, d } = ground!;
    return {
      box: `${x} ${z} ${w} ${d}`,
      rects: [
        ground!,
        ...halls.filter(({ level = 0 }) => level === 0),
        ...houses.map(houseRect),
      ],
    };
  });

  constructor() {
    this.edges.open.set(true);
    inject(DestroyRef).onDestroy(() => this.edges.open.set(false));
  }
}
