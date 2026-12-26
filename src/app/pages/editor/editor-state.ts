import {
  DOCUMENT,
  DestroyRef,
  Injectable,
  computed,
  inject,
  linkedSignal,
  signal,
} from "@angular/core";
import {
  type Blueprint,
  type Choice,
  type Hall,
  type Joint,
  LANDS,
  type LandKind,
  LEVELS,
  POINTS,
  type Pick,
  type PointKind,
  type Side,
  type Where,
  flightRect,
} from "../../craft/blueprint";
import { doubled } from "../../craft/carried";
import { type Span, baysOf, setSide, setSpan } from "../../craft/bays";
import { removeGadget } from "../../craft/gadgets";
import { houseVolume } from "../../craft/house-list";
import { removeHouse } from "../../craft/houses";
import { Lattice } from "../../craft/lattice";
import { latticeFor } from "../../craft/retouch";
import { type Landed, magnet } from "../../craft/magnet";
import { FULL, type Shown } from "../../craft/model";
import { type Module, passagesOf } from "../../craft/modules";
import { removePoint } from "../../craft/points";
import {
  type Outcome,
  type Refusal,
  type Stamp,
  lift,
  turned,
} from "../../craft/stamp";
import { removeThing } from "../../craft/things";
import type { Conflict } from "../../craft/conflicts";
import { dropLand } from "../../craft/sculpt";
import { resize } from "../../craft/tune";
import { tidied } from "../../craft/wires";
import { SHELF, type SavedMap } from "../../game/map-shelf";
import type { Orbit } from "../../render/orbit";
import type { Ghost } from "../../render/marks";
import {
  type History,
  NOTHING,
  record,
  redo,
  settle,
  undo,
} from "../../shared/history";

type Spot = Readonly<{ x: number; z: number }>;
export type View = Readonly<Orbit["state"]>;
export type Tool = "walls" | "dress" | "height";
/** Ce que la bande propose de poser */
export type Tab =
  ("rooms" | "houses" | "decor") | ("play" | "quest" | "works" | "land");

/** Ce qu'on défait et refait : la carte, et ce qu'on y avait choisi */
export interface Moment {
  readonly plan: Blueprint;
  readonly picked: Choice | null;
}

/** Une salle ou un escalier, et pas ce qu'on y a posé */
const isRoom = (one: Choice | null): one is Pick =>
  one?.kind === "hall" || one?.kind === "flight";

/** Ce qu'on tient, pas encore posé */
export interface Held extends Landed {
  readonly name: string;
  /** La carte sans lui */
  readonly base: Lattice;
  /** Son milieu, sous le doigt */
  readonly middle: Spot;
  /** L'aimant peut encore le tourner : on ne l'a pas fait à la main */
  readonly spins: boolean;
  /** D'où il vient, si on le déplace */
  readonly home: { readonly stamp: Stamp; readonly at: Where } | null;
  /** L'étage regardé avant de le prendre */
  readonly from: number;
}

/** Une séance interrompue par une partie */
interface Session {
  readonly id: string;
  readonly history: History<Moment>;
  readonly before: Blueprint;
  readonly level: number;
  readonly view: View;
  readonly tab: Tab;
}

/** La séance en cours, gardée le temps d'aller essayer sa carte */
@Injectable({ providedIn: "root" })
export class Desk {
  kept: Session | null = null;
}

/** On enregistre peu après le dernier geste (ms) */
const QUIET = 600;
/** Un module neuf cherche une place libre jusque-là (cases) */
const WIDE = 16;
/** Un message reste affiché (ms) */
const READ = 3500;

const FULL_MAP = "La carte est pleine : retirez quelque chose pour continuer";
const REFUSED: Readonly<Record<Refusal, string>> = {
  outside: "Hors du terrain",
  occupied: "La place est prise",
  stairs: "Un escalier serait bouché",
  uneven: "Le sol n’est pas plat ici",
};
const CLIMB =
  "Il faut 2 cases libres au pied et en haut de l’escalier : une salle de 10 m, ou contre un bâtiment";

/**
 * L'éditeur sans son écran : la carte, ce qu'on y choisit, ce qu'on tient, de quoi défaire,
 * et l'enregistrement. Les règles sont dans craft/.
 */
@Injectable()
export class EditorState {
  private readonly shelf = inject(SHELF);
  private readonly desk = inject(Desk);
  private readonly page = inject(DOCUMENT);

