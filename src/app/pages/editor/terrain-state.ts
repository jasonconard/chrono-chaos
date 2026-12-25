import { Injectable, computed, inject, signal } from "@angular/core";
import {
  type Blueprint,
  type Choice,
  type Fence,
  HIGHS,
  LANDS,
  type LandKind,
  type Mound,
  type Pool,
  type Ramp,
  type Rect,
  type Side,
} from "../../craft/blueprint";
import { unpacked } from "../../craft/mask";
import { POOL, reliefOf } from "../../craft/relief";
import {
  type Refusal,
  brushed,
  flattened,
  putLand,
  settleFence,
  settleMound,
  settlePool,
  settleRamp,
} from "../../craft/sculpt";
import type { Carried as Marks, Outline } from "../../render/marks";
import { EditorState, isLand } from "./editor-state";

type Spot = Readonly<{ x: number; z: number }>;
export type Radius = 1 | 2 | 3;
/** Ce qui se trace d'un geste, et se reprend */
type Shape = "mound" | "pit" | "ramp" | "pool" | "fence";
/** Ce qui se passe au doigt, case par case */
type Brush = "soften" | "paint" | "grass" | "flat";
export type LandTool = Shape | Brush;

/** Un morceau de terrain, et sa sorte */
type Piece =
  | { readonly kind: "mound"; readonly one: Mound }
  | { readonly kind: "ramp"; readonly one: Ramp }
  | { readonly kind: "pool"; readonly one: Pool }
  | { readonly kind: "fence"; readonly one: Fence };

/** Ce qu'on trace ou qu'on déplace, pas encore dans la carte */
interface Draft {
  readonly want: Piece;
  /** Son rang, s'il y est déjà */
  readonly but?: number;
  /** Ce qu'il devient quand le doigt est là */
  readonly follow: (spot: Spot) => Piece;
}

const GROUNDLESS =
  "Cette carte n’a pas de terrain : il n’y a rien à sculpter ici";
const REFUSED: Readonly<Record<Refusal, string>> = {
  edge: "Trop près du bord du terrain",
  hall: "Une salle est là",
  house: "Un bâtiment est là",
  flight: "Un escalier est là",
  cellar: "Il y a une cave dessous",
  narrow: "Trop petit : il faut au moins 2 m",
  full: "Il y en a déjà trop : retirez-en un",
};
const STEEP = "trop raide pour y monter";
const BRUSHES: readonly LandTool[] = ["soften", "paint", "grass", "flat"];
const isBrush = (tool: LandTool | null): tool is Brush =>
  !!tool && BRUSHES.includes(tool);
/** Ce que pose un simple toucher (cases) */
const READY: Readonly<Record<Shape, readonly [w: number, d: number]>> = {
  ...{ mound: [8, 8], pit: [6, 6], pool: [8, 6], ramp: [3, 4], fence: [6, 0] },
};
/** Les côtés, dans le sens des aiguilles */
const AROUND: readonly Side[] = ["n", "e", "s", "w"];
/** Le moindre morceau, et la largeur d'une rampe tracée d'un trait (cases) */
const LEAST = 2;
const LANE = 3;
/** Une pente se dit trop raide si autant de ses cases le sont */
const MANY = 0.3;
/** De quoi voir une clôture choisie : son épaisseur et sa hauteur (m) */
const RAILS = { thick: 0.3, high: 1.1 } as const;
/** Le tour du pinceau, en autant de points */
const ROUND = 28;

/** « 2 m », « 3,8 m » */
export const metres = (v: number) => `${Math.abs(v)} m`.replace(".", ",");

/** Les hauteurs d'un plateau, ou les profondeurs d'une fosse */
export const highsOf = (high: number): readonly Mound["high"][] =>
  high < 0 ? HIGHS.filter((v) => v < 0).reverse() : HIGHS.filter((v) => v > 0);

/** Sculpter le terrain : ce qu'on trace, ce qu'on reprend, et les pinceaux */
@Injectable()
export class TerrainState {
  private readonly state = inject(EditorState);

