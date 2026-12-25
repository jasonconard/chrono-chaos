import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { Router } from "@angular/router";
import {
  type Blueprint,
  LEVELS,
  type Rect,
  STOREY,
  type Side,
} from "../../craft/blueprint";
import { DRESSES } from "../../craft/dresses";
import type { Shown } from "../../craft/model";
import type { Module } from "../../craft/modules";
import { floorAt, pickAt, sideAt, touchAt } from "../../craft/pick";
import { firstPad } from "../../input/gamepad";
import { Orbit } from "../../render/orbit";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import {
  type Question,
  QuestionComponent,
} from "../../shared/question.component";
import { BOARDS, type Board } from "./board";
import { DressPanelComponent } from "./dress-panel.component";
import { type Order, PadRoam, orderOf } from "./editor-pad";
import { EditorState, type Tool } from "./editor-state";
import { FootprintsComponent } from "./footprints.component";
import { Gestures } from "./gestures";
import { HandlesComponent } from "./handles.component";
import { HeightPanelComponent } from "./height-panel.component";
import { levelName } from "./labels";
import { MapNameComponent } from "./map-name.component";
import { RoomActionsComponent } from "./room-actions.component";
import { RoomSizeComponent } from "./room-size.component";
import { RoomsBandComponent } from "./rooms-band.component";
import { WallsPanelComponent } from "./walls-panel.component";

const REFUSED: Question = {
  title: "Pas enregistré",
  text: "Cet appareil a refusé l’enregistrement : son stockage est plein ou bloqué. Vous pouvez continuer, rien n’est perdu tant que cette page reste ouverte.",
  yes: "Compris",
};
const CALM = "(prefers-reduced-motion: reduce)";
/** Le grand écran de l'ordinateur, comme dans les feuilles de style */
const WIDE = "(min-width: 1100px) and (min-height: 560px)";
/** Ce que les barres du téléphone cachent de la maquette (pixels) */
const BARS = { top: 62, right: 64, bottom: 118, left: 64 } as const;
/** Le panneau d'habillage a deux rangées */
const DRESSING = 154;
/** À l'ordinateur, seule la barre « Poser » passe devant */
const CLEAR = { top: 0, right: 0, bottom: 70, left: 0 } as const;
const TOOLS: readonly { readonly id: Tool; readonly name: string }[] = [
  { id: "walls", name: "Murs" },
  { id: "dress", name: "Habillage" },
  { id: "height", name: "Hauteur" },
];
const KEYS = [
  ...["Clic droit : tourner la vue", "Molette : zoom", "R : tourner la pièce"],
  ...["Ctrl + Z : défaire", "Suppr : supprimer"],
];
const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ...{ ArrowLeft: [1, 0], ArrowRight: [-1, 0] },
  ...{ ArrowUp: [0, 1], ArrowDown: [0, -1] },
};
/** Un appui sur une flèche (pixels), sur A ou E (rad), et ce que dure un mouvement de la vue (ms) */
const NUDGE = 48;
const SWING = Math.PI / 12;
const GLIDE = 280;
/** Plus petite que ça à l'écran, une salle fait s'approcher la vue (pixels) */
const HANDY = { room: 120, bay: 40, metre: 9 } as const;
const grown = ({ x, z, w, d }: Rect, by: number): Rect => ({
  ...{ x: x - by, z: z - by, w: w + 2 * by, d: d + 2 * by },
});
/** La vignette ne retient pas plus longtemps en partant (ms) */
const PATIENCE = 1500;