  private readonly now = signal<Moment>({
    plan: { version: 1, name: "", halls: [], spawns: [], arms: [] },
    picked: null,
  });
  private readonly history = signal<History<Moment>>(NOTHING);
  readonly plan = computed(() => this.now().plan);
  readonly picked = computed(() => this.now().picked);
  /** La salle ou l'escalier choisi */
  readonly built = computed(() => {
    const { picked } = this.now();
    return isRoom(picked) ? picked : null;
  });
  readonly tab = signal<Tab>("rooms");
  /** (un objet de plus ou de moins ne la refait pas) */
  readonly lattice = linkedSignal<Blueprint, Lattice>({
    source: () => this.plan(),
    computation: (plan, last) => latticeFor(plan, last?.value ?? null),
  }).asReadonly();
  readonly canUndo = computed(
    () => !!this.held() || this.history().past.length > 0,
  );
  readonly canRedo = computed(
    () => !this.held() && this.history().future.length > 0,
  );

  readonly level = signal(0);
  readonly roofs = signal(false);
  /** La caméra au retour d'une partie ; nulle : toute la carte */
  readonly view = signal<View | null>(null);

  readonly tool = signal<Tool | null>(null);
  readonly side = signal<Side>("s");
  /** Le morceau de mur qu'on change ; nul : tout le côté */
  readonly span = signal<Span | null>(null);

  readonly held = signal<Held | null>(null);
  readonly notice = signal("");
  readonly saved = signal<"yes" | "no" | "refused">("yes");

  /** La salle choisie, si ce n'est pas un escalier */
  readonly hall = computed((): Hall | null => {
    const { plan, picked } = this.now();
    return picked?.kind === "hall" ? (plan.halls[picked.at] ?? null) : null;
  });
  readonly bays = computed(() => {
    const picked = this.picked();
    return picked?.kind === "hall"
      ? baysOf(this.plan(), this.lattice(), picked.at, this.side())
      : [];
  });

  /** Ce que la maquette montre : ce qu'on tient y est déjà, s'il se pose */
  readonly seen = computed((): Blueprint => {
    const held = this.held();
    return held
      ? "plan" in held.outcome
        ? held.outcome.plan
        : held.base.plan
      : this.plan();
  });
  readonly shown = computed(
    (): Shown => ({ level: this.level(), roofs: this.roofs() }),
    { equal: (a, b) => a.level === b.level && a.roofs === b.roofs },
  );
  readonly ghost = computed((): Ghost | null => {
    const held = this.held();
    if (!held) {
      return null;
    }
    const { stamp, at, outcome, base } = held;
    const put = <T extends Spot & { readonly level?: number }>(one: T) => ({
      ...{ x: one.x + at.x, z: one.z + at.z },
      level: (one.level ?? 0) + at.level,
    });
    const rects = [
      ...stamp.halls.map((hall) => ({
        ...{ w: hall.w, d: hall.d, tall: hall.tall ?? 1 },
        ...put(hall),
      })),
      ...(stamp.halls.length > 0 ? [] : (stamp.flights ?? [])).map((flight) => {
        const { w, d } = flightRect(flight);
        return { w, d, tall: 1, ...put(flight) };
      }),
    ];
    if (!("plan" in outcome)) {
      return { rects, ok: false, doors: [] };
    }
    const { plan } = outcome;
    const lattice = new Lattice(plan);
    const doors = stamp.halls.flatMap((_, k) =>
      passagesOf(plan, base.plan.halls.length + k, lattice),
    );
    return { rects, ok: true, doors };
  });
  /** Ce que la bulle dit de ce qu'on tient */
  readonly word = computed((): string => {
    const [held, ghost] = [this.held(), this.ghost()];
    if (!held || !ghost) {
      return "";
    }
    if ("refused" in held.outcome) {
      return whyNot(held.outcome.refused, held.stamp);
    }
    const { halls, flights } = held.stamp;
    if (halls.length === 0) {
      return "Il mène à l’étage du dessus";
    }
    const count = ghost.doors.length;
    if (count === 0 && flights?.length) {
      return "On y entre par son escalier";
    }
    return count === 0
      ? "Aucun passage : ajoutez une porte ensuite"
      : count === 1
        ? "1 passage s’ouvrira ici"
        : `${count} passages s’ouvriront ici`;
  });