  readonly tool = signal<LandTool | null>(null);
  /** Les réglages des outils, gardés de l'un à l'autre */
  readonly high = signal<1 | 2 | 3 | 3.8>(2);
  readonly low = signal<1 | 2 | 3>(2);
  readonly deep = signal(false);
  readonly radius = signal<Radius>(2);
  /** 0 : le sol de l'horizon ; sinon 1 + son rang dans `ERAS` */
  readonly soil = signal(1);
  /** Le pinceau à herbes les arrache */
  readonly mowing = signal(false);

  /** Pourquoi il n'y a rien à sculpter ; vide : il y a un terrain */
  readonly off = computed(() => (this.state.plan().ground ? "" : GROUNDLESS));
  readonly brushing = computed(() => isBrush(this.tool()));

  private readonly draft = signal<Draft | null>(null);
  /** Le dernier point d'un trait de pinceau ; nul : on ne peint pas */
  private readonly stroke = signal<Spot | null>(null);
  private trail: Spot[] = [];
  /** Où est le doigt, la souris ou le viseur */
  readonly spot = signal<Spot | null>(null);
  readonly busy = computed(() => !!this.draft() || !!this.stroke());

  /** Le morceau de terrain choisi dans la carte */
  readonly piece = computed((): Piece | null => {
    const picked = this.state.picked();
    return picked && isLand(picked) ? pieceOf(this.state.plan(), picked) : null;
  });
  /** Ce qu'on trace, là où ça se poserait, et pourquoi pas */
  private readonly landed = computed(() => {
    const draft = this.draft();
    return draft && settle(this.state.plan(), draft.want, draft.but);
  });
  /** La carte avec ce qu'on trace ; nulle si rien ne change, ou si ça ne tient pas */
  readonly seen = computed((): Blueprint | null => {
    const [draft, landed] = [this.draft(), this.landed()];
    return draft && landed?.refusal === null
      ? put(this.state.plan(), landed.piece, draft.but)
      : null;
  });
  /** Ce que la bulle en dit */
  readonly word = computed((): string => {
    const landed = this.landed();
    if (!landed) {
      return "";
    }
    const { piece, refusal } = landed;
    if (refusal) {
      return REFUSED[refusal];
    }
    return piece.kind === "ramp" && isSteep(this.seen()!, piece.one)
      ? `Rampe ${STEEP} : allongez-la`
      : told(piece);
  });

  readonly name = computed(() => {
    const piece = this.piece();
    return piece ? named(piece) : "";
  });
  readonly about = computed(() => {
    const piece = this.piece();
    return piece ? sizeOf(piece) : "";
  });
  readonly ok = computed(() => this.landed()?.refusal === null);

  /** Sa boîte, ou le tour du pinceau */
  readonly marks = computed((): Marks | null => {
    const landed = this.landed();
    const piece = landed?.piece ?? this.piece();
    const [spot, plan] = [this.spot(), this.state.plan()];
    if (this.brushing() && spot && plan.ground) {
      return {
        outlines: [ringAt(plan, spot, this.radius())],
        ...{ ok: null, guide: null },
      };
    }
    return piece
      ? {
          outlines: [boxOf(this.seen() ?? plan, piece)],
          ...{ ok: landed?.refusal ? false : null, guide: null },
        }
      : null;
  });
  /** Ce qu'il couvre, pour la bulle et les poignées */
  readonly area = computed((): Rect | null => {
    const piece = this.landed()?.piece ?? this.piece();
    return piece && rectOf(piece);
  });

  /** Prend cet outil ; ce qu'on faisait s'arrête */
  use(tool: LandTool | null): void {
    this.cancel();
    this.tool.set(tool);
    this.spot.set(null);
    if (tool) {
      this.state.choose(null);
    }
  }

  // Tracer et peindre

  /** Le doigt se pose avec un outil en main ; faux : il n'y a rien à faire ici */
  begin(spot: Spot): boolean {
    const tool = this.tool();
    if (!tool || this.off()) {
      return false;
    }
    const grows = tool === "fence" || (tool === "grass" && !this.mowing());
    if (grows && this.state.isFull()) {
      return false;
    }
    this.state.choose(null);
    this.spot.set(spot);
    if (isBrush(tool)) {
      this.trail = [spot];
      this.stroke.set(spot);
      this.dab(tool, spot, spot);
    } else {
      const follow = (to: Spot) => this.drawn(tool, spot, to);
      this.draft.set({ want: follow(spot), follow });
    }
    return true;
  }

