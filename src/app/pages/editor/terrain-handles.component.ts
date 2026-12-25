import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from "@angular/core";
import { type Mound, SIDES, type Side } from "../../craft/blueprint";
import { planeAt } from "../../craft/pick";
import { reliefOf } from "../../craft/relief";
import type { Orbit } from "../../render/orbit";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";
import { TerrainState, highsOf } from "./terrain-state";

/** Vers le dehors de chaque côté */
const OUT: Readonly<Record<Side, readonly [x: number, z: number]>> = {
  ...{ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] },
};
/** Une poignée se tient juste dehors ; celle de la hauteur, au-dessus du milieu (pixels) */
const ASIDE = 16;
const ABOVE = 30;
/** Deux poignées ne se touchent pas (pixels) */
const APART = 46;

interface Pull {
  readonly pointer: number;
  /** Le côté qu'on tire ; nul : la hauteur */
  readonly side: Side | null;
  /** Le plan où glisse le doigt (m), et d'où il part */
  readonly y: number;
  readonly from: { readonly x: number; readonly z: number };
  /** Au départ : le doigt et la hauteur, et ce que mesure un mètre debout (pixels) */
  readonly top: number;
  readonly high: number;
  readonly metre: number;
}

/** Les poignées du relief choisi : ses côtés, et sa hauteur */
@Component({
  selector: "app-terrain-handles",
  imports: [IconComponent],
  template: `
    @for (one of grips(); track one.key) {
      <!-- (au clavier et à la manette : les boutons du panneau) -->
      <div
        class="spot"
        aria-hidden="true"
        [class.tall]="!one.side"
        [attr.data-side]="one.side"
        [style.translate]="one.x + 'px ' + one.y + 'px'"
        (pointerdown)="pull($event, one.side)"
        (pointermove)="drag($event)"
        (pointerup)="drop($event)"
        (pointercancel)="cancel($event)"
      >
        <i>
          @if (!one.side) {
            <app-icon name="tall" />
          }
        </i>
      </div>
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
      pointer-events: auto;
      touch-action: none;
      cursor: grab;
    }
    i {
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
    .tall i {
      background: #ffd42a;
      box-shadow: 0 0 10px #ffd42a88;
    }
    [data-side] i::before {
      content: "";
      width: 14px;
      height: 7px;
      border: solid var(--ink);
      border-width: 2.5px 0;
    }
    [data-side="w"] i,
    [data-side="e"] i {
      rotate: 90deg;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TerrainHandlesComponent {
  readonly orbit = input.required<Orbit>();
  /** Change quand la vue bouge */
  readonly sight = input.required<number>();
  private readonly state = inject(EditorState);
  private readonly land = inject(TerrainState);
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private pulling: Pull | null = null;

  protected readonly grips = computed(() => {
    const [piece, area] = [this.land.piece(), this.land.area()];
    this.sight();
    if (!piece || !area || this.state.roofs()) {
      return [];
    }
    const { x, z, w, d } = area;
    const [cx, cz] = [x + w / 2, z + d / 2];
    const relief = reliefOf(this.land.seen() ?? this.state.plan());
    const middle = this.orbit().project(cx, relief.heightAt(cx, cz), cz);
    const sides = SIDES.flatMap((side) => {
      const [ox, oz] = OUT[side];
      // (une clôture ne s'étire que par ses bouts)
      if ((ox !== 0 && w === 0) || (oz !== 0 && d === 0)) {
        return [];
      }
      const [i, j] = [cx + (w / 2) * ox, cz + (d / 2) * oz];
      // (à la hauteur du sol juste en dedans)
      const y = relief.heightAt(i - ox * 0.1, j - oz * 0.1);
      const [ax, ay] = this.orbit().project(i, y, j);
      const long = Math.hypot(ax - middle[0], ay - middle[1]) || 1;
      const out = 1 + ASIDE / long;
      return {
        ...{ key: side as string, side: side as Side | null },
        x: middle[0] + (ax - middle[0]) * out,
        y: middle[1] + (ay - middle[1]) * out,
      };
    });
    if (piece.kind !== "mound") {
      return sides;
    }
    // Au milieu, ou plus haut quand elle cacherait la poignée d'un côté
    const high = {
      key: "high",
      side: null,
      x: middle[0],
      y: middle[1] - ABOVE,
    };
    const hidden = sides
      .filter(({ x, y }) => Math.hypot(x - high.x, y - high.y) < APART)
      .map(({ y }) => y - APART);
    return [...sides, { ...high, y: Math.min(high.y, ...hidden) }];
  });

  protected pull(event: PointerEvent, side: Side | null) {
    const [piece, area] = [this.land.piece(), this.land.area()];
    if (this.pulling || !piece || !area) {
      return;
    }
    const [cx, cz] = [area.x + area.w / 2, area.z + area.d / 2];
    const y = reliefOf(this.state.plan()).heightAt(cx, cz);
    const from = this.at(event, y);
    if (!from) {
      return;
    }
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    const [low, high] = [0, 1].map(
      (up) => this.orbit().project(cx, y + up, cz)[1],
    );
    this.pulling = {
      ...{ pointer: event.pointerId, side, y, from, top: event.clientY },
      high: piece.kind === "mound" ? piece.one.high : 0,
      metre: Math.max(1, low! - high!),
    };
  }

  protected drag(event: PointerEvent) {
    const { pulling } = this;
    if (pulling?.pointer !== event.pointerId) {
      return;
    }
    const { side, from, y, top, high, metre } = pulling;
    if (!side) {
      const want = high + (top - event.clientY) / metre;
      const near = highsOf(high).reduce((a, b) =>
        Math.abs(b - want) < Math.abs(a - want) ? b : a,
      );
      this.land.hoist(near as Mound["high"]);
      return;
    }
    const now = this.at(event, y);
    if (now) {
      const [x, z] = OUT[side];
      const by = Math.round((now.x - from.x) * x + (now.z - from.z) * z);
      this.land.pull(side, by);
    }
  }

  protected drop({ pointerId }: PointerEvent) {
    if (this.pulling?.pointer === pointerId) {
      this.pulling = null;
      if (this.land.busy()) {
        this.land.put();
      }
    }
  }

  protected cancel({ pointerId }: PointerEvent) {
    if (this.pulling?.pointer === pointerId) {
      this.pulling = null;
      this.land.cancel();
    }
  }

  private at({ clientX, clientY }: PointerEvent, y: number) {
    const { left, top } = this.page.getBoundingClientRect();
    return planeAt(this.orbit().ray(clientX - left, clientY - top), y);
  }
}
