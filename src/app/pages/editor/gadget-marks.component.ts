import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";
import { DECK } from "../../craft/blueprint";
import { isHung, isSource } from "../../craft/gadget-kinds";
import { groundAt, touchAt } from "../../craft/pick";
import type { Orbit } from "../../render/orbit";
import { IconComponent } from "../../shared/icon.component";
import { EditorState } from "./editor-state";
import { GadgetsState, type Mark } from "./gadgets-state";

type Pixel = readonly [x: number, y: number];

/** Un doigt qui bouge de moins que ça touche ; au-delà, il traîne (pixels) */
const STILL = 8;
/** Le rond d'un médaillon (pixels) : de loin, il rétrécit pour ne pas cacher ses voisins */
const ROUND = { least: 24, most: 36, perMetre: 1.8 } as const;
/** La moitié de la place où on l'attrape (pixels) */
const HOLD = 24;
/** Un fil lâché à cette distance d'un médaillon s'y accroche (pixels) */
const SNAP = 40;
/** Un fil fait une bosse vers le haut : toujours, puis par pixel */
const BEND = { least: 14, more: 0.16 } as const;
/** La bulle reste entre les barres (pixels) */
const EDGES = { side: 130, top: 74, bottom: 150 } as const;

/** Le doigt sur un médaillon : il le déplace, ou tire un fil depuis le déclencheur choisi */
interface Pull {
  readonly pointer: number;
  readonly mark: Mark;
  readonly from: Pixel;
  /** L'écart jusqu'à son pied (pixels) */
  readonly gap: Pixel;
  readonly wires: boolean;
  at: Pixel;
  moved: boolean;
}

const written = ([x, y]: Pixel) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** Un fil d'un point de l'écran à l'autre */
function curve(from: Pixel, to: Pixel): string {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const top: Pixel = [
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2 - 2 * (BEND.least + BEND.more * long),
  ];
  return `M${written(from)}Q${written(top)} ${written(to)}`;
}

