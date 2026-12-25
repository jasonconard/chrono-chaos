import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from "@angular/core";
import { type Side, SIDES, STOREY } from "../../craft/blueprint";
import type { Bay } from "../../craft/bays";
import { floorAt } from "../../craft/pick";
import type { Orbit } from "../../render/orbit";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";
import { jointOf } from "./labels";

/** Vers le dehors de chaque côté */
const OUT: Readonly<Record<Side, readonly [x: number, z: number]>> = {
  ...{ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] },
};
/** Les bulles d'un mur flottent à cette hauteur (m) */
const BREAST = 0.9;
/** Une poignée se tient juste dehors ; la taille se lit si la salle est assez large (pixels) */
const ASIDE = 16;
const LEGIBLE = 130;

const css = ([x, y]: readonly [number, number]) =>
  `${x.toFixed(1)}px ${y.toFixed(1)}px`;

interface Pull {
  readonly pointer: number;
  readonly side: Side;
  readonly from: { readonly x: number; readonly z: number };
  by: number;
}

/**
 * Ce qui flotte sur la salle choisie : quatre poignées pour l'agrandir, ou une bulle par
 * morceau du mur qu'on change.
 */
@Component({
  selector: "app-handles",
  imports: [IconComponent],
  template: `
    @if (walls()) {
      @for (one of bays(); track one.bay.at) {
        <button
          class="spot"
          type="button"
          [style.translate]="one.place"
          [attr.aria-label]="one.name"
          [attr.aria-pressed]="chosen(one.bay)"
          (click)="choose(one.bay)"
        >
          <i><app-icon [name]="one.icon" /></i>
        </button>
      }
    } @else {
      @for (one of grips(); track one.side) {
        <!-- (au clavier et à la manette : les boutons de taille) -->
        <div
          class="spot grip"
          aria-hidden="true"
          [attr.data-side]="one.side"
          [style.translate]="one.place"
          (pointerdown)="pull($event, one.side)"
          (pointermove)="drag($event)"
          (pointerup)="drop($event)"
          (pointercancel)="cancel($event)"
        >
          <i></i>
        </div>
      }
      @if (label(); as one) {
        <span class="size" [style.translate]="one.place">{{ one.text }}</span>
      }
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
    }
    .spot {
      position: absolute;
      top: -26px;
      left: -26px;
      display: grid;
      place-items: center;
      width: 52px;
      height: 52px;
      padding: 0;
      border: 0;
      background: none;
      pointer-events: auto;
      touch-action: none;
      cursor: pointer;
    }
    .spot i {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border: 2px solid var(--ink);
      border-radius: 50%;
      color: var(--ink);
      background: var(--accent);
      box-shadow: 0 0 10px #35e0ff88;
    }
    .spot[aria-pressed="true"] i {
      background: #ffd42a;
    }
    .spot:focus-visible {
      outline: none;

      i {
        border-color: #fff;
        box-shadow: 0 0 0 2px #fff;
      }
    }
    .grip {
      cursor: grab;

      i::before {
        content: "";
        width: 14px;
        height: 7px;
        border: solid var(--ink);
        border-width: 2.5px 0;
      }
    }
    [data-side="w"] i,
    [data-side="e"] i {
      rotate: 90deg;
    }
    .size {
      position: absolute;
      top: 0;
      left: 0;
      padding: 5px 12px;
      border: 1.5px solid var(--accent);
      background: #04101cf2;
      font-size: 0.85rem;
      font-weight: 700;
      white-space: nowrap;
      transform: translate(-50%, -50%);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HandlesComponent {
  readonly orbit = input.required<Orbit>();
  /** Change quand la vue bouge */
  readonly sight = input.required<number>();
  private readonly state = inject(EditorState);
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private pulling: Pull | null = null;

  private readonly hall = computed(() =>
    this.state.held() || this.state.roofs() ? null : this.state.hall(),
  );
  protected readonly walls = computed(
    () => !!this.hall() && this.state.tool() === "walls",
  );
  protected readonly grips = computed(() => {
    const hall = this.state.tool() ? null : this.hall();
    return hall
      ? SIDES.map((side) => {
          const [x, z] = OUT[side];
          const middle = [hall.x + hall.w / 2, hall.z + hall.d / 2] as const;
          const [ax, ay] = this.spot(...middle);
          const [bx, by] = this.spot(
            ...([middle[0] + (hall.w * x) / 2] as const),
            middle[1] + (hall.d * z) / 2,
          );
          const long = Math.hypot(bx - ax, by - ay) || 1;
          const out = 1 + ASIDE / long;
          const place = [ax + (bx - ax) * out, ay + (by - ay) * out] as const;
          return { side, place: css(place) };
        })
      : [];
  });
  protected readonly label = computed(() => {
    const hall = this.state.tool() ? null : this.hall();
    this.sight();
    return hall && hall.w * this.orbit().metre > LEGIBLE
      ? {
          text: `${hall.w} × ${hall.d} m`,
          place: this.at(hall.x + hall.w / 2, hall.z + hall.d / 2),
        }
      : null;
  });
  protected readonly bays = computed(() => {
    const hall = this.hall();
    if (!hall) {
      return [];
    }
    const { x, z, w, d } = hall;
    const side = this.state.side();
    return this.state.bays().map((bay, k) => {
      const middle = bay.at + bay.long / 2;
      const { icon, name } = jointOf(bay.kind);
      return {
        ...{ bay, icon, name: `${name}, morceau ${k + 1}` },
        place:
          side === "n" || side === "s"
            ? this.at(x + middle, side === "n" ? z : z + d, BREAST)
            : this.at(side === "w" ? x : x + w, z + middle, BREAST),
      };
    });
  });

  protected chosen({ at, long }: Bay): boolean {
    const span = this.state.span();
    const middle = span ? span.at + span.long / 2 : -1;
    return middle >= at && middle <= at + long;
  }

  /** Une seconde fois : de nouveau tout le côté */
  protected choose(bay: Bay) {
    const { at, long } = bay;
    this.state.span.set(this.chosen(bay) ? null : { at, long });
  }

  protected pull(event: PointerEvent, side: Side) {
    const from = this.floor(event);
    if (this.pulling || !from) {
      return;
    }
    (event.target as Element).setPointerCapture?.(event.pointerId);
    this.pulling = { pointer: event.pointerId, side, from, by: 0 };
  }

  protected drag(event: PointerEvent) {
    const { pulling } = this;
    const now = this.floor(event);
    if (!now || pulling?.pointer !== event.pointerId) {
      return;
    }
    const [x, z] = OUT[pulling.side];
    const { from } = pulling;
    const by = Math.round((now.x - from.x) * x + (now.z - from.z) * z);
    if (by !== pulling.by) {
      pulling.by = by;
      this.state.stretch(pulling.side, by);
    }
  }

  protected drop({ pointerId }: PointerEvent) {
    if (this.pulling?.pointer === pointerId) {
      this.pulling = null;
      this.state.settle();
    }
  }

  protected cancel({ pointerId }: PointerEvent) {
    if (this.pulling?.pointer === pointerId) {
      this.pulling = null;
      this.state.release();
    }
  }

  /** Un point de la carte, en pixels ; `up` : au-dessus du sol de l'étage (m) */
  private spot(x: number, z: number, up = 0): readonly [number, number] {
    this.sight();
    return this.orbit().project(x, this.state.level() * STOREY + up, z);
  }

  private at(x: number, z: number, up = 0): string {
    return css(this.spot(x, z, up));
  }

  private floor({ clientX, clientY }: PointerEvent) {
    const { left, top } = this.page.getBoundingClientRect();
    const ray = this.orbit().ray(clientX - left, clientY - top);
    return floorAt(ray, this.state.level());
  }
}
