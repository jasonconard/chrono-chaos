import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from "@angular/core";
import { type Choice, STOREY } from "../../craft/blueprint";
import { floorAt } from "../../craft/pick";
import type { Orbit } from "../../render/orbit";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";
import { type Marker, PointsState } from "./points-state";

/** Un doigt qui bouge de moins que ça touche ; au-delà, il traîne (pixels) */
const STILL = 8;

interface Pull {
  readonly pointer: number;
  readonly pick: Choice;
  /** Là où le doigt s'est posé, et l'écart jusqu'à la pointe du repère (pixels) */
  readonly from: readonly [number, number];
  readonly gap: readonly [number, number];
  moved: boolean;
}

/** Les points de jeu, plantés dans la maquette : on les touche, on les traîne */
@Component({
  selector: "app-markers",
  imports: [IconComponent],
  template: `
    @for (one of pins(); track one.key) {
      <button
        type="button"
        [style.--tone]="one.look.tone"
        [style.translate]="one.place"
        [style.z-index]="one.layer"
        [class.no]="!one.ok"
        [attr.data-key]="one.key"
        [attr.aria-label]="one.look.name"
        [attr.aria-pressed]="one.chosen"
        (pointerdown)="pull($event, one)"
        (pointermove)="drag($event)"
        (pointerup)="drop($event)"
        (pointercancel)="cancel($event)"
        (lostpointercapture)="cancel($event)"
        (keydown.enter)="choose(one.pick)"
        (keydown.space)="choose(one.pick)"
      >
        <i>
          @if (one.look.text) {
            <b>{{ one.look.text }}</b>
          } @else if (one.look.icon) {
            <app-icon [name]="one.look.icon" />
          }
        </i>
      </button>
    }
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      overflow: hidden;
      isolation: isolate;
      pointer-events: none;
    }
    // (la pointe du repère est au milieu, en bas)
    button {
      position: absolute;
      top: -50px;
      left: -24px;
      display: grid;
      place-items: end center;
      width: 48px;
      height: 50px;
      padding: 0;
      border: 0;
      background: none;
      pointer-events: auto;
      touch-action: none;
      cursor: grab;
      filter: drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000);
    }
    i {
      display: grid;
      place-items: center;
      width: 30px;
      height: 40px;
      padding-bottom: 10px;
      clip-path: polygon(0 0, 100% 0, 100% 68%, 50% 100%, 0 68%);
      color: var(--ink);
      background: var(--tone);
      font-size: 0.95rem;
      font-style: normal;
    }
    b {
      font-size: 1.1rem;
      line-height: 1;
    }
    button[aria-pressed="true"],
    button:focus-visible {
      outline: none;

      i {
        width: 36px;
        height: 48px;
        padding-bottom: 14px;
        box-shadow: inset 0 0 0 2.5px #fff;
      }
    }
    .no i {
      background: #ff5a5a;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarkersComponent {
  readonly orbit = input.required<Orbit>();
  /** Change quand la vue bouge */
  readonly sight = input.required<number>();
  private readonly state = inject(EditorState);
  private readonly points = inject(PointsState);
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private pulling: Pull | null = null;

  protected readonly pins = computed(() => {
    this.sight();
    const high = this.state.level() * STOREY;
    return this.points.markers().map((one) => {
      const [x, y] = this.orbit().project(one.x, high, one.z);
      const { kind, at } = one.pick;
      const chosen = this.chosen(one.pick);
      return {
        ...{ ...one, key: `${kind}${at}`, chosen },
        place: `${x.toFixed(1)}px ${y.toFixed(1)}px`,
        // Le plus proche passe devant, sans changer de rang dans la page
        layer: chosen ? 9999 : Math.max(0, Math.round(y)),
      };
    });
  });

  private chosen({ kind, at }: Choice): boolean {
    const picked = this.state.picked();
    return picked?.kind === kind && picked.at === at;
  }

  protected choose(pick: Choice) {
    this.points.brush.set(null);
    this.state.choose(pick);
  }

  protected pull(event: PointerEvent, { pick, x, z }: Marker) {
    if (this.pulling) {
      return;
    }
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    const [px, py] = this.at(event);
    const high = this.state.level() * STOREY;
    const [tx, ty] = this.orbit().project(x, high, z);
    this.pulling = {
      ...{ pointer: event.pointerId, pick, from: [px, py], moved: false },
      gap: [tx - px, ty - py],
    };
  }

  protected drag(event: PointerEvent) {
    const { pulling } = this;
    if (pulling?.pointer !== event.pointerId) {
      return;
    }
    const [x, y] = this.at(event);
    const { from, gap, pick } = pulling;
    pulling.moved ||= Math.hypot(x - from[0], y - from[1]) >= STILL;
    const ray = this.orbit().ray(x + gap[0], y + gap[1]);
    const floor = pulling.moved && floorAt(ray, this.state.level());
    if (floor) {
      this.points.move(pick, floor);
    }
  }

  protected drop(event: PointerEvent) {
    const { pulling } = this;
    if (pulling?.pointer !== event.pointerId) {
      return;
    }
    this.pulling = null;
    this.points.brush.set(null);
    if (pulling.moved) {
      this.points.drop();
    } else {
      this.choose(pulling.pick);
    }
  }

  protected cancel({ pointerId }: PointerEvent) {
    if (this.pulling?.pointer === pointerId) {
      this.pulling = null;
      this.points.cancel();
    }
  }

  private at({ clientX, clientY }: PointerEvent): readonly [number, number] {
    const { left, top } = this.page.getBoundingClientRect();
    return [clientX - left, clientY - top];
  }
}