  /** Décolle ce qui est choisi, tenu par ce point */
  lift(from: Spot): void {
    const [piece, picked] = [this.piece(), this.state.picked()];
    if (piece && picked) {
      this.spot.set(from);
      this.draft.set({
        want: piece,
        but: picked.at,
        follow: ({ x, z }) =>
          shifted(piece, Math.round(x - from.x), Math.round(z - from.z)),
      });
    }
  }

  /** Tire un côté de `by` cases depuis le début du geste */
  pull(side: Side, by: number): void {
    this.hold((piece) => stretched(piece, side, by));
  }

  /** Règle sa hauteur en la tirant, avant de lâcher */
  hoist(high: Mound["high"]): void {
    this.hold((piece) =>
      piece.kind === "mound"
        ? { ...piece, one: { ...piece.one, high } }
        : piece,
    );
  }

  /** Le doigt avance */
  aim(spot: Spot): void {
    const [tool, last] = [this.tool(), this.stroke()];
    this.spot.set(spot);
    if (last && isBrush(tool)) {
      this.trail.push(spot);
      this.stroke.set(spot);
      this.dab(tool, last, spot);
      return;
    }
    this.draft.update((one) => one && { ...one, want: one.follow(spot) });
  }

  /** Le doigt se lève. Vrai : c'est posé ; refusé, la raison s'affiche */
  put(): boolean {
    if (this.stroke()) {
      this.finish();
      return true;
    }
    const [draft, landed, seen] = [this.draft(), this.landed(), this.seen()];
    this.draft.set(null);
    if (!draft || !landed) {
      return false;
    }
    if (!seen) {
      this.state.say(REFUSED[landed.refusal!]);
      return false;
    }
    const { kind, one } = landed.piece;
    const plan = this.state.plan();
    const old = draft.but === undefined ? null : plan[LANDS[kind]]![draft.but]!;
    if (!old || !isSame(old, one)) {
      const at = draft.but ?? plan[LANDS[kind]]?.length ?? 0;
      this.state.commit({ plan: seen, picked: { kind, at } });
    }
    return true;
  }

  /** Tout revient comme avant ce geste */
  cancel(): void {
    this.draft.set(null);
    if (this.stroke()) {
      this.stroke.set(null);
      this.state.release();
    }
  }

  /** Un simple toucher : choisit, lâche, ou pose une taille toute faite */
  touch(spot: Spot, pick: Choice | null): void {
    const [tool, { state }] = [this.tool(), this];
    if (isBrush(tool)) {
      if (this.begin(spot)) {
        this.finish();
        this.spot.set(null);
      }
    } else if (pick) {
      state.choose(pick);
    } else if (state.picked()) {
      state.choose(null);
    } else if (tool && this.begin(spot)) {
      const want = ready(this.drawn(tool, spot, spot), tool, spot);
      this.draft.set({ want, follow: () => want });
      this.put();
    }
  }

  // Changer ce qui est choisi

  /** Un plateau plus haut, une fosse plus profonde */
  raise(high: Mound["high"]): void {
    this.change((piece) =>
      piece.kind === "mound"
        ? { ...piece, one: { ...piece.one, high } }
        : piece,
    );
  }

  deepen(deep: boolean): void {
    this.change((piece) => {
      if (piece.kind !== "pool") {
        return piece;
      }
      const { x, z, w, d } = piece.one;
      return {
        kind: "pool",
        one: { ...{ x, z, w, d }, ...(deep ? { deep } : {}) },
      };
    });
  }

  /** Un quart de tour sur place ; une rampe change aussi de sens */
  turn(): void {
    const plan = this.state.plan();
    this.change(turned);
    if (this.piece()?.kind === "ramp" && plan === this.state.plan()) {
      this.state.say("Elle tient à ce bord : éloignez-la pour la tourner");
    }
  }