  /** Change à chaque carte ouverte */
  readonly opened = signal(0);
  /** Les triangles de la carte affichée, puis de celle qui est enregistrée */
  private readonly weight = signal(0);
  private readonly load = signal(0);
  /** La place prise : 1, c'est plein */
  readonly room = computed(() => this.weight() / FULL);
  readonly full = computed(() => this.load() >= FULL);
  /** La dernière carte pesée : celle que la maquette montre */
  private readonly scaled = signal<Blueprint | null>(null);
  /** Les triangles qu'on peut encore ajouter */
  readonly spare = computed(() => Math.max(0, FULL - this.load()));

  private map: SavedMap | null = null;
  private before: Blueprint | null = null;
  /** L'état d'avant le geste en cours */
  private grip: Moment | null = null;
  private dirty = false;
  private timer = 0;
  private reading = 0;

  constructor() {
    const hide = () => {
      if (this.page.visibilityState === "hidden") {
        void this.flush();
      }
    };
    this.page.addEventListener("visibilitychange", hide);
    inject(DestroyRef).onDestroy(() => {
      this.page.removeEventListener("visibilitychange", hide);
      window.clearTimeout(this.reading);
      void this.flush();
    });
  }

  /** Faux : cette carte n'existe pas ici, ou ne se lit pas */
  async open(id: string): Promise<boolean> {
    const map = await this.shelf.find(id);
    if (!map?.plan) {
      return false;
    }
    const { kept } = this.desk;
    const session = kept?.id === id ? kept : null;
    this.desk.kept = null;
    this.map = map;
    this.before = session?.before ?? map.plan;
    this.now.set({ plan: map.plan, picked: null });
    this.history.set(session?.history ?? NOTHING);
    this.level.set(session?.level ?? 0);
    this.view.set(session?.view ?? null);
    this.tab.set(session?.tab ?? this.tab());
    this.opened.update((count) => count + 1);
    return true;
  }

  /** On part jouer : tout s'enregistre, et on retrouvera la séance au retour */
  async leave(view: View): Promise<void> {
    this.cancel();
    if (this.map && this.before) {
      this.desk.kept = {
        ...{ id: this.map.id, before: this.before },
        ...{ history: settle(this.history()), level: this.level() },
        ...{ view: { ...view }, tab: this.tab() },
      };
    }
    await this.flush();
  }

  /**
   * Une nouvelle vignette ; elle part avec le prochain enregistrement. `posed` : prise à
   * la main, celles de l'éditeur ne la remplacent plus.
   */
  photograph(photo: string, posed = false): void {
    const { map } = this;
    if (map && photo && photo !== map.photo && (posed || !map.posed)) {
      this.map = { ...map, photo, ...(posed ? { posed } : {}) };
      this.dirty = true;
    }
  }

  // Choisir

  choose(picked: Choice | null): void {
    this.now.update(({ plan }) => ({ plan, picked }));
    this.span.set(null);
    if (picked?.kind !== "hall") {
      this.tool.set(null);
    }
  }

  use(tool: Tool | null, side?: Side): void {
    this.tool.set(tool);
    this.span.set(null);
    if (side) {
      this.side.set(side);
    }
  }

  // Tenir, puis poser

  /** Prend un module de la bande ; son milieu va là où l'on regarde */
  start(module: Module, middle: Spot): void {
    if (this.isFull()) {
      return;
    }
    const from = this.held()?.from ?? this.level();
    this.level.set(
      module.sunk ? Math.max(LEVELS.low, Math.min(from, 0) - 1) : from,
    );
    this.tool.set(null);
    this.hold(
      {
        ...{ name: module.name, stamp: module.stamp, middle, from },
        ...{ base: this.lattice(), spins: true, home: null },
      },
      WIDE,
    );
    // (on le reprend là où l'aimant l'a mis)
    this.held.update(
      (held) => held && { ...held, middle: middleOf(held.stamp, held.at) },
    );
  }

  /** Décolle ce qui est choisi, pour le mettre ailleurs */
  move(): void {
    const picked = this.built();
    if (!picked || this.held()) {
      return;
    }
    const { stamp, rest, at } = lift(this.plan(), picked);
    this.hold({
      ...{ name: this.nameOf(picked), stamp, middle: middleOf(stamp, at) },
      ...{ base: new Lattice(rest), spins: false, home: { stamp, at } },
      from: this.level(),
    });
  }

