import {
  Injectable,
  computed,
  inject,
  linkedSignal,
  signal,
} from "@angular/core";
import {
  type Gadget,
  type GadgetKind,
  type Place,
  STOREY,
  type Where,
} from "../../craft/blueprint";
import {
  type Tip,
  type Trial,
  addGadget,
  trackOf,
  troubleOf,
  tryGadget,
  turnGadget,
  withGadget,
} from "../../craft/gadgets";
import { isHung, isLeaf, isSource } from "../../craft/gadget-kinds";
import { storeyOf } from "../../craft/pick";
import { WHEEL, chamberAt, hookAt } from "../../craft/surprises";
import {
  type Target,
  circuitOf,
  isLinked,
  lampGroups,
  link,
  suits,
} from "../../craft/wires";
import { HUNG, YAW, isSwitch } from "../../craft/works";
import type { IconName } from "../../shared/icon.component";
import { EditorState } from "./editor-state";
import { GADGET_REFUSED, gadgetLook, workOf } from "./labels";

type Spot = Readonly<{ x: number; z: number }>;
type Point = Spot & { readonly y: number };

/** Le médaillon d'un mécanisme, de son arrivée, ou des lampes d'une salle */
export interface Mark extends Point {
  readonly key: string;
  readonly kind: GadgetKind | "lamp";
  readonly tip: Tip;
  readonly name: string;
  readonly icon: IconName;
  /** Le rang du mécanisme ; pour des lampes, celui de la première */
  readonly at: number;
  /** Le sol dessous (m) */
  readonly soil: number;
  readonly level: number;
  /** À l'étage regardé */
  readonly here: boolean;
  /** Rouge : quelque chose cloche, ou il ne se posera pas là */
  readonly ok: boolean;
  /** Ce que commande le déclencheur choisi ; nul : on ne peut pas le relier */
  readonly linked: boolean | null;
}

/** Un fil, d'un médaillon à l'autre */
export interface Thread {
  readonly key: string;
  readonly from: Point;
  readonly to: Point;
  /** Vers un autre étage */
  readonly far: boolean;
  /** Il part du déclencheur choisi, ou arrive à ce qui est choisi */
  readonly bright: boolean;
}

/** Le vol d'un tremplin, le trajet d'une plateforme, ou les deux bouts d'un téléporteur */
export interface Track {
  readonly key: string;
  readonly points: readonly Point[];
  readonly ok: boolean;
  readonly deck: boolean;
}

/** La pièce où descend un plafond piégé : ses quatre coins, au sol */
export interface Zone {
  readonly key: string;
  readonly corners: readonly Point[];
}

/** Vers où regarde ce qui est choisi : un trait qui part de lui */
type Way = readonly [from: Point, to: Point];

/** Celui qu'on déplace, et le bout qu'on tient */
interface Moving {
  readonly at: number;
  readonly tip: Tip;
  readonly spot: Spot;
  /** Pris avec « Déplacer » : il attend « Poser », au lieu de suivre le doigt */
  readonly held?: true;
}

/** Un médaillon flotte à cette hauteur au-dessus du sol (m) */
const FLOATS = 0.9;
const DOORS = 1.5;
/** Un mécanisme s'attrape jusque-là (m) */
const REACH = 1.2;

/** Un trait dit vers où il tire, ou par où l'on en sort (m) */
const AHEAD = 2.5;

const highOf = (kind: GadgetKind): number =>
  isHung(kind) ? HUNG[kind] || FLOATS : isLeaf(kind) ? DOORS : FLOATS;

/** Boutons, portes, plateformes : les poser, les déplacer, et tirer leurs fils */
@Injectable()
export class GadgetsState {
  private readonly state = inject(EditorState);

  /** Ce que pose le prochain toucher */
  readonly brush = signal<GadgetKind | null>(null);
  readonly moving = signal<Moving | null>(null);
  /** Le médaillon sous la souris */
  readonly hovered = signal<string | null>(null);