/** L'éditeur de cartes : la maquette, et tout ce qu'on peut y faire */
@Component({
  selector: "app-editor",
  imports: [
    BackdropComponent,
    DressPanelComponent,
    FootprintsComponent,
    HandlesComponent,
    HeightPanelComponent,
    IconComponent,
    MapNameComponent,
    PadMenuDirective,
    QuestionComponent,
    RoomActionsComponent,
    RoomSizeComponent,
    RoomsBandComponent,
    WallsPanelComponent,
  ],
  templateUrl: "./editor.component.html",
  styleUrl: "./editor.component.scss",
  providers: [EditorState],
  host: { "(document:keydown)": "press($event)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorComponent {
  /** #/editeur?id=… : la carte à modifier */
  readonly id = input<string>();

  protected readonly state = inject(EditorState);
  protected readonly phase = signal<"loading" | "ready" | "failed">("loading");
  protected readonly wide = signal(false);
  protected readonly folded = signal(false);
  protected readonly naming = signal(false);
  protected readonly asking = signal<Question | null>(null);
  /** On conduit à la manette ou au clavier : un viseur marque le milieu */
  protected readonly padding = signal(false);
  /** La manette choisit des boutons, au lieu de conduire la maquette */
  private readonly menu = signal(false);
  protected readonly roaming = computed(
    () =>
      this.phase() === "ready" &&
      !this.menu() &&
      !this.asking() &&
      !this.naming(),
  );
  protected readonly sight = signal(0);
  protected readonly orbit = new Orbit({ x: 0, z: 0, w: 40, d: 40 });

  protected readonly storeys = Array.from(
    { length: LEVELS.high - LEVELS.low + 1 },
    (_, k) => LEVELS.high - k,
  );
  protected readonly levelName = levelName;
  protected readonly tools = TOOLS;
  protected readonly keys = KEYS;
  protected readonly percent = computed(() =>
    Math.round(100 * this.state.room()),
  );
  protected readonly empty = computed(() => {
    const { ground, halls } = this.state.plan();
    return !ground && halls.length === 0;
  });
  protected readonly title = computed(() => {
    const hall = this.state.hall();
    return hall ? (DRESSES[hall.dress]?.name ?? "Salle") : "Escalier";
  });
  protected readonly size = computed(() => {
    const hall = this.state.hall();
    return hall
      ? `${hall.w} × ${hall.d} m${hall.tall === 2 ? ", deux étages" : ""}`
      : "Monte d’un étage";
  });
  protected readonly aimed = computed(() => {
    this.sight();
    const [x, y] = this.orbit.middle;
    return `${x}px ${y}px`;
  });
  /** Ce qu'il faut savoir de ce qu'on tient, juste en dessous */
  protected readonly bubble = computed(() => {
    const ghost = this.state.ghost();
    this.sight();
    if (!ghost) {
      return null;
    }
    const { rects, ok } = ghost;
    const west = Math.min(...rects.map(({ x }) => x));
    const east = Math.max(...rects.map(({ x, w }) => x + w));
    const south = Math.max(...rects.map(({ z, d }) => z + d));
    const [x, y] = this.orbit.project(
      ...([(west + east) / 2, rects[0]!.level * STOREY, south] as const),
    );
    const [width, height] = this.orbit.size;
    const [px, py] = [
      Math.min(width - 150, Math.max(150, x)),
      Math.min(height - 130, Math.max(70, y + 12)),
    ];
    return { ok, text: this.state.word(), place: `${px}px ${py}px` };
  });

  private readonly canvas =
    viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly boards = inject(BOARDS);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly board = signal<Board | null>(null);
  private opened = false;
  private left = false;
  private playing = false;
  /** Du doigt au milieu de la salle qu'il traîne ; nul : il n'en traîne pas */
  private grasp: { readonly x: number; readonly z: number } | null = null;

  protected readonly gestures = new Gestures({
    tap: (x, y) => this.touch(x, y),
    grab: (x, y) => this.grab(x, y),
    drag: (x, y) => this.drag(x, y),
    drop: () => this.drop(),
    hover: () => undefined,
    pan: (...way) => this.orbit.pan(...way),
    zoom: (...way) => this.orbit.zoom(...way),
    turn: (...way) => this.orbit.turn(...way),
  });

  constructor() {
    const media = window.matchMedia(WIDE);
    const widen = () => this.wide.set(media.matches);
    widen();
    media.addEventListener("change", widen);
    let frame = 0;
    inject(DestroyRef).onDestroy(() => {
      this.left = true;
      media.removeEventListener("change", widen);
      cancelAnimationFrame(frame);
      this.board()?.dispose();
    });
    afterNextRender(() => {
      const roam = new PadRoam();
      let last = performance.now();
      const poll = (now: number) => {
        frame = requestAnimationFrame(poll);
        this.steer(roam, Math.min(0.05, (now - last) / 1000));
        last = now;
      };
      frame = requestAnimationFrame(poll);
      void this.load();
    });

    effect(() => {
      const bottom = this.state.tool() === "dress" ? DRESSING : BARS.bottom;
      this.orbit.inset = this.wide() ? CLEAR : { ...BARS, bottom };
    });
    effect(() => this.bound());
    effect(() => {
      const [board, plan, shown] = [
        this.board(),
        this.state.seen(),
        this.state.shown(),
      ];
      if (board) {
        untracked(() => void this.draw(board, plan, shown));
      }
    });
    effect(() => this.board()?.ghost(this.state.ghost()));
    effect(() => {
      const [board, hall, tool, side] = [
        ...([this.board(), this.state.hall()] as const),
        ...([this.state.tool(), this.state.side()] as const),
      ];
      const volume = hall && {
        ...{ ...hall, level: hall.level ?? 0, tall: hall.tall ?? 1 },
      };
      board?.picked(
        this.state.held() ? null : volume,
        tool === "walls" ? side : undefined,
      );
    });
    // De loin, les poignées et les bulles se marcheraient dessus
    effect(() => {
      const picked = this.state.picked();
      const walls = this.state.tool() === "walls";
      this.state.side();
      if (picked && this.phase() === "ready") {
        untracked(() => this.approach(walls));
      }
    });
    // L'appareil refuse d'enregistrer : on le dit une fois
    let told = false;
    effect(() => {
      if (this.state.saved() === "refused" && !told) {
        told = true;
        this.asking.set(REFUSED);
      }
    });
    // À la manette : ce qu'on prend se conduit aussitôt, ce qui s'ouvre prend la main
    effect(() => {
      const held = this.state.held();
      this.state.tool();
      this.state.picked();
      if (held) {
        this.menu.set(false);
      } else if (untracked(this.menu)) {
        this.focusDock();
      }
    });
  }

  /** Demandé par la route avant de quitter la page */
  async mayLeave(): Promise<boolean> {
    if (this.opened) {
      const wait = new Promise<void>((done) => setTimeout(done, PATIENCE));
      await Promise.race([this.photograph(), wait]);
      await (this.playing
        ? this.state.leave(this.orbit.state)
        : this.state.flush());
    }
    return true;
  }

  protected async load() {
    this.phase.set("loading");
    try {
      if (!this.opened) {
        this.opened = await this.state.open(this.id() ?? "");
        if (this.left) {
          return;
        }
        if (!this.opened) {
          void this.router.navigate(["/cartes"]);
          return;
        }
      }
      // (avant que la maquette ne cadre toute la carte)
      this.bound();
      const board = await this.boards.open(
        this.canvas().nativeElement,
        this.orbit,
      );
      if (this.left) {
        board.dispose();
        return;
      }
      const view = this.state.view();
      if (view) {
        Object.assign(this.orbit.state, view);
        this.orbit.onMove();
      }
      board.onView = () => this.sight.update((count) => count + 1);
      this.board.set(board);
    } catch (error) {
      console.warn(error);
      this.phase.set("failed");
    }
  }

  /** La vue reste autour de la carte, qui grandit avec les salles */
  private bound() {
    const { ground } = this.state.plan();
    this.orbit.bounds = ground ?? this.state.lattice().bounds;
  }

  private async draw(board: Board, plan: Blueprint, shown: Shown) {
    try {
      const triangles = await board.show(plan, shown);
      if (triangles !== null && !this.left) {
        this.state.weighed(plan, triangles);
        this.phase.set("ready");
        this.sight.update((count) => count + 1);
      }
    } catch (error) {
      console.warn(error);
      if (this.phase() === "loading") {
        this.board()?.dispose();
        this.board.set(null);
        this.phase.set("failed");
      } else {
        this.state.say("La maquette n’a pas pu suivre ce changement");
      }
    }
  }

  /** La vignette : le rez-de-chaussée, sans les toits */
  private async photograph(): Promise<void> {
    const board = this.board();
    if (!board || this.phase() !== "ready") {
      return;
    }
    this.state.cancel();
    try {
      await board.show(this.state.plan(), { level: 0, roofs: false });
      this.state.photograph(await board.photo());
    } catch (error) {
      console.warn(error);
    }
  }

  protected play() {
    this.playing = true;
    const queryParams = { carte: this.id() };
    void this.router.navigate(["/jeu"], { queryParams });
  }

  protected quit() {
    void this.router.navigate(["/cartes"]);
  }

  // Le doigt et la souris

  protected down(event: PointerEvent) {
    this.canvas().nativeElement.setPointerCapture?.(event.pointerId);
    this.gliding = null;
    this.padding.set(false);
    this.menu.set(false);
    this.gestures.down(event);
  }

  protected wheel(event: WheelEvent) {
    event.preventDefault();
    this.gliding = null;
    this.gestures.wheel(event.deltaY);
  }

  /** Le sol de l'étage regardé, sous ce pixel */
  private floor(x: number, y: number) {
    return floorAt(this.orbit.ray(x, y), this.state.level());
  }

  /** Ce qu'on touche : une salle ou un escalier, et où */
  private under(x: number, y: number) {
    const [level, lattice] = [this.state.level(), this.state.lattice()];
    const ahead = this.state.roofs() ? 0 : this.orbit.ahead();
    const spot = touchAt(lattice, this.orbit.ray(x, y), level, ahead);
    const pick = spot && pickAt(this.state.plan(), spot, level);
    const now = this.state.picked();
    return {
      ...{ spot, pick },
      mine: !!pick && pick.kind === now?.kind && pick.at === now.at,
    };
  }

  private touch(x: number, y: number) {
    if (this.state.held()) {
      const floor = this.floor(x, y);
      if (floor) {
        this.state.aim(floor.x, floor.z);
      }
      return;
    }
    const { spot, pick, mine } = this.under(x, y);
    const hall = this.state.hall();
    const side = mine && hall && spot ? sideAt(hall, spot) : null;
    if (side) {
      this.state.use("walls", side);
    } else if (!mine) {
      this.state.choose(pick);
      if (this.state.tool() === "walls") {
        this.state.use("walls", this.facing());
      }
    }
  }

  /** Le côté le plus près de nous : celui dont le mur est coupé */
  private facing(): Side {
    const quarter = Math.round(this.orbit.state.yaw / (Math.PI / 2));
    return (["s", "e", "n", "w"] as const)[((quarter % 4) + 4) % 4]!;
  }

  private grab(x: number, y: number): boolean {
    const floor = this.floor(x, y);
    if (!floor || this.state.tool()) {
      return false;
    }
    let held = this.state.held();
    if (held) {
      const { at, stamp } = held;
      const near = 1;
      if (
        floor.x < at.x - near ||
        floor.x > at.x + stamp.w + near ||
        floor.z < at.z - near ||
        floor.z > at.z + stamp.d + near
      ) {
        return false;
      }
    } else {
      if (!this.under(x, y).mine) {
        return false;
      }
      this.state.move();
      held = this.state.held()!;
      this.dragged = true;
    }
    const { at, stamp } = held;
    this.grasp = {
      x: at.x + stamp.w / 2 - floor.x,
      z: at.z + stamp.d / 2 - floor.z,
    };
    return true;
  }

  private drag(x: number, y: number) {
    const floor = this.floor(x, y);
    if (floor && this.grasp) {
      this.state.aim(floor.x + this.grasp.x, floor.z + this.grasp.z);
    }
  }

  /** (une salle prise au doigt se pose en le levant ; un module attend « Poser ») */
  private dragged = false;
  private drop() {
    this.grasp = null;
    if (this.dragged) {
      this.dragged = false;
      if (!this.state.put()) {
        this.state.cancel();
      }
    }
  }

  protected take(module: Module) {
    const middle =
      this.state.held()?.middle ?? this.floor(...this.orbit.middle);
    if (middle) {
      this.state.start(module, middle);
      this.follow();
    }
  }

  /** La salle qu'on vient de prendre : tout entière sous les yeux, ni trop loin */
  private follow() {
    const held = this.state.held();
    if (!held) {
      return;
    }
    // (une cave fait descendre la vue)
    this.orbit.level = this.state.level();
    const { w, d } = held.stamp;
    const near = this.orbit.framed(grown({ ...held.at, w, d }, 3));
    const share = Math.min(1, this.orbit.metre / HANDY.metre);
    const far = Math.max(near.far, this.orbit.state.far * share);
    if (share < 1 || !this.orbit.shows({ ...held.at, w, d })) {
      this.glide({ ...near, far });
    }
  }

  /** Vient voir la salle choisie de plus près, si elle est trop petite pour les doigts */
  private approach(walls: boolean) {
    const hall = this.state.hall();
    if (!hall || this.state.held()) {
      return;
    }
    const { metre } = this.orbit;
    const bays = this.state.bays().map(({ long }) => long);
    const share = walls
      ? (Math.min(...bays) * metre) / HANDY.bay
      : (Math.min(hall.w, hall.d) * metre) / HANDY.room;
    if (share < 1) {
      // (juste assez, et sans que la salle déborde)
      const close = this.orbit.framed(grown(hall, walls ? 1 : 2));
      const far = Math.max(close.far, this.orbit.state.far * share);
      this.glide({ ...close, far });
    }
  }

  /** La vue tourne d'un quart de tour */
  protected swing() {
    const { yaw } = this.gliding ?? this.orbit.state;
    this.glide({ yaw: yaw + Math.PI / 2 });
  }

  /** Là où la vue va d'elle-même ; un geste l'arrête */
  private gliding: Orbit["state"] | null = null;
  private glide(way: Partial<Orbit["state"]>) {
    const { state } = this.orbit;
    const from = { ...state };
    const to = { ...(this.gliding ?? state), ...way };
    const since = performance.now();
    this.gliding = to;
    const calm = window.matchMedia(CALM).matches;
    const step = (now: number) => {
      if (this.gliding !== to || this.left) {
        return;
      }
      const share = calm ? 1 : Math.min(1, Math.max(0, now - since) / GLIDE);
      const eased = 1 - (1 - share) ** 3;
      for (const key of ["x", "z", "far", "yaw"] as const) {
        state[key] = from[key] + (to[key] - from[key]) * eased;
      }
      this.orbit.onMove();
      if (share < 1) {
        requestAnimationFrame(step);
      } else {
        this.gliding = null;
      }
    };
    step(since);
  }

  // Le clavier et la manette

  protected press(event: KeyboardEvent) {
    const { target } = event;
    if (event.key === "Escape" && this.phase() === "ready") {
      event.preventDefault();
      this.retreat();
      return;
    }
    if (!this.roaming() || target instanceof HTMLInputElement) {
      return;
    }
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      this.padding.set(true);
      this.walk(arrow[0] * NUDGE, arrow[1] * NUDGE);
      return;
    }
    const order = orderOf(event);
    // (Entrée sur un bouton l'enfonce, comme partout)
    const onButton =
      target instanceof HTMLElement && !!target.closest("button");
    if (order && !(order === "choose" && onButton)) {
      event.preventDefault();
      this.obey(order);
    }
  }

  private steer(roam: PadRoam, dt: number) {
    const pad = firstPad();
    if (!pad || !this.roaming()) {
      roam.reset();
      return;
    }
    const { orders, pan, turn, zoom } = roam.update(pad, dt);
    if (pan[0] || pan[1]) {
      this.padding.set(true);
      this.walk(...pan);
    }
    if (turn || Math.abs(zoom - 1) > 1e-6) {
      this.gliding = null;
      this.orbit.turn(turn);
      this.orbit.zoom(zoom);
    }
    orders.forEach((order) => {
      this.padding.set(true);
      this.obey(order);
    });
  }

  /** Déplace la vue ; ce qu'on tient avance avec le viseur */
  private walk(dx: number, dy: number) {
    this.gliding = null;
    const from = this.floor(...this.orbit.middle);
    this.orbit.pan(dx, dy);
    const to = this.floor(...this.orbit.middle);
    const held = this.state.held();
    if (held && from && to) {
      const { x, z } = held.middle;
      this.state.aim(x + to.x - from.x, z + to.z - from.z);
    }
  }

  private obey(order: Order) {
    const { state, orbit } = this;
    const view = orbit.state;
    const orders: Readonly<Record<Order, () => void>> = {
      choose: () =>
        state.held() ? state.put() : this.touch(...this.orbit.middle),
      back: () => this.retreat(),
      menu: () => {
        this.menu.set(true);
        this.focusDock();
      },
      turn: () => state.turn(),
      higher: () => state.climb(1),
      lower: () => state.climb(-1),
      undo: () => state.undo(),
      redo: () => state.redo(),
      copy: () => state.copy(),
      remove: () => state.remove(),
      left: () => this.glide({ yaw: (this.gliding ?? view).yaw - SWING }),
      right: () => this.glide({ yaw: (this.gliding ?? view).yaw + SWING }),
      closer: () => orbit.zoom(1.15),
      farther: () => orbit.zoom(1 / 1.15),
    };
    orders[order]();
  }

  /** Un pas en arrière : ce qui est ouvert se ferme, puis on quitte */
  protected retreat() {
    const { state } = this;
    if (this.asking()) {
      this.asking.set(null);
    } else if (this.naming()) {
      this.naming.set(false);
    } else if (this.menu()) {
      this.menu.set(false);
      (document.activeElement as HTMLElement | null)?.blur();
    } else if (state.held()) {
      state.cancel();
    } else if (state.tool()) {
      state.use(null);
    } else if (state.picked()) {
      state.choose(null);
    } else {
      this.quit();
    }
  }

  /** L1 et R1 : le réglage d'à côté */
  protected shoulder(by: 1 | -1) {
    if (this.state.hall() && !this.state.held()) {
      const at = TOOLS.findIndex(({ id }) => id === this.state.tool());
      const next = at < 0 ? 0 : (at + by + TOOLS.length) % TOOLS.length;
      this.state.use(TOOLS[next]!.id);
    }
  }

  /** La manette entre dans les boutons : ce qu'on vient d'ouvrir, sinon les salles */
  private focusDock() {
    afterNextRender(
      () => {
        const { tool, picked } = this.state;
        const spots = [
          ...(tool() ? [".tool"] : []),
          ...(picked() ? [".choice"] : []),
          ...["app-rooms-band", ".dock"],
        ];
        spots
          .map((spot) =>
            this.page.querySelector<HTMLElement>(
              `${spot} button:not(:disabled)`,
            ),
          )
          .find((button) => button)
          ?.focus({ focusVisible: true } as FocusOptions);
      },
      { injector: this.injector },
    );
  }
}