  copy(): void {
    const picked = this.built();
    if (!picked || this.held() || this.isFull()) {
      return;
    }
    const { stamp: whole, at } = lift(this.plan(), picked);
    // (il n'y a qu'une zone A, et une base par camp)
    const stamp: Stamp = {
      ...doubled(this.plan(), whole, at),
      ...{ orphans: undefined, areas: undefined, bases: undefined },
    };
    const { x, z } = middleOf(stamp, at);
    const thing = {
      ...{ name: this.nameOf(picked), stamp, from: this.level() },
      ...{ base: this.lattice(), spins: false, home: null },
    };
    // La première place libre autour, à l'est d'abord
    const { w, d } = stamp;
    const beside = [
      ...[
        { x: x + w, z },
        { x, z: z + d },
      ],
      ...[
        { x: x - w, z },
        { x, z: z - d },
      ],
    ];
    const free = beside.find((middle) => {
      this.hold({ ...thing, middle });
      return "plan" in this.held()!.outcome;
    });
    this.hold({ ...thing, middle: free ?? beside[0]! });
  }

  /** Amène le milieu de ce qu'on tient à cet endroit (m) */
  aim(x: number, z: number): void {
    const held = this.held();
    if (held) {
      this.hold({ ...held, middle: { x, z } });
    }
  }

  /** Change d'étage ; ce qu'on tient suit */
  climb(by: number): void {
    const level = Math.max(
      LEVELS.low,
      Math.min(LEVELS.high, this.level() + by),
    );
    this.level.set(level);
    const held = this.held();
    if (held) {
      this.hold({ ...held, from: level });
    } else if (
      this.picked() &&
      // (un mécanisme se relie, et son arrivée se pose, d'un étage à l'autre)
      this.picked()!.kind !== "gadget" &&
      !this.isHere(this.picked()!, level)
    ) {
      this.choose(null);
    }
  }

  /** Un quart de tour : ce qu'on tient, ou ce qui est choisi */
  turn(): void {
    if (!this.held()) {
      this.move();
      this.spin();
      const held = this.held();
      if (held && "plan" in held.outcome) {
        this.put();
      }
    } else {
      this.spin();
    }
  }

  private spin(): void {
    const held = this.held();
    if (held) {
      this.hold({ ...held, stamp: turned(held.stamp), spins: false });
    }
  }

  put(): boolean {
    const held = this.held();
    if (!held) {
      return false;
    }
    const { outcome, at, home, stamp } = held;
    if (!("plan" in outcome)) {
      this.say(whyNot(outcome.refused, stamp));
      return false;
    }
    if (
      home?.stamp === stamp &&
      (["x", "z", "level"] as const).every((key) => home.at[key] === at[key])
    ) {
      this.cancel();
      return true;
    }
    this.held.set(null);
    this.commit(outcome);
    return true;
  }

  /** Repose ce qu'on déplaçait là où il était, ou rend le module à la bande */
  cancel(): void {
    const held = this.held();
    if (held) {
      this.held.set(null);
      this.level.set(held.from);
    }
  }

  private hold(held: Omit<Held, "outcome" | "at">, reach?: number): void {
    const { stamp, middle, base, spins } = held;
    const at: Where = {
      x: Math.round(middle.x - stamp.w / 2),
      z: Math.round(middle.z - stamp.d / 2),
      level: this.level(),
    };
    this.held.set({ ...held, ...magnet(base, stamp, at, spins, reach) });
  }

  // Changer

  /** Un changement ; dit pourquoi s'il est refusé. Ceux d'un même geste n'en font qu'un */
  change(
    edit: (plan: Blueprint) => Outcome | Blueprint,
    gesture: string | null = null,
  ): Refusal | null {
    const { plan, picked } = this.now();
    const done = edit(plan);
    if ("refused" in done) {
      this.say(REFUSED[done.refused]);
      return done.refused;
    }
    const next = "halls" in done ? { plan: done, picked } : done;
    if (next.plan !== plan) {
      this.commit(next, gesture);
    }
    return null;
  }

  /** Change la salle choisie */
  tune(edit: (plan: Blueprint, at: number) => Outcome | Blueprint): void {
    const picked = this.picked();
    if (picked?.kind === "hall") {
      this.change((plan) => edit(plan, picked.at));
    }
  }