  /** Le rang du mécanisme choisi */
  private readonly rank = computed(() => {
    const picked = this.state.picked();
    return picked?.kind === "gadget" ? picked.at : null;
  });
  readonly chosen = computed((): Gadget | null => {
    const rank = this.rank();
    return rank === null ? null : (this.all()[rank] ?? null);
  });
  /** Le déclencheur ou l'ordinateur choisi : ce qu'on touche ensuite se relie à lui */
  readonly source = computed(() => {
    const one = this.chosen();
    return one && isSource(one.kind) ? one : null;
  });
  /** Le bout choisi */
  readonly tip = linkedSignal<number | null, Tip>({
    source: this.rank,
    computation: () => "start",
  });
  /** On passe d'une cible à l'autre, au clavier ou à la manette */
  readonly linking = linkedSignal<number | null, boolean>({
    source: this.rank,
    computation: () => false,
  });
  private readonly turnOf = linkedSignal<number | null, number>({
    source: this.rank,
    computation: () => 0,
  });

  private readonly all = computed(() => this.state.plan().gadgets ?? []);
  private readonly troubles = computed(() => {
    const [plan, lattice] = [this.state.plan(), this.state.lattice()];
    return this.all().map((one) => troubleOf(plan, lattice, one));
  });
  /** Où en est celui qu'on déplace */
  private readonly trial = computed((): Trial | null => {
    const moving = this.moving();
    const gadget = moving && this.all()[moving.at];
    return gadget
      ? tryGadget(
          this.state.plan(),
          this.state.lattice(),
          gadget,
          moving.tip,
          this.under(moving.spot),
        )
      : null;
  });
  /** Les mécanismes tels qu'on les voit, celui qu'on tient compris */
  private readonly shown = computed(
    (): readonly { gadget: Gadget; ok: boolean }[] => {
      const [moving, trial] = [this.moving(), this.trial()];
      return this.all().map((gadget, at) =>
        trial && at === moving!.at
          ? { gadget: trial.gadget, ok: !trial.refused }
          : { gadget, ok: !this.troubles()[at] },
      );
    },
  );

  /** Les lampes, salle par salle */
  private readonly lamps = computed(() =>
    lampGroups(this.state.plan(), this.state.lattice()).map((group) => {
      const things = group.map((at) => this.state.plan().things![at]!);
      const middle = {
        x: things.reduce((sum, { x }) => sum + x, 0) / things.length,
        z: things.reduce((sum, { z }) => sum + z, 0) / things.length,
      };
      // (sur une lampe, plutôt qu'au milieu de nulle part)
      const spot = things.reduce((a, b) =>
        gap(b, middle) < gap(a, middle) ? b : a,
      );
      const circuit = circuitOf(this.state.plan(), group);
      return { at: group[0]!, count: group.length, spot, circuit };
    }),
  );

  /** Les médaillons de toute la carte ; des lampes, seulement celles qu'un fil concerne */
  private readonly everything = computed((): readonly Mark[] => {
    const source = this.source();
    const all = this.shown().flatMap(({ gadget, ok }, at): Mark[] => {
      const { kind, id, end } = gadget;
      const { name, icon } = gadgetLook(kind);
      const linked =
        source && suits(source.kind, kind)
          ? this.hasWire({ gadget: id })
          : null;
      const mark = (tip: Tip, place: Place): Mark => ({
        ...{ key: `${id}${tip}`, kind, tip, icon, at, ok, linked },
        ...this.stand(place, this.highAt(kind, place)),
        name: tip === "end" ? `Arrivée : ${name.toLowerCase()}` : name,
      });
      return [mark("start", gadget), ...(end ? [mark("end", end)] : [])];
    });
    const lights = !!source && isSwitch(source.kind);
    const lamps = this.lamps().filter(({ circuit }) => lights || circuit);
    return [
      ...all,
      ...lamps.map(({ at, count, spot }): Mark => ({
        ...{ key: `lampe${at}`, kind: "lamp", tip: "start", icon: "lamp", at },
        name: count > 1 ? `${count} lampes` : "Lampe",
        ...this.stand(spot, spot.y ?? 0),
        ok: true,
        linked: lights ? this.hasWire({ lamp: at }) : null,
      })),
    ];
  });