/** Les médaillons des mécanismes, leurs fils, leurs vols et leurs trajets */
@Component({
  selector: "app-gadget-marks",
  imports: [IconComponent],
  template: `
    <svg aria-hidden="true">
      <marker id="tip" viewBox="0 0 8 8" refX="4" refY="4" orient="auto">
        <path d="M1 1l5 3-5 3" />
      </marker>
      @for (one of zones(); track one.key) {
        <polygon [attr.points]="one.corners" />
      }
      @if (way(); as points) {
        <polyline marker-end="url(#tip)" [attr.points]="points" />
      }
      @for (one of tracks(); track one.key) {
        @for (deck of one.decks; track $index) {
          <polygon [class.no]="!one.ok" [attr.points]="deck" />
        }
        <polyline
          [class.no]="!one.ok"
          [class.link]="one.link"
          [attr.points]="one.line"
        />
      }
      @for (one of threads(); track one.key) {
        <path class="shade" [attr.d]="one.d" />
        <path
          class="thread"
          [class.far]="one.far"
          [class.bright]="one.bright"
          [attr.d]="one.d"
        />
      }
      @if (rubber(); as d) {
        <path class="shade" [attr.d]="d" />
        <path class="thread bright" [attr.d]="d" />
      }
    </svg>
    @for (one of pins(); track one.key) {
      <button
        type="button"
        [style.translate]="one.place"
        [style.z-index]="one.layer"
        [class]="one.look"
        [class.through]="works.brush() || works.held()"
        [attr.data-key]="one.key"
        [attr.aria-label]="one.label"
        [attr.aria-pressed]="one.chosen"
        (pointerdown)="pull($event, one)"
        (pointermove)="drag($event)"
        (pointerup)="drop($event)"
        (pointercancel)="cancel($event)"
        (lostpointercapture)="cancel($event)"
        (mouseenter)="works.hovered.set(one.key)"
        (mouseleave)="works.hovered.set(null)"
        (focus)="works.hovered.set(one.key)"
        (blur)="works.hovered.set(null)"
        (click)="press($event, one)"
      >
        <i [style.--size]="size() + 'px'"><app-icon [name]="one.icon" /></i>
      </button>
    }
    @if (hint(); as one) {
      <p role="status" [class.no]="one.no" [style.translate]="one.place">
        @if (!one.no) {
          <app-icon name="wire" />
        }
        {{ one.text }}
      </p>
    }
  `,
  styles: `
    :host {
      --tone: var(--accent);
      position: absolute;
      inset: 0;
      overflow: hidden;
      isolation: isolate;
      pointer-events: none;
    }
    svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    polyline,
    polygon {
      stroke: var(--accent);
      stroke-width: 2.5;
      filter: drop-shadow(0 0 1.5px #04101c);
    }
    polygon {
      fill: #35e0ff26;
      stroke-width: 1.5;
    }
    marker path {
      stroke: var(--accent);
      stroke-width: 1.5;
    }
    .link {
      stroke-dasharray: 2 7;
    }
    .shade {
      stroke: #04101cb3;
      stroke-width: 6;
    }
    .thread {
      stroke: #ffc93a;
      stroke-width: 2.5;
      opacity: 0.75;
    }
    .bright {
      stroke-width: 3.5;
      opacity: 1;
    }
    .far {
      stroke-dasharray: 3 8;
    }
    polyline.no,
    polygon.no {
      stroke: #ff5a5a;
      fill: none;
    }
    polygon.no {
      fill: #ff5a5a26;
    }
    // (son milieu est sur le mécanisme)
    button {
      position: absolute;
      top: -24px;
      left: -24px;
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      padding: 0;
      border: 0;
      background: none;
      pointer-events: auto;
      touch-action: none;
      cursor: grab;
    }
    i {
      display: grid;
      place-items: center;
      width: var(--size);
      height: var(--size);
      border: 2.5px solid #04101c;
      border-radius: 50%;
      background: var(--tone);
      box-shadow: 0 1px 5px #000a;
      color: var(--ink);
      font-size: calc(var(--size) * 0.46);
      font-style: normal;
    }
    .trigger {
      --tone: #ffc93a;
    }
    // Une arrivée : le même rond, à l'envers
    .end i {
      width: calc(var(--size) - 4px);
      height: calc(var(--size) - 4px);
      border-color: var(--tone);
      background: #04101ce6;
      color: var(--tone);
    }
    .no {
      --tone: #ff5a5a;
    }
    // Une pièce en main : le toucher la pose, même à côté d'une autre
    .through {
      pointer-events: none;
    }
    .away {
      opacity: 0.55;
    }
    .ready i {
      box-shadow:
        0 0 0 3px #ffc93a59,
        0 0 14px 4px #ffc93a8c;
    }
    .linked i {
      box-shadow:
        0 0 0 3px #ffc93a,
        0 0 14px 4px #ffc93a8c;
    }
    .aimed i,
    button[aria-pressed="true"] i,
    button:focus-visible i {
      width: calc(var(--size) + 6px);
      height: calc(var(--size) + 6px);
      box-shadow:
        0 0 0 3px #fff,
        0 0 14px 4px #0009;
      font-size: calc(var(--size) * 0.5);
    }
    button:focus-visible {
      outline: none;
    }
    p {
      --tone: #ffc93a;
      position: absolute;
      top: 0;
      left: 0;
      z-index: 10000;
      display: flex;
      gap: 8px;
      align-items: center;
      margin: 0;
      padding: 6px 12px;
      border: 1.5px solid var(--tone);
      background: #04101cf2;
      font-size: 0.88rem;
      font-weight: 700;
      line-height: 1.2;
      white-space: nowrap;
      transform: translateX(-50%);

      app-icon {
        color: var(--tone);
      }

      &.no {
        --tone: #ff8a7a;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GadgetMarksComponent {
  readonly orbit = input.required<Orbit>();
  /** Change quand la vue bouge */
  readonly sight = input.required<number>();
  private readonly state = inject(EditorState);
  protected readonly works = inject(GadgetsState);
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private pulling: Pull | null = null;
  /** Le bout du fil qu'on tire, et le médaillon qu'il touche */
  private readonly loose = signal<{
    readonly mark: Mark;
    readonly at: Pixel;
    readonly over: string | null;
  } | null>(null);

  constructor() {
    // On change d'étage sans lâcher : il reste sous le doigt
    effect(() => {
      this.state.level();
      this.sight();
      untracked(() => {
        if (this.pulling?.moved && !this.pulling.wires) {
          this.carry(this.pulling);
        }
      });
    });
  }

  private spot({ x, y, z }: { x: number; y: number; z: number }): Pixel {
    this.sight();
    return this.orbit().project(x, y, z);
  }

  protected readonly size = computed(() => {
    this.sight();
    const { least, most, perMetre } = ROUND;
    const size = 6 + perMetre * this.orbit().metre;
    return Math.round(Math.min(most, Math.max(least, size)));
  });

  protected readonly pins = computed(() => {
    const [source, aimed] = [this.works.source(), this.works.aimed()];
    const [chosen, tip] = [this.works.chosen(), this.works.tip()];
    const over = this.loose()?.over;
    return this.works.marks().map((one) => {
      const [x, y] = this.spot(one);
      const own = !!chosen && one.key === `${chosen.id}${tip}`;
      const bright = one.key === aimed?.key || one.key === over;
      const trigger = one.kind !== "lamp" && isSource(one.kind);
      // (l'arrivée d'un mécanisme se relie comme lui)
      const ready = !!source && one.linked !== null;
      return {
        ...{ ...one, chosen: own },
        label: ready
          ? `${one.name}, ${one.linked ? "relié" : "à relier"}`
          : one.name,
        look: [
          ...(trigger ? ["trigger"] : []),
          ...(one.tip === "end" ? ["end"] : []),
          ...(one.ok ? [] : ["no"]),
          ...(one.here ? [] : ["away"]),
          ...(ready ? [one.linked ? "linked" : "ready"] : []),
          ...(bright ? ["aimed"] : []),
        ].join(" "),
        place: `${x.toFixed(1)}px ${y.toFixed(1)}px`,
        // Le plus proche passe devant, sans changer de rang dans la page
        layer: own || bright ? 9999 : Math.max(0, Math.round(y)),
      };
    });
  });

  protected readonly threads = computed(() =>
    this.works.threads().map(({ from, to, ...one }) => ({
      ...one,
      d: curve(this.spot(from), this.spot(to)),
    })),
  );

  protected readonly tracks = computed(() =>
    this.works.tracks().map(({ points, deck, ...one }) => {
      const half = DECK.wide / 2;
      const corners = [
        [-half, -half] as const,
        [half, -half] as const,
        [half, half] as const,
        [-half, half] as const,
      ];
      const line = (all: readonly Pixel[]) => all.map(written).join(" ");
      return {
        ...one,
        link: !deck && points.length === 2,
        line: line(points.map((at) => this.spot(at))),
        decks: deck
          ? points.map(({ x, y, z }) =>
              line(
                corners.map(([dx, dz]) =>
                  this.spot({ x: x + dx, y, z: z + dz }),
                ),
              ),
            )
          : [],
      };
    }),
  );

  private line(points: readonly { x: number; y: number; z: number }[]) {
    return points.map((at) => written(this.spot(at))).join(" ");
  }

  protected readonly zones = computed(() =>
    this.works.zones().map(({ key, corners }) => ({
      ...{ key, corners: this.line(corners) },
    })),
  );
  protected readonly way = computed(() => {
    const way = this.works.way();
    return way && this.line(way);
  });

  protected readonly rubber = computed(() => {
    const loose = this.loose();
    return loose && curve(this.spot(loose.mark), loose.at);
  });

  /** Ce qu'il faut faire, ou ce qui gêne, sous le médaillon choisi */
  protected readonly hint = computed(() => {
    const chosen = this.works.chosen();
    const word = this.works.word();
    const pulls = this.works.source() && !this.works.linking();
    if (!chosen || (!word && (!pulls || this.loose() || this.works.moving()))) {
      return null;
    }
    const mark = this.works
      .marks()
      .find(({ key }) => key === this.heldKey(chosen.id));
    if (!mark) {
      return null;
    }
    const [x, y] = this.spot(mark);
    const [width, height] = this.orbit().size;
    const [px, py] = [
      Math.min(width - EDGES.side, Math.max(EDGES.side, x)),
      Math.min(height - EDGES.bottom, Math.max(EDGES.top, y + 30)),
    ];
    return {
      ...{ no: !!word, text: word || "Tirez un fil vers…" },
      place: `${px.toFixed(1)}px ${py.toFixed(1)}px`,
    };
  });

  private heldKey(id: number): string {
    return `${id}${this.works.moving()?.tip ?? this.works.tip()}`;
  }

  /** Au clavier ou à la manette ; un doigt et une souris passent par `drop` */
  protected press({ detail }: MouseEvent, mark: Mark) {
    if (detail === 0) {
      this.works.tap(mark);
    }
  }

  protected pull(event: PointerEvent, touched: Mark) {
    if (this.pulling) {
      return;
    }
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    const from = this.at(event);
    // (serrés les uns contre les autres, c'est le plus près du doigt qu'on veut)
    const mark = this.closest(from, HOLD, () => true) ?? touched;
    const { x, soil, z } = mark;
    const [fx, fy] = this.orbit().project(x, soil, z);
    const source = this.works.source();
    this.pulling = {
      ...{ pointer: event.pointerId, mark, from, at: from, moved: false },
      gap: [fx - from[0], fy - from[1]],
      wires: !!source && mark.key === `${source.id}start`,
    };
  }

  protected drag(event: PointerEvent) {
    const { pulling } = this;
    if (pulling?.pointer !== event.pointerId) {
      return;
    }
    const at = this.at(event);
    pulling.at = at;
    pulling.moved ||=
      Math.hypot(at[0] - pulling.from[0], at[1] - pulling.from[1]) >= STILL;
    if (!pulling.moved || pulling.mark.kind === "lamp") {
      return;
    }
    if (pulling.wires) {
      const over = this.over(at)?.key ?? null;
      this.loose.set({ mark: pulling.mark, at, over });
    } else {
      // (le déclencheur d'où part un fil reste choisi tant qu'on ne déplace rien)
      this.select(pulling.mark);
      this.carry(pulling);
    }
  }

  protected drop(event: PointerEvent) {
    const { pulling } = this;
    if (pulling?.pointer !== event.pointerId) {
      return;
    }
    this.pulling = null;
    this.loose.set(null);
    const { mark, moved, wires } = pulling;
    if (!moved || mark.kind === "lamp") {
      this.works.tap(mark);
    } else if (wires) {
      const target = this.over(this.at(event));
      if (target) {
        this.works.tap(target);
      }
    } else {
      this.works.drop();
    }
  }

  protected cancel({ pointerId }: PointerEvent) {
    if (this.pulling?.pointer === pointerId) {
      this.pulling = null;
      this.loose.set(null);
      this.works.cancel();
    }
  }

  /** Choisit celui qu'on déplace, sans toucher aux fils */
  private select({ at, tip }: Mark) {
    const picked = this.state.picked();
    if (picked?.kind !== "gadget" || picked.at !== at) {
      this.state.choose({ kind: "gadget", at });
    }
    this.works.brush.set(null);
    this.works.tip.set(tip);
  }

  /** Amène ce qu'on tient sous le doigt ; ce qui s'accroche vise le pied d'un mur */
  private carry({ mark, at, gap }: Pull) {
    const ray = this.orbit().ray(at[0] + gap[0], at[1] + gap[1]);
    const [lattice, level] = [this.state.lattice(), this.state.level()];
    const spot =
      mark.kind !== "lamp" && isHung(mark.kind)
        ? touchAt(lattice, ray, level, this.orbit().ahead())
        : groundAt(lattice, ray, level);
    if (spot) {
      this.works.move(mark, spot);
    }
  }

  /** Ce que le fil peut commander, sous ce pixel */
  private over(at: Pixel): Mark | null {
    return this.closest(at, SNAP, ({ linked }) => linked !== null);
  }

  /** Le médaillon le plus près de ce pixel, parmi ceux qui conviennent */
  private closest(
    at: Pixel,
    reach: number,
    suits: (mark: Mark) => boolean,
  ): Mark | null {
    const [first] = this.works
      .marks()
      .filter(suits)
      .map((one) => {
        const [x, y] = this.spot(one);
        return { one, far: Math.hypot(x - at[0], y - at[1]) };
      })
      .filter(({ far }) => far < reach)
      .sort((a, b) => a.far - b.far);
    return first?.one ?? null;
  }

  private at({ clientX, clientY }: PointerEvent): Pixel {
    const { left, top } = this.page.getBoundingClientRect();
    return [clientX - left, clientY - top];
  }
}