  /** Met ceci sur le morceau de mur choisi, ou sur tout le côté */
  wall(kind: Joint): void {
    const [side, span, lattice] = [this.side(), this.span(), this.lattice()];
    this.tune((plan, at) =>
      span
        ? setSpan(plan, lattice, at, side, span, kind)
        : setSide(plan, lattice, at, side, kind),
    );
  }

  remove(): void {
    const picked = this.picked();
    if (picked && !this.held()) {
      const plan = this.plan();
      if (isLand(picked)) {
        const { plan: rest, refusal } = dropLand(plan, picked);
        if (refusal) {
          this.say(RESTING[refusal]);
          return;
        }
        this.commit({ plan: rest, picked: null });
        return;
      }
      const rest = isRoom(picked)
        ? lift(plan, picked).rest
        : picked.kind === "house"
          ? removeHouse(plan, picked.at)
          : picked.kind === "thing"
            ? removeThing(plan, picked.at)
            : picked.kind === "gadget"
              ? removeGadget(plan, picked.at)
              : removePoint(plan, picked);
      this.commit({ plan: rest, picked: null });
      this.tool.set(null);
    }
  }

  /** Tire un côté : `by` cases depuis le début du geste, jusqu'au premier obstacle */
  stretch(side: Side, by: number): void {
    const from = (this.grip ??= this.now());
    const { plan, picked } = from;
    if (picked?.kind !== "hall") {
      return;
    }
    let next: Moment = from;
    for (let n = by; n !== 0; n -= Math.sign(by)) {
      const done = resize(plan, picked.at, side, n);
      if ("plan" in done) {
        next = done;
        break;
      }
      if (n === by) {
        this.say(REFUSED[done.refused]);
      }
    }
    this.now.set(next);
  }

  /** Un trait de pinceau en cours : chaque morceau s'ajoute, sans étape à défaire */
  sketch(edit: (plan: Blueprint) => Blueprint): void {
    const from = (this.grip ??= this.now());
    const plan = edit(this.plan());
    if (plan !== this.plan()) {
      this.now.set({ plan, picked: from.picked });
    }
  }

  /** Le doigt a quitté la poignée */
  settle(): void {
    const from = this.grip;
    this.grip = null;
    if (from && from.plan !== this.plan()) {
      this.history.update((history) => settle(record(history, from)));
      this.touch();
    }
  }

  /** Le système a repris la main : ce geste n'a pas eu lieu */
  release(): void {
    if (this.grip) {
      this.now.set(this.grip);
      this.grip = null;
    }
  }

  rename(name: string): void {
    const next = name.trim();
    if (next && next !== this.plan().name) {
      this.change((plan) => ({ ...plan, name: next }));
    }
  }

  /** La carte telle qu'à l'ouverture ; ça se défait aussi */
  restore(): void {
    const { before } = this;
    if (before && before !== this.plan()) {
      this.cancel();
      this.commit({ plan: before, picked: null });
      this.tool.set(null);
    }
  }

  undo(): void {
    if (this.held()) {
      this.cancel();
    } else {
      this.travel(undo);
    }
  }

  redo(): void {
    if (!this.held()) {
      this.travel(redo);
    }
  }

  private travel(way: typeof undo | typeof redo): void {
    const moved = way(this.history(), this.now());
    if (moved) {
      this.history.set(moved.history);
      this.now.set(moved.now);
      this.follow();
      this.touch();
    }
  }

  /** Une étape de plus à défaire ; celles d'un même geste n'en font qu'une */
  commit(next: Moment, gesture: string | null = null): void {
    const { picked } = next;
    const { plan: before, picked: last } = this.now();
    const plan = tidied(before, next.plan, () =>
      latticeFor(next.plan, this.lattice()),
    );
    this.history.update((history) => record(history, this.now(), gesture));
    this.now.set({ plan, picked });
    // (un fil tiré vers l'étage du dessus n'en fait pas redescendre)
    const same = last?.kind === picked?.kind && last?.at === picked?.at;
    if (picked?.kind !== "gadget" || !same) {
      this.follow();
    }
    this.touch();
  }