  /** Ceux de l'étage regardé, et de l'autre ce qui leur est relié, ou à ce qu'on a choisi */
  readonly marks = computed((): readonly Mark[] => {
    const all = this.everything();
    const near = new Set(all.filter(({ here }) => here).map(ownerOf));
    const reached = new Set([...near, `${this.rank()}`]);
    for (const [from, to] of this.links()) {
      if (near.has(from) || near.has(to)) {
        reached.add(from).add(to);
      }
    }
    return all.filter((one) => one.here || reached.has(ownerOf(one)));
  });

  /** Les deux bouts de chaque fil, comme `ownerOf` les nomme */
  private readonly links = computed(
    (): readonly (readonly [string, string])[] => {
      const rankOf = (id: number) => this.all().findIndex((g) => g.id === id);
      return (this.state.plan().wires ?? []).flatMap(
        (wire): (readonly [string, string])[] => {
          const from = `${rankOf(wire.from)}`;
          return "to" in wire
            ? [[from, `${rankOf(wire.to)}`] as const]
            : this.lamps()
                .filter(({ circuit }) => circuit === wire.lamps)
                .map(({ at }) => [from, `lampe${at}`] as const);
        },
      );
    },
  );

  readonly threads = computed((): readonly Thread[] => {
    const marks = this.marks().filter(({ tip }) => tip === "start");
    const byOwner = new Map(marks.map((one) => [ownerOf(one), one]));
    const rank = `${this.rank()}`;
    return this.links().flatMap(([a, b]): Thread[] => {
      const [from, to] = [byOwner.get(a), byOwner.get(b)];
      return from && to && (from.here || to.here)
        ? [
            {
              ...{ key: `${a} ${b}`, from, to },
              far: from.here !== to.here,
              bright: a === rank || b === rank,
            },
          ]
        : [];
    });
  });

  readonly tracks = computed((): readonly Track[] => {
    const [plan, lattice] = [this.state.plan(), this.state.lattice()];
    const seen = new Set(this.marks().map(ownerOf));
    return this.shown().flatMap(({ gadget, ok }, at): Track[] => {
      const points = seen.has(`${at}`) && trackOf(plan, lattice, gadget);
      const { kind, id } = gadget;
      return points
        ? [{ key: `${id}`, points, ok, deck: kind === "platform" }]
        : [];
    });
  });

  /** La pièce du plafond piégé qu'on a choisi, qu'on tient ou que la souris survole */
  readonly zones = computed((): readonly Zone[] => {
    const [rank, hovered] = [this.rank(), this.hovered()];
    return this.shown().flatMap(({ gadget }, at): Zone[] => {
      const key = `${gadget.id}start`;
      const wanted = at === rank || key === hovered;
      const room =
        gadget.kind === "ceiling" && wanted
          ? chamberAt(this.state.lattice(), gadget)
          : null;
      if (!room) {
        return [];
      }
      const { x, z, w, d, level } = room;
      const y = level * STOREY;
      return [
        {
          key,
          corners: [
            ...[
              { x, y, z },
              { x: x + w, y, z },
            ],
            ...[
              { x: x + w, y, z: z + d },
              { x, y, z: z + d },
            ],
          ],
        },
      ];
    });
  });

  /** Vers où tire la tourelle ou la caméra choisie, par où l'on sort du téléporteur */
  readonly way = computed((): Way | null => {
    const rank = this.rank();
    const gadget = rank === null ? null : this.shown()[rank]?.gadget;
    const { kind, to = "n", end } = gadget ?? {};
    if (kind !== "turret" && kind !== "camera" && kind !== "portal") {
      return null;
    }
    const tip = this.moving()?.tip ?? this.tip();
    const [place, side] =
      tip === "end" && end ? [end, end.to ?? "n"] : [gadget!, to];
    const { x, y, z } = this.stand(place, highOf(kind));
    const yaw = YAW[side];
    const far = { x: x - Math.sin(yaw) * AHEAD, z: z - Math.cos(yaw) * AHEAD };
    return [
      { x, y, z },
      { ...far, y },
    ];
  });