  /** Un mètre de plus ou de moins ; s'il n'y a pas la place d'un côté, de l'autre */
  grow(size: "w" | "d", by: 1 | -1): void {
    const sides: readonly Side[] = size === "w" ? ["e", "w"] : ["s", "n"];
    const [piece, picked] = [this.piece(), this.state.picked()];
    const plan = this.state.plan();
    const side = sides.find((one) => {
      const want = piece && stretched(piece, one, by);
      return want && !settle(plan, want, picked!.at).refusal;
    });
    this.change((one) => stretched(one, side ?? sides[0]!, by));
  }

  /** Le même, à côté : à l'est d'abord */
  copy(): void {
    const [piece, { state }] = [this.piece(), this];
    if (!piece) {
      return;
    }
    const plan = state.plan();
    const { w, d } = rectOf(piece);
    const beside = [
      ...([[w + 1, 0] as const, [0, d + 1]] as const),
      ...([[-w - 1, 0] as const, [0, -d - 1]] as const),
    ].map(([dx, dz]) => ({ want: shifted(piece, dx, dz) }));
    const tries = beside.map(({ want }) => settle(plan, want));
    const free = tries.find(
      ({ piece: one, refusal }, k) =>
        refusal === null && isSame(one.one, beside[k]!.want.one),
    );
    if (!free) {
      state.say("Pas de place à côté");
      return;
    }
    const at = plan[LANDS[piece.kind]]!.length;
    const picked: Choice = { kind: piece.kind, at };
    state.commit({ plan: put(plan, free.piece), picked });
  }

  private change(edit: (piece: Piece) => Piece): void {
    const [piece, picked, { state }] = [
      ...([this.piece(), this.state.picked(), this] as const),
    ];
    if (!piece || !picked) {
      return;
    }
    const plan = state.plan();
    const { piece: next, refusal } = settle(plan, edit(piece), picked.at);
    if (refusal) {
      state.say(REFUSED[refusal]);
    } else if (!isSame(next.one, piece.one)) {
      state.commit({ plan: put(plan, next, picked.at), picked });
    }
  }

  private hold(edit: (piece: Piece) => Piece): void {
    const [piece, picked] = [this.piece(), this.state.picked()];
    if (piece && picked) {
      const want = edit(piece);
      this.draft.set({ want, but: picked.at, follow: () => want });
    }
  }

  private drawn(tool: Shape, from: Spot, to: Spot): Piece {
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    const flat = Math.abs(dx) >= Math.abs(dz);
    if (tool === "fence") {
      const [x, z] = [Math.round(from.x), Math.round(from.z)];
      const [low, high] = flat
        ? [Math.min(x, Math.round(to.x)), Math.max(x, Math.round(to.x))]
        : [Math.min(z, Math.round(to.z)), Math.max(z, Math.round(to.z))];
      const long = Math.max(1, high - low);
      return {
        kind: "fence",
        one: flat
          ? { x: low, z, along: "x", long }
          : { x, z: low, along: "z", long },
      };
    }
    // (une rampe se trace d'un trait : elle est assez large pour deux)
    const wide = tool === "ramp" ? LANE : LEAST;
    const [x, w] = spread(from.x, to.x, tool === "ramp" && flat ? LEAST : wide);
    const [z, d] = spread(
      from.z,
      to.z,
      tool === "ramp" && !flat ? LEAST : wide,
    );
    const rect = { x, z, w, d };
    switch (tool) {
      case "mound":
        return { kind: "mound", one: { ...rect, high: this.high() } };
      case "pit":
        return { kind: "mound", one: { ...rect, high: -this.low() as -1 } };
      case "pool":
        return {
          kind: "pool",
          one: { ...rect, ...(this.deep() ? { deep: true } : {}) },
        };
      case "ramp":
        return {
          kind: "ramp",
          one: {
            ...rect,
            to: flat ? (dx < 0 ? "w" : "e") : dz < 0 ? "n" : "s",
          },
        };
    }
  }