  /** Montre l'étage de ce qui est choisi, et lâche l'outil s'il n'y a plus de salle */
  private follow(): void {
    const { plan, picked } = this.now();
    this.span.set(null);
    if (picked?.kind !== "hall") {
      this.tool.set(null);
    }
    if (picked && !this.isHere(picked, this.level())) {
      this.level.set(listOf(plan, picked)[picked.at]?.level ?? 0);
    }
  }

  private isHere(picked: Choice, level: number): boolean {
    // (le terrain se voit de tous les étages)
    if (isLand(picked)) {
      return level >= 0;
    }
    const plan = this.plan();
    const { kind, at } = picked;
    if (kind === "gadget") {
      const { level: from = 0, end } = plan.gadgets?.[at] ?? {};
      return level === from || (!!end && level === (end.level ?? 0));
    }
    const low = listOf(plan, picked)[at]?.level ?? 0;
    const tall =
      kind === "hall"
        ? (plan.halls[at]?.tall ?? 1)
        : kind === "house"
          ? houseVolume(plan.houses![at]!).tall
          : kind === "flight"
            ? 2
            : 1;
    return level >= low && level < low + tall;
  }

  private nameOf({ kind }: Pick): string {
    return kind === "hall" ? "Salle" : "Escalier";
  }

  // La place, les messages, l'enregistrement

  /** Le poids de cette carte, une fois sa maquette faite */
  weighed(plan: Blueprint, triangles: number): void {
    this.weight.set(triangles);
    this.scaled.set(plan);
    if (plan === this.plan()) {
      this.load.set(triangles);
    }
  }

  /** La place que prendrait cette carte ; nul tant que la maquette ne l'a pas faite */
  shareOf(plan: Blueprint): number | null {
    return this.scaled() === plan ? this.room() : null;
  }

  /** Dit que la carte est pleine, si elle l'est */
  isFull(): boolean {
    if (this.full()) {
      this.say(FULL_MAP);
    }
    return this.full();
  }

  say(text: string): void {
    this.notice.set(text);
    window.clearTimeout(this.reading);
    this.reading = window.setTimeout(() => this.notice.set(""), READ);
  }

  private touch(): void {
    this.dirty = true;
    this.saved.set("no");
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.flush(), QUIET);
  }

  /** Enregistre maintenant ce qui ne l'est pas encore */
  async flush(): Promise<void> {
    window.clearTimeout(this.timer);
    const { map } = this;
    if (!map || !this.dirty) {
      return;
    }
    this.dirty = false;
    const plan = this.plan();
    const changed = plan !== map.plan;
    const { origin } = map;
    this.map = {
      ...{ ...map, plan, name: plan.name, before: this.before },
      touched: changed ? Date.now() : map.touched,
      // (la carte d'un autre, une fois retouchée, devient « d'après » la sienne)
      ...(origin && changed ? { origin: { ...origin, changed } } : {}),
    };
    const done = await this.shelf.put(this.map);
    // (un geste fait entre-temps s'enregistrera à son tour)
    if (!this.dirty) {
      this.saved.set(done ? "yes" : "refused");
    }
  }
}

export const isLand = (
  one: Choice,
): one is Choice & { readonly kind: LandKind } => one.kind in LANDS;

/** Pourquoi ce morceau de terrain ne s'en va pas */
const RESTING: Readonly<Record<Conflict, string>> = {
  hall: "Une salle repose dessus : retirez-la d’abord",
  house: "Un bâtiment repose dessus : retirez-le d’abord",
  flight: "Un escalier s’y appuie : retirez-le d’abord",
  cellar: "Une cave est dessous : retirez-la d’abord",
};

/** La liste de la carte où est rangé ce qui est choisi */
const listOf = (
  plan: Blueprint,
  { kind }: Choice,
): readonly { readonly level?: number }[] =>
  (kind === "hall"
    ? plan.halls
    : kind === "flight"
      ? plan.flights
      : kind === "house"
        ? plan.houses
        : kind === "thing"
          ? plan.things
          : kind === "gadget"
            ? plan.gadgets
            : kind in LANDS
              ? []
              : plan[POINTS[kind as PointKind].list]) ?? [];

const middleOf = ({ w, d }: Stamp, { x, z }: Where): Spot => ({
  x: x + w / 2,
  z: z + d / 2,
});

const whyNot = (refused: Refusal, stamp: Stamp): string =>
  refused === "stairs" && stamp.halls.length === 0 ? CLIMB : REFUSED[refused];
