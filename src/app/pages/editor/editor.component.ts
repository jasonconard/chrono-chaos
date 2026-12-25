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
  type Choice,
  LEVELS,
  type Rect,
  STOREY,
  type Side,
} from "../../craft/blueprint";
import type { Report } from "../../craft/check";
import { DRESSES } from "../../craft/dresses";
import type { Lot } from "../../craft/lots";
import type { Shown } from "../../craft/model";
import type { Module } from "../../craft/modules";
import type { ObjectSpec } from "../../craft/objects";
import { floorAt, pickAt, sideAt, touchAt } from "../../craft/pick";
import { thingAt } from "../../craft/things";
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
import { CheckPanelComponent } from "./check-panel.component";
import { CheckState, pickOf } from "./check-state";
import { DecorState } from "./decor-state";
import { DressPanelComponent } from "./dress-panel.component";
import { type Order, PadRoam, orderOf } from "./editor-pad";
import { EditorState, type Tool } from "./editor-state";
import { FootprintsComponent } from "./footprints.component";
import { Gestures } from "./gestures";
import { HandlesComponent } from "./handles.component";
import { HeightPanelComponent } from "./height-panel.component";
import { levelName } from "./labels";
import { MapNameComponent } from "./map-name.component";
import { MarkersComponent } from "./markers.component";
import { MoodPanelComponent } from "./mood-panel.component";
import { PointsState } from "./points-state";
import { RoomActionsComponent } from "./room-actions.component";
import { RoomSizeComponent } from "./room-size.component";
import { ShopComponent, TABS } from "./shop.component";
import { ThingBarComponent } from "./thing-bar.component";
import type { Arrival } from "../../game/visit";
import { VisitComponent } from "./visit.component";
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
/** Deux rangées : le panneau d'habillage, et les objets sous leurs familles */
const DRESSING = 154;
const GOODS = 190;
/** Un panneau à droite : la carte se range à sa gauche */
const SHEETS = {
  check: { right: 350, bottom: 16 },
  mood: { right: 448, bottom: 16 },
} as const;
/** À l'ordinateur, seule la barre « Poser » passe devant */
const CLEAR = { top: 0, right: 0, bottom: 70, left: 0 } as const;
const TOOLS: readonly { readonly id: Tool; readonly name: string }[] = [
  { id: "walls", name: "Murs" },
  { id: "dress", name: "Habillage" },
  { id: "height", name: "Hauteur" },
];
const KEYS = [
  ...["Clic droit : tourner la vue", "Molette : zoom", "R : tourner la pièce"],
  ...["Ctrl + Z : défaire", "Suppr : supprimer", "V : visiter"],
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
const HANDY = { room: 120, bay: 40, metre: 9, thing: 24 } as const;
const grown = ({ x, z, w, d }: Rect, by: number): Rect => ({
  ...{ x: x - by, z: z - by, w: w + 2 * by, d: d + 2 * by },
});
/** D'ici, on voit bien une salle (m) */
const CLOSE = 26;
/** La vignette ne retient pas plus longtemps en partant (ms) */
const PATIENCE = 1500;

/** L'éditeur de cartes : la maquette, et tout ce qu'on peut y faire */
@Component({
  selector: "app-editor",
  imports: [
    BackdropComponent,
    CheckPanelComponent,
    DressPanelComponent,
    FootprintsComponent,
    HandlesComponent,
    HeightPanelComponent,
    IconComponent,
    MapNameComponent,
    MarkersComponent,
    MoodPanelComponent,
    PadMenuDirective,
    QuestionComponent,
    RoomActionsComponent,
    RoomSizeComponent,
    ShopComponent,
    ThingBarComponent,
    VisitComponent,
    WallsPanelComponent,
  ],
  templateUrl: "./editor.component.html",
  styleUrl: "./editor.component.scss",
  providers: [EditorState, DecorState, PointsState, CheckState],
  host: { "(document:keydown)": "press($event)" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorComponent {
  /** #/editeur?id=… : la carte à modifier */
  readonly id = input<string>();

  protected readonly state = inject(EditorState);
  protected readonly decor = inject(DecorState);
  protected readonly points = inject(PointsState);
  protected readonly check = inject(CheckState);
  protected readonly phase = signal<"loading" | "ready" | "failed">("loading");
  protected readonly wide = signal(false);
  /** Le panneau ouvert à droite : ce qui manque, ou les réglages de la carte */
  protected readonly sheet = signal<"check" | "mood" | null>(null);
  /** On marche dans la carte : la maquette attend derrière, telle quelle */
  protected readonly visiting = signal<Arrival | null>(null);
  protected readonly naming = signal(false);
  protected readonly asking = signal<Question | null>(null);
  /** On conduit à la manette ou au clavier : un viseur marque le milieu */
  protected readonly padding = signal(false);
  /** La manette choisit des boutons, au lieu de conduire la maquette */
  private readonly menu = signal(false);
  protected readonly roaming = computed(
    () =>
      this.phase() === "ready" &&
      !this.visiting() &&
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
  /** Une salle, un escalier, un objet ou un lot : on tient quelque chose */
  protected readonly holding = computed(
    () => !!this.state.held() || !!this.decor.carried(),
  );
  /** Ce qu'il faut savoir de ce qu'on tient, juste en dessous */
  protected readonly bubble = computed(() => {
    const ghost = this.state.ghost();
    const carried = this.decor.carried() && this.decor.marks();
    this.sight();
    if (!ghost && !carried) {
      return null;
    }
    const spots = ghost
      ? ghost.rects.flatMap(({ x, z, w, d }) => [
          ...[
            [x, z],
            [x + w, z + d],
          ],
        ])
      : carried!.outlines.flatMap(({ floor }) => floor);
    const xs = spots.map(([x]) => x!);
    const south = Math.max(...spots.map(([, z]) => z!));
    const level = ghost?.rects[0]!.level ?? this.state.level();
    const [x, y] = this.orbit.project(
      ...([
        (Math.min(...xs) + Math.max(...xs)) / 2,
        level * STOREY,
        south,
      ] as const),
    );
    const ok = ghost ? ghost.ok : !!carried!.ok;
    const [width, height] = this.orbit.size;
    const [px, py] = [
      Math.min(width - 150, Math.max(150, x)),
      Math.min(height - 130, Math.max(70, y + 12)),
    ];
    const text = ghost ? this.state.word() : this.decor.word();
    return { ok, text, place: `${px}px ${py}px` };
  });

  /** La carte de la maquette : l'objet qu'on déplace se dessine à part */
  private readonly seen = computed(() =>
    this.visiting()
      ? this.state.plan()
      : (this.decor.carried()?.base.plan ?? this.state.seen()),
  );
  /** (pendant la visite, l'étage suit le marcheur : la maquette garde le sien) */
  private readonly shown = computed(
    () => (this.visiting() ? untracked(this.state.shown) : this.state.shown()),
    { equal: (a, b) => a.level === b.level && a.roofs === b.roofs },
  );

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
      this.check.stop();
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
      const goods = this.state.tab() === "decor" && this.shopping();
      const bottom =
        this.state.tool() === "dress" ? DRESSING : goods ? GOODS : BARS.bottom;
      const beside = this.sheet() ? SHEETS[this.sheet()!] : {};
      this.orbit.inset = this.wide() ? CLEAR : { ...BARS, bottom, ...beside };
    });
    effect(() => this.bound());
    effect(() => {
      const [board, plan, shown] = [this.board(), this.seen(), this.shown()];
      if (board) {
        untracked(() => void this.draw(board, plan, shown));
      }
    });
    effect(() => this.board()?.ghost(this.state.ghost()));
    effect(() => {
      const board = this.board();
      if (!this.visiting()) {
        board?.carry(this.decor.drawn(), this.decor.marks());
      }
    });
    effect(() => {
      const plan = this.state.plan();
      if (this.board() && !this.visiting()) {
        untracked(() => this.check.look(plan));
      }
    });
    // Ce qu'on ne voit plus ne reste pas en main
    effect(() => {
      if (!this.decor.thing() && !this.decor.carried()) {
        this.decor.raising.set(false);
        this.decor.swapping.set(false);
      }
    });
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
    let seen: number | null = null;
    effect(() => {
      const picked = this.state.picked();
      const walls = this.state.tool() === "walls";
      this.state.side();
      if (picked && this.phase() === "ready" && !untracked(this.visiting)) {
        untracked(() => {
          const thing = this.decor.thing();
          if (!thing) {
            this.approach(walls);
          } else if (picked.at !== seen) {
            this.lean(thing);
          }
        });
      }
      seen = picked?.kind === "thing" ? picked.at : null;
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
      const held = this.holding() || !!this.points.brush();
      this.state.tool();
      this.state.picked();
      this.sheet();
      this.decor.swapping();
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
      this.check.listen(board);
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
    this.letGo();
    try {
      await board.show(this.state.plan(), { level: 0, roofs: false });
      this.state.photograph(await board.photo());
    } catch (error) {
      console.warn(error);
    }
  }

  /** Descend dans la carte, là où l'on regarde */
  protected enter() {
    const at = this.floor(...this.orbit.middle);
    if (this.phase() !== "ready" || this.empty() || !at) {
      return;
    }
    this.letGo();
    this.sheet.set(null);
    this.menu.set(false);
    this.gliding = null;
    const { yaw } = this.orbit.state;
    this.visiting.set({ ...at, level: this.state.level(), yaw });
  }

  protected play() {
    // (l'étage d'avant la visite revient avant que la séance ne se range)
    this.visiting.set(null);
    this.playing = true;
    const queryParams = { carte: this.id(), retour: "editeur" };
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

  /** Où se poserait ce qu'on tient, sous ce pixel : un meuble, sinon le sol */
  private rest(x: number, y: number) {
    return this.decor.over(this.orbit.ray(x, y)) ?? this.floor(x, y);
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

  /** L'objet qu'on touche, dans l'onglet « Décor » */
  private object(x: number, y: number): number | null {
    return this.state.tab() === "decor" && !this.state.roofs()
      ? thingAt(this.state.plan(), this.orbit.ray(x, y), this.state.level())
      : null;
  }

  /** Amène ce qu'on tient à cet endroit */
  private aim(x: number, z: number) {
    if (this.decor.carried()) {
      this.decor.aim(x, z);
    } else {
      this.state.aim(x, z);
    }
  }

  private touch(x: number, y: number) {
    if (this.holding()) {
      const floor = this.rest(x, y);
      if (floor) {
        this.aim(floor.x, floor.z);
      }
      return;
    }
    const floor = this.floor(x, y);
    if (this.state.tab() === "play") {
      if (this.points.brush() && floor) {
        this.points.put(floor);
      } else {
        this.pick(floor && this.points.near(floor), floor);
      }
      return;
    }
    const thing = this.object(x, y);
    if (thing !== null) {
      this.decor.swapping.set(false);
      this.pick({ kind: "thing", at: thing }, floor);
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

  /** Choisit un point ou un objet ; au viseur, une seconde fois le prend en main */
  private pick(
    pick: Choice | null,
    floor: { readonly x: number; readonly z: number } | null,
  ) {
    const now = this.state.picked();
    const again = !!pick && now?.kind === pick.kind && now.at === pick.at;
    if (!again) {
      this.state.choose(pick);
    } else if (this.padding() && pick.kind === "thing") {
      this.decor.lift();
    } else if (this.padding() && floor) {
      this.points.move(pick, floor);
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
    if (this.decor.carried() || !this.state.held()) {
      const grabbed = this.grabThing(x, y, floor);
      if (grabbed || this.decor.carried() || this.state.tab() !== "rooms") {
        return grabbed;
      }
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

  /** Le doigt prend l'objet choisi, ou celui qu'on tient déjà */
  private grabThing(
    x: number,
    y: number,
    floor: { readonly x: number; readonly z: number },
  ): boolean {
    if (!this.decor.carried()) {
      const { picked } = this.state;
      const at = this.object(x, y);
      if (at === null || picked()?.kind !== "thing" || picked()!.at !== at) {
        return false;
      }
      this.decor.lift();
      this.dragged = true;
    }
    const { middle } = this.decor.carried()!;
    const spots = this.decor.marks()?.outlines.flatMap((one) => one.floor);
    const gaps = (spots ?? []).map(([a, b]) =>
      Math.hypot(a - middle.x, b - middle.z),
    );
    // (une bougie se tient sur sa table, pas sur le sol derrière)
    const spot = this.rest(x, y) ?? floor;
    const far = Math.hypot(spot.x - middle.x, spot.z - middle.z);
    if (!this.dragged && far > Math.max(1, ...gaps) + 0.5) {
      return false;
    }
    this.grasp = { x: middle.x - spot.x, z: middle.z - spot.z };
    return true;
  }

  private drag(x: number, y: number) {
    const floor = this.rest(x, y);
    if (floor && this.grasp) {
      this.aim(floor.x + this.grasp.x, floor.z + this.grasp.z);
    }
  }

  /** (une salle prise au doigt se pose en le levant ; un module attend « Poser ») */
  private dragged = false;
  private drop() {
    this.grasp = null;
    if (this.dragged) {
      this.dragged = false;
      if (!this.settle()) {
        this.letGo();
      }
    }
  }

  /** Pose ce qu'on tient */
  private settle(): boolean {
    return this.decor.carried() ? this.decor.put() : this.state.put();
  }

  /** Lâche ce qu'on tient, sans le poser */
  protected letGo() {
    this.decor.cancel();
    this.state.cancel();
    this.points.cancel();
    this.points.brush.set(null);
  }

  protected take(module: Module) {
    const middle =
      this.state.held()?.middle ?? this.floor(...this.orbit.middle);
    if (middle) {
      this.sheet.set(null);
      this.decor.cancel();
      this.state.start(module, middle);
      this.follow();
    }
  }

  protected takeThing(what: ObjectSpec | Lot) {
    const middle =
      this.decor.carried()?.middle ?? this.floor(...this.orbit.middle);
    if (middle) {
      this.sheet.set(null);
      this.state.cancel();
      this.decor.take(what, middle);
      this.lean(middle);
    }
  }

  protected undo() {
    if (this.decor.carried()) {
      this.decor.cancel();
    } else {
      this.state.undo();
    }
  }

  protected redo() {
    if (!this.decor.carried()) {
      this.state.redo();
    }
  }

  protected toggle(sheet: "check" | "mood") {
    this.letGo();
    this.state.choose(null);
    this.sheet.update((now) => (now === sheet ? null : sheet));
  }

  /** Du contrôle à l'endroit qui cloche : la vue y va, et le choisit */
  protected visit(fault: Report["faults"][number]) {
    const pick = pickOf(fault);
    if (!this.wide()) {
      this.sheet.set(null);
    }
    if (pick) {
      const { kind } = pick;
      const room = kind === "hall" || kind === "flight";
      this.state.tab.set(room ? "rooms" : kind === "thing" ? "decor" : "play");
      this.state.roofs.set(false);
    } else {
      this.state.tab.set("play");
    }
    if (fault.at) {
      const { x, z, level = 0 } = fault.at;
      this.state.level.set(level);
      this.orbit.level = level;
      this.glide({ x, z, far: Math.min(this.orbit.state.far, CLOSE) });
    }
    this.state.choose(pick);
  }

  /** La bande est ouverte : rien d'autre ne prend sa place */
  protected readonly shopping = computed(
    () => !this.holding() && (!this.state.picked() || this.decor.swapping()),
  );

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

  /** S'approche d'un objet : assez près pour le poser au doigt près */
  private lean({ x, z }: { readonly x: number; readonly z: number }) {
    const share = this.orbit.metre / HANDY.thing;
    if (share < 1) {
      this.glide({ x, z, far: this.orbit.state.far * share });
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
    if (this.visiting()) {
      return;
    }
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
      // (« Entrée » agit au milieu : on montre le viseur)
      if (order === "choose") {
        this.padding.set(true);
      }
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
    const point = this.points.moving();
    if (point && to) {
      this.points.move(point.pick, to);
    }
    const held = this.decor.carried() ?? this.state.held();
    if (held && from && to) {
      const { x, z } = held.middle;
      this.aim(x + to.x - from.x, z + to.z - from.z);
    }
  }

  private obey(order: Order) {
    const { state, orbit, decor } = this;
    const view = orbit.state;
    const object = !!decor.carried() || !!decor.thing();
    const orders: Readonly<Record<Order, () => void>> = {
      choose: () =>
        this.points.moving()
          ? this.points.drop()
          : this.holding()
            ? this.settle()
            : this.touch(...this.orbit.middle),
      back: () => this.retreat(),
      menu: () => {
        this.menu.set(true);
        this.focusDock();
      },
      turn: () => (object ? decor.turn() : state.turn()),
      higher: () => state.climb(1),
      lower: () => state.climb(-1),
      undo: () => this.undo(),
      redo: () => this.redo(),
      copy: () => (decor.thing() ? decor.copy() : state.copy()),
      remove: () => (decor.carried() ? undefined : state.remove()),
      left: () => this.glide({ yaw: (this.gliding ?? view).yaw - SWING }),
      right: () => this.glide({ yaw: (this.gliding ?? view).yaw + SWING }),
      closer: () => orbit.zoom(1.15),
      farther: () => orbit.zoom(1 / 1.15),
      visit: () => this.enter(),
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
    } else if (this.sheet()) {
      this.sheet.set(null);
    } else if (this.points.moving()) {
      this.points.cancel();
    } else if (this.holding() || this.points.brush()) {
      this.letGo();
    } else if (this.decor.swapping() || this.decor.raising()) {
      this.decor.swapping.set(false);
      this.decor.raising.set(false);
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
    if (this.state.hall() && !this.holding()) {
      const at = TOOLS.findIndex(({ id }) => id === this.state.tool());
      const next = at < 0 ? 0 : (at + by + TOOLS.length) % TOOLS.length;
      this.state.use(TOOLS[next]!.id);
    } else if (this.shopping()) {
      const at = TABS.findIndex(({ id }) => id === this.state.tab());
      this.points.brush.set(null);
      this.state.tab.set(TABS[(at + by + TABS.length) % TABS.length]!.id);
      this.focusDock();
    }
  }

  /** La manette entre dans les boutons : ce qu'on vient d'ouvrir, sinon les salles */
  private focusDock() {
    afterNextRender(
      () => {
        const { tool, picked } = this.state;
        const spots = [
          ...(this.sheet() ? [".leaf"] : []),
          ...(tool() ? [".tool"] : []),
          ...(picked() && !this.decor.swapping() ? [".choice"] : []),
          ...[".band", ".dock"],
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