  /** Ce qui gêne celui qu'on déplace */
  readonly word = computed((): string => {
    const refused = this.trial()?.refused;
    return refused ? GADGET_REFUSED[refused] : "";
  });

  readonly name = computed((): string => {
    const one = this.chosen();
    const name = one ? gadgetLook(one.kind).name : "";
    return this.tip() === "end" ? `Arrivée : ${name.toLowerCase()}` : name;
  });
  /** Ce que fait celui qui est choisi, en une phrase */
  readonly text = computed((): string => {
    const one = this.chosen();
    return one
      ? workOf(this.state.plan(), one, this.troubles()[this.rank()!]!)
      : "";
  });
  /** On l'a pris avec « Déplacer » */
  readonly held = computed(() => !!this.moving()?.held);
  readonly turns = computed(() => {
    const kind = this.chosen()?.kind;
    return kind === "portal" || kind === "turret";
  });

  /** Ce qu'on tient, ou ce qu'on pose, s'accroche à un mur : le doigt en vise le pied */
  readonly hangs = computed((): boolean => {
    const moving = this.moving();
    const kind = moving ? this.all()[moving.at]?.kind : this.brush();
    return !!kind && isHung(kind);
  });

  /** Tout ce que le déclencheur choisi peut commander : son étage, puis le plus près */
  readonly targets = computed((): readonly Mark[] => {
    const source = this.source();
    if (!source) {
      return [];
    }
    const { level = 0 } = source;
    const far = (one: Mark) =>
      1e3 * Math.abs(one.level - level) + gap(one, source);
    return this.everything()
      .filter(({ tip, linked }) => tip === "start" && linked !== null)
      .sort((a, b) => far(a) - far(b));
  });

  /** Celle que montre « Relier » */
  readonly aimed = computed((): Mark | null => {
    const all = this.targets();
    return this.linking() && all.length > 0
      ? all[((this.turnOf() % all.length) + all.length) % all.length]!
      : null;
  });

  count(kind: GadgetKind): number {
    return this.all().filter((one) => one.kind === kind).length;
  }

  /** Une seconde fois : on ne pose plus rien */
  take(kind: GadgetKind): void {
    this.brush.update((now) => (now === kind ? null : kind));
    this.state.choose(null);
  }

  /** Pose la pièce qu'on a prise, et la choisit ; refusée, on la garde en main */
  put(spot: Spot): void {
    const kind = this.brush();
    if (!kind) {
      return;
    }
    const { state } = this;
    const done = addGadget(
      state.plan(),
      state.lattice(),
      kind,
      this.under(spot),
    );
    if ("refused" in done) {
      state.say(GADGET_REFUSED[done.refused]);
    } else {
      this.brush.set(null);
      // (le refus d'avant n'a plus lieu d'être)
      state.say("");
      state.commit(done);
    }
  }

  /** Le médaillon le plus près de cet endroit ; nul s'il n'y en a pas tout près */
  near(spot: Spot): Mark | null {
    const [first] = this.marks()
      .filter((one) => one.here && gap(one, spot) < REACH)
      .sort((a, b) => gap(a, spot) - gap(b, spot));
    return first ?? null;
  }

  /** Un toucher : relie ou détache quand un déclencheur est choisi, sinon choisit */
  tap(mark: Mark): void {
    this.brush.set(null);
    if (this.source() && mark.linked !== null) {
      this.wire(mark);
    } else if (mark.kind === "lamp") {
      this.state.say("Choisissez d’abord le bouton qui la commande");
    } else {
      this.state.choose({ kind: "gadget", at: mark.at });
      this.tip.set(mark.tip);
    }
  }