  private dab(tool: Brush, from: Spot, to: Spot): void {
    const radius = this.radius();
    this.state.sketch((plan) => {
      switch (tool) {
        case "soften":
          return brushed(plan, "soft", from, to, radius, 1);
        case "paint":
          return brushed(plan, "paint", from, to, radius, this.soil());
        case "grass":
          return brushed(
            ...([plan, "grass", from, to, radius] as const),
            this.mowing() ? 0 : 1,
          );
        case "flat":
          return flattened(plan, from, to, radius);
      }
    });
  }

  /** Tout le trait n'est qu'une étape à défaire */
  private finish(): void {
    this.stroke.set(null);
    this.state.settle();
    if (this.tool() === "soften" && this.leaves()) {
      this.state.say(`Cette pente reste ${STEEP} : repassez plus large`);
    }
  }

  /** Une bonne part de ce qu'on vient d'adoucir est encore trop raide */
  private leaves(): boolean {
    const plan = this.state.plan();
    const { x, z, w, d } = plan.ground!;
    const [soft, relief] = [unpacked(plan.soft, w * d), reliefOf(plan)];
    const radius = this.radius();
    let [all, steep] = [0, 0];
    soft.forEach((on, k) => {
      const [i, j] = [x + (k % w), z + Math.floor(k / w)];
      const near = (at: Spot) =>
        Math.hypot(at.x - i - 0.5, at.z - j - 0.5) < radius + 0.5;
      if (on && this.trail.some(near)) {
        all++;
        steep += relief.steep(i, j) ? 1 : 0;
      }
    });
    return steep > all * MANY;
  }
}

const pieceOf = (
  plan: Blueprint,
  { kind, at }: { readonly kind: LandKind; readonly at: number },
): Piece | null => {
  const one = plan[LANDS[kind]]?.[at];
  return one ? ({ kind, one } as Piece) : null;
};

/** Où ce morceau se pose vraiment, et pourquoi pas */
function settle(
  plan: Blueprint,
  piece: Piece,
  but?: number,
): { readonly piece: Piece; readonly refusal: Refusal | null } {
  switch (piece.kind) {
    case "mound": {
      const { mound: one, refusal } = settleMound(plan, piece.one, but);
      return { piece: { kind: "mound", one }, refusal };
    }
    case "ramp": {
      const { ramp: one, refusal } = settleRamp(plan, piece.one, but);
      return { piece: { kind: "ramp", one }, refusal };
    }
    case "pool": {
      const { pool: one, refusal } = settlePool(plan, piece.one, but);
      return { piece: { kind: "pool", one }, refusal };
    }
    case "fence": {
      const { fence: one, refusal } = settleFence(plan, piece.one, but);
      return { piece: { kind: "fence", one }, refusal };
    }
  }
}

/** La carte avec ce morceau, à la place du rang `but` s'il y était */
const put = (plan: Blueprint, { kind, one }: Piece, but?: number): Blueprint =>
  putLand(plan, kind, one, but);

const rectOf = ({ kind, one }: Piece): Rect =>
  kind === "fence"
    ? {
        ...{ x: one.x, z: one.z },
        w: one.along === "x" ? one.long : 0,
        d: one.along === "z" ? one.long : 0,
      }
    : one;

const withOne = (piece: Piece, change: Partial<Rect & Ramp & Fence>): Piece =>
  ({ ...piece, one: { ...piece.one, ...change } }) as Piece;

const shifted = (piece: Piece, dx: number, dz: number): Piece =>
  withOne(piece, { x: piece.one.x + dx, z: piece.one.z + dz });

/** (jamais moins d'une case : la pose dit que c'est trop petit) */
function stretched(piece: Piece, side: Side, by: number): Piece {
  const { x, z, w, d } = rectOf(piece);
  const across = side === "w" || side === "e";
  const long = Math.max(1, (across ? w : d) + by);
  const back = side === "w" || side === "n" ? (across ? w : d) - long : 0;
  const from = across ? { x: x + back } : { z: z + back };
  if (piece.kind === "fence") {
    return (piece.one.along === "x") === across
      ? withOne(piece, { ...from, long })
      : piece;
  }
  return withOne(piece, { ...from, ...(across ? { w: long } : { d: long }) });
}