  /** La cible d'après, ou d'avant */
  next(by: number): void {
    this.turnOf.update((at) => at + by);
  }

  /** Relie ou détache celle que montre « Relier » */
  toggle(): void {
    const mark = this.aimed();
    if (mark) {
      this.wire(mark);
    }
  }

  private wire({ kind, at }: Mark): void {
    const { state } = this;
    const from = this.source()!;
    const target: Target =
      kind === "lamp" ? { lamp: at } : { gadget: this.all()[at]!.id };
    const done = link(state.plan(), state.lattice(), from.id, target);
    if ("refused" in done) {
      state.say(GADGET_REFUSED[done.refused]);
    } else {
      state.commit({ plan: done.plan, picked: state.picked() });
    }
  }

  private hasWire(target: Target): boolean {
    const { state } = this;
    return isLinked(state.plan(), state.lattice(), this.source()!.id, target);
  }

  /** Prend celui qui est choisi, pour le poser ailleurs d'un toucher */
  lift(): void {
    const [at, one] = [this.rank(), this.chosen()];
    const place = one && this.tip() === "end" ? one.end : one;
    if (at !== null && place) {
      this.state.level.set(place.level ?? 0);
      const { x, z } = place;
      this.moving.set({ at, tip: this.tip(), spot: { x, z }, held: true });
    }
  }

  move({ at, tip }: Pick<Mark, "at" | "tip">, spot: Spot): void {
    this.moving.set({ at, tip, spot });
  }

  aim(spot: Spot): void {
    this.moving.update((now) => now && { ...now, spot });
  }

  /** Le lâche : là où il est, ou d'où il vient s'il n'y tient pas */
  drop(): void {
    const [moving, trial] = [this.moving(), this.trial()];
    this.moving.set(null);
    if (!moving || !trial) {
      return;
    }
    if (trial.refused) {
      this.state.say(GADGET_REFUSED[trial.refused]);
      return;
    }
    const { at, tip } = moving;
    this.state.commit({
      plan: withGadget(this.state.plan(), at, trial.gadget),
      picked: { kind: "gadget", at },
    });
    this.tip.set(tip);
  }

  /** Un quart de tour : par où l'on sort de ce bout */
  turn(): void {
    const at = this.rank();
    if (at !== null && this.turns() && !this.moving()) {
      const plan = turnGadget(this.state.plan(), at, this.tip());
      this.state.commit({ plan, picked: this.state.picked() });
    }
  }

  cancel(): void {
    this.moving.set(null);
  }

  /** Le sol à cet endroit ; en plein air, il peut être à un autre étage */
  private under({ x, z }: Spot): Where {
    const { state } = this;
    return { x, z, level: storeyOf(state.lattice(), { x, z }, state.level()) };
  }

  /** Un lustre a son médaillon à sa hauteur, plus haut dans un grand hall */
  private highAt(kind: GadgetKind, place: Place): number {
    return kind !== "lustre"
      ? highOf(kind)
      : hookAt(this.state.lattice(), place)?.tall === 2
        ? WHEEL.high
        : WHEEL.low;
  }

  /** Où flotte un médaillon, et s'il est à l'étage regardé */
  private stand(place: Place, up: number) {
    const { x, z, level = 0 } = place;
    const [lattice, view] = [this.state.lattice(), this.state.level()];
    const soil = level * STOREY + (lattice.stepAt(level, x, z) ?? 0);
    // (un plateau en plein air se voit aussi d'en bas)
    const here =
      level === view ||
      (view === 0 && storeyOf(lattice, place, view) === level);
    return { ...{ x, z, level, soil, here }, y: soil + up };
  }
}

const gap = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Le mécanisme, ou le groupe de lampes, à qui est ce médaillon */
const ownerOf = ({ kind, at }: Mark): string =>
  kind === "lamp" ? `lampe${at}` : `${at}`;