function turned(piece: Piece): Piece {
  const { x, z, w, d } = rectOf(piece);
  const [cx, cz] = [x + w / 2, z + d / 2];
  const from = { x: Math.round(cx - d / 2), z: Math.round(cz - w / 2) };
  if (piece.kind === "fence") {
    const along = piece.one.along === "x" ? "z" : "x";
    return withOne(piece, { ...from, along });
  }
  return withOne(piece, {
    ...{ ...from, w: d, d: w },
    ...(piece.kind === "ramp"
      ? { to: AROUND[(AROUND.indexOf(piece.one.to) + 1) % 4]! }
      : {}),
  });
}

/** Les cases d'un trait, le long d'un axe : au moins `least`, autour de lui */
function spread(from: number, to: number, least: number): [number, number] {
  const [low, high] = [
    Math.floor(Math.min(from, to)),
    Math.ceil(Math.max(from, to)),
  ];
  const lack = Math.max(0, least - (high - low));
  return [low - Math.floor(lack / 2), high - low + lack];
}

/** Sa taille toute faite, autour de ce point */
function ready(piece: Piece, tool: Shape, { x, z }: Spot): Piece {
  const [w, d] = READY[tool];
  const from = { x: Math.round(x - w / 2), z: Math.round(z - d / 2) };
  return withOne(
    piece,
    tool === "fence" ? { ...from, long: w } : { ...from, w, d },
  );
}

const isSame = (a: object, b: object): boolean =>
  JSON.stringify(Object.entries(a).sort()) ===
  JSON.stringify(Object.entries(b).sort());

const named = (piece: Piece): string =>
  piece.kind === "mound"
    ? piece.one.high < 0
      ? "Fosse"
      : piece.one.high > 0
        ? "Plateau"
        : "Sol plat"
    : { ramp: "Rampe", pool: "Bassin", fence: "Clôture" }[piece.kind];

const sizeOf = (piece: Piece): string =>
  piece.kind === "fence"
    ? `${piece.one.long} m`
    : `${piece.one.w} × ${piece.one.d} m`;

function told(piece: Piece): string {
  const [name, size] = [named(piece), sizeOf(piece)];
  return piece.kind === "mound" && piece.one.high !== 0
    ? `${name} de ${metres(piece.one.high)}, ${size}`
    : piece.kind === "pool" && piece.one.deep
      ? `Bassin profond : on s’y noie, ${size}`
      : `${name}, ${size}`;
}

const isSteep = (plan: Blueprint, { x, z, w, d }: Rect): boolean =>
  reliefOf(plan).steep(Math.floor(x + w / 2), Math.floor(z + d / 2));

function boxOf(plan: Blueprint, piece: Piece): Outline {
  const { x, z, w, d } = rectOf(piece);
  const more = piece.kind === "fence" ? RAILS.thick / 2 : 0;
  const [x0, z0] = [x - (w ? 0 : more), z - (d ? 0 : more)];
  const [x1, z1] = [x + w + (w ? 0 : more), z + d + (d ? 0 : more)];
  const [low, high] = reliefOf(plan).range(x0, z0, x1, z1);
  const tall =
    piece.kind === "mound"
      ? [Math.min(0, piece.one.high), Math.max(0, piece.one.high)]
      : piece.kind === "fence"
        ? [low, high + RAILS.high]
        : piece.kind === "pool"
          ? [low, high + (piece.one.deep ? POOL.deep : POOL.shallow)]
          : [low, high];
  return {
    floor: [
      ...([
        [x0, z0],
        [x1, z0],
      ] as const),
      ...([
        [x1, z1],
        [x0, z1],
      ] as const),
    ],
    ...{ low: tall[0]!, high: tall[1]! },
  };
}

function ringAt(plan: Blueprint, { x, z }: Spot, radius: Radius): Outline {
  const y = reliefOf(plan).heightAt(x, z);
  return {
    floor: Array.from({ length: ROUND }, (_, k) => {
      const angle = (2 * Math.PI * k) / ROUND;
      return [x + radius * Math.cos(angle), z + radius * Math.sin(angle)];
    }),
    ...{ low: y, high: y },
  };
}
