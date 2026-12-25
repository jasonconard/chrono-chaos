import { BODY } from "../sim/collide";
import {
  type Blueprint,
  type Fence,
  LANDS,
  type LandKind,
  type Mound,
  type Pool,
  type Ramp,
  type Rect,
} from "./blueprint";
import { type Conflict, MOST_LAND, clashOf, stepsAt } from "./conflicts";
import { houseRect } from "./house-list";
import { crosses } from "./lattice";
import { RIM, type Relief, isUpper, reliefOf } from "./relief";
import { reshape } from "./reshape";

export { brushed, flattened } from "./brush";
export { landAt } from "./land-at";

/**
 * Pourquoi un morceau de terrain ne va pas là ; `edge` : hors du terrain ou sur son bord,
 * `narrow` : moins de deux mètres, `full` : la carte n'en garde pas davantage
 */
export type Refusal = Conflict | "edge" | "narrow" | "full";

interface Pieces {
  readonly mound: Mound;
  readonly ramp: Ramp;
  readonly pool: Pool;
  readonly fence: Fence;
}

/** Un plateau, une rampe et un bassin font au moins cela de côté (cases) */
const LEAST = 2;
/** Jusqu'où une rampe cherche un bord (cases), et ce qui en est un (m) */
const [REACH, CLIFF] = [3, 0.6];
/** La longueur d'une rampe, pour un mètre de haut */
const EASE = 2;

/** Le terrain sans le mètre du bord */
const fieldOf = ({ x, z, w, d }: Rect): Rect => ({
  ...{ x: x + RIM, z: z + RIM, w: w - 2 * RIM, d: d - 2 * RIM },
});
const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

/** Ses bords sur la grille, au plus près */
const squared = <T extends Rect>({ x, z, w, d, ...more }: T): T =>
  ({
    ...{ ...more, x: Math.round(x), z: Math.round(z) },
    w: Math.round(x + w) - Math.round(x),
    d: Math.round(z + d) - Math.round(z),
  }) as unknown as T;

/** Ce qu'il en reste dans le terrain ; nul : rien */
function cut<T extends Rect>(field: Rect, rect: T): T | null {
  const [x, z] = [Math.max(rect.x, field.x), Math.max(rect.z, field.z)];
  const w = Math.min(rect.x + rect.w, field.x + field.w) - x;
  const d = Math.min(rect.z + rect.d, field.z + field.d) - z;
  return w > 0 && d > 0 ? { ...rect, ...{ x, z, w, d } } : null;
}

/** Le ramène tout entier dans le terrain, à sa taille : pour déplacer ou copier */
export function pushedIn<T extends Rect>(
  { ground }: Pick<Blueprint, "ground">,
  rect: T,
): T {
  if (!ground) {
    return rect;
  }
  const { x, z, w, d } = fieldOf(ground);
  return {
    ...rect,
    x: clamp(rect.x, x, Math.max(x, x + w - rect.w)),
    z: clamp(rect.z, z, Math.max(z, z + d - rect.d)),
  };
}

/** La carte avec ce morceau, sans que rien ne suive ; `but` : à la place de celui-là */
function withLand<K extends LandKind>(
  plan: Blueprint,
  kind: K,
  piece: Pieces[K],
  but?: number,
): Blueprint {
  const list = (plan[LANDS[kind]] ?? []) as readonly Pieces[K][];
  return {
    ...plan,
    [LANDS[kind]]:
      but === undefined
        ? [...list, piece]
        : list.map((one, k) => (k === but ? piece : one)),
  };
}

/** Objets et points suivent le sol ; une clôture n'y change rien */
const followed = (
  plan: Blueprint,
  next: Blueprint,
  kind: LandKind,
): Blueprint =>
  kind === "fence" ? next : reshape(plan, { [LANDS[kind]]: next[LANDS[kind]] });

/** Pose ce morceau, ou change celui de rang `but` ; objets et points suivent le sol */
export function putLand<K extends LandKind>(
  plan: Blueprint,
  kind: K,
  piece: Pieces[K],
  but?: number,
): Blueprint {
  return followed(plan, withLand(plan, kind, piece, but), kind);
}

/** Retire ce morceau ; refusé s'il porte quelque chose */
export function dropLand(
  plan: Blueprint,
  { kind, at }: { readonly kind: LandKind; readonly at: number },
): { plan: Blueprint; refusal: Conflict | null } {
  const list: readonly unknown[] = plan[LANDS[kind]] ?? [];
  const next: Blueprint = {
    ...plan,
    [LANDS[kind]]: list.filter((_, k) => k !== at),
  };
  const refusal = clashOf(plan, next);
  return { plan: refusal ? plan : followed(plan, next, kind), refusal };
}

/** Il n'y a plus de place dans la liste */
const isFull = (plan: Blueprint, kind: LandKind, but?: number): boolean =>
  but === undefined && (plan[LANDS[kind]]?.length ?? 0) >= MOST_LAND[kind];

/** Un rectangle ramené dans le terrain, et ce qui ne va pas avant même de regarder dessous */
function settle<K extends "mound" | "ramp" | "pool">(
  plan: Blueprint,
  kind: K,
  want: Pieces[K],
  but?: number,
): { piece: Pieces[K]; refusal: Refusal | null } {
  const rect = squared(want);
  const old = but === undefined ? undefined : plan[LANDS[kind]]?.[but];
  // (à la même taille, on le déplace : le bord le pousse au lieu de le couper)
  const same = !!old && old.w === rect.w && old.d === rect.d;
  const piece =
    plan.ground &&
    cut(fieldOf(plan.ground), same ? pushedIn(plan, rect) : rect);
  const small = ({ w, d }: Rect) => w < LEAST || d < LEAST;
  if (!piece) {
    return { piece: rect, refusal: "edge" };
  }
  return {
    piece,
    refusal:
      small(rect) && !same
        ? "narrow"
        : small(piece) && !same
          ? "edge"
          : isFull(plan, kind, but)
            ? "full"
            : null,
  };
}

/**
 * Le rectangle où ce plateau (ou cette fosse) se posera, ou pourquoi il ne peut pas ;
 * `but` : le rang de celui qu'on reprend.
 */
export function settleMound(
  plan: Blueprint,
  want: Mound,
  but?: number,
): { mound: Mound; refusal: Refusal | null } {
  const { piece: mound, refusal } = settle(plan, "mound", want, but);
  return {
    mound,
    refusal: refusal ?? clashOf(plan, withLand(plan, "mound", mound, but)),
  };
}

/** Le rectangle où ce bassin se posera, ou pourquoi il ne peut pas */
export function settlePool(
  plan: Blueprint,
  want: Pool,
  but?: number,
): { pool: Pool; refusal: Refusal | null } {
  const { piece: pool, refusal } = settle(plan, "pool", want, but);
  return {
    pool,
    refusal: refusal ?? clashOf(plan, withLand(plan, "pool", pool, but)),
  };
}

/** Un rectangle vu dans un sens : d'où à où il va, et sa largeur en travers */
interface Run {
  readonly from: number;
  readonly to: number;
  readonly low: number;
  readonly high: number;
}
const runOf = (axis: "x" | "z", { x, z, w, d }: Rect): Run =>
  axis === "x"
    ? { from: x, to: x + w, low: z, high: z + d }
    : { from: z, to: z + d, low: x, high: x + w };
const rectOf = (axis: "x" | "z", { from, to, low, high }: Run): Rect =>
  axis === "x"
    ? { x: from, z: low, w: to - from, d: high - low }
    : { x: low, z: from, w: high - low, d: to - from };

/** La valeur la plus courante */
function common(values: readonly number[]): { value: number; count: number } {
  const tally = new Map<number, number>();
  values.forEach((v) => tally.set(v, (tally.get(v) ?? 0) + 1));
  const [value, count] = [...tally].reduce(
    (a, b) => (b[1] > a[1] ? b : a),
    [0, 0],
  );
  return { value, count };
}
const range = (from: number, to: number): number[] =>
  Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);

/** Un bord franc du terrain, le long d'une ligne de la grille */
interface Cliff {
  readonly axis: "x" | "z";
  readonly line: number;
  /** Les cases en face desquelles il a la même hauteur */
  readonly low: number;
  readonly high: number;
}

/** Le bord que cette rampe vise : au plus près d'un de ses bouts */
function cliffNear(relief: Relief, field: Rect, want: Ramp): Cliff | null {
  let [best, least]: [Cliff | null, number] = [null, Infinity];
  for (const axis of ["x", "z"] as const) {
    const run = runOf(axis, want);
    const all = runOf(axis, field);
    const across = want.to === "n" || want.to === "s" ? "z" : "x";
    /** De combien le sol monte en passant cette ligne, au dixième */
    const jump = (line: number, k: number): number => {
      const [, ne, sw, se] =
        axis === "x"
          ? relief.cornersOf(line - 1, k)
          : relief.cornersOf(k, line - 1);
      const [nw, up, down] =
        axis === "x" ? relief.cornersOf(line, k) : relief.cornersOf(k, line);
      const other = axis === "x" ? down : up;
      const near = axis === "x" ? ne : sw;
      return Math.round((nw + other - near - se) * 5) / 10;
    };
    const first = Math.max(all.from, run.from - REACH);
    for (let line = first; line <= all.to && line <= run.to + REACH; line++) {
      const jumps = range(run.low, run.high).map((k) => jump(line, k));
      const { value, count } = common(
        jumps.filter((v) => Math.abs(v) >= CLIFF),
      );
      if (count * 2 < jumps.length || count === 0) {
        continue;
      }
      const far = Math.max(0, run.from - line, line - run.to);
      const end = Math.min(
        ...[run.from, run.to].map((v) => Math.abs(line - v)),
      );
      const cost =
        4 * far + end - count / jumps.length + (axis === across ? 0 : 0.5);
      if (cost >= least) {
        continue;
      }
      // (jusqu'où il garde cette hauteur, de part et d'autre)
      let low = run.low + jumps.indexOf(value);
      let high = low + 1;
      while (low > all.low && jump(line, low - 1) === value) {
        low--;
      }
      while (high < all.high && jump(line, high) === value) {
        high++;
      }
      [best, least] = [{ axis, line, low, high }, cost];
    }
  }
  return best;
}

/** Les rampes qui mènent à ce bord, de la meilleure à la plus courte ; vide : trop raides */
function toCliff(
  relief: Relief,
  field: Rect,
  want: Ramp,
  { axis, line, low, high }: Cliff,
): readonly Ramp[] {
  const [run, all] = [runOf(axis, want), runOf(axis, field)];
  // (du côté du bord où est la plus grande part du tracé)
  const before = line - run.from >= run.to - line;
  const wide = Math.min(run.high - run.low, high - low);
  const from = clamp(run.low, low, high - wide);
  const height = (at: number) =>
    common(
      range(from, from + wide).map((k) =>
        axis === "x"
          ? relief.heightAt(at + 0.5, k + 0.5)
          : relief.heightAt(k + 0.5, at + 0.5),
      ),
    ).value;
  const top = height(before ? line : line - 1);
  const rise = (long: number) =>
    Math.abs(top - height(before ? line - long - 1 : line + long));
  const most = before ? line - all.from : all.to - line;
  const traced = Math.max(LEAST, before ? line - run.from : run.to - line);
  let long = traced;
  while (long < most && long < EASE * rise(long)) {
    long++;
  }
  long = Math.min(long, most);
  return range(Math.min(traced, long), long + 1)
    .reverse()
    .filter((one) => rise(one) <= one * (one === traced ? BODY.steep : 1))
    .map((one) => ({
      ...rectOf(axis, {
        ...{ low: from, high: from + wide },
        ...(before
          ? { from: line - one, to: line }
          : { from: line, to: line + one }),
      }),
      to: axis === "x" ? (before ? "e" : "w") : before ? "s" : "n",
    }));
}

/**
 * Où cette rampe se posera, ou pourquoi elle ne peut pas. Près du bord d'un plateau ou
 * d'une fosse, elle s'y colle, tournée vers lui, deux fois plus longue que haute ; plus
 * courte s'il manque de place, plus longue si on l'a tracée ainsi.
 */
export function settleRamp(
  plan: Blueprint,
  want: Ramp,
  but?: number,
): { ramp: Ramp; refusal: Refusal | null } {
  const { piece, refusal } = settle(plan, "ramp", want, but);
  if (!plan.ground || refusal === "full" || !crosses(piece, plan.ground)) {
    return { ramp: piece, refusal };
  }
  // (sans elle : elle ne se colle pas à elle-même)
  const ramps = plan.ramps?.filter((_, k) => k !== but);
  const relief = reliefOf({ ...plan, ramps });
  const field = fieldOf(plan.ground);
  const cliff = cliffNear(relief, field, piece);
  if (!cliff) {
    return {
      ramp: piece,
      refusal: refusal ?? clashOf(plan, withLand(plan, "ramp", piece, but)),
    };
  }
  const tried = toCliff(relief, field, piece, cliff);
  let first: { ramp: Ramp; refusal: Refusal } | null = null;
  for (const ramp of tried) {
    const small = Math.min(ramp.w, ramp.d) < LEAST;
    const why = small
      ? "narrow"
      : clashOf(plan, withLand(plan, "ramp", ramp, but));
    if (!why) {
      return { ramp, refusal: null };
    }
    first ??= { ramp, refusal: why };
  }
  return first ?? { ramp: piece, refusal: "edge" };
}

/** Où cette clôture se posera, sur la grille, ou pourquoi elle ne peut pas */
export function settleFence(
  plan: Blueprint,
  want: Fence,
  but?: number,
): { fence: Fence; refusal: Refusal | null } {
  const { along } = want;
  const [a, b] = along === "x" ? (["x", "z"] as const) : (["z", "x"] as const);
  const from = Math.round(want[a]);
  const long = Math.round(want[a] + want.long) - from;
  const line = Math.round(want[b]);
  const fence: Fence = { ...want, [a]: from, [b]: line, long };
  const { ground } = plan;
  if (!ground) {
    return { fence, refusal: "edge" };
  }
  const [size, deep] = [ground.w, ground.d];
  const [first, last] = [ground[a], ground[a] + (along === "x" ? size : deep)];
  const [low, high] = [ground[b], ground[b] + (along === "x" ? deep : size)];
  const old = but === undefined ? undefined : plan.fences?.[but];
  const same = old?.along === along && old.long === long;
  const start = same
    ? clamp(from, first, Math.max(first, last - long))
    : Math.max(from, first);
  const end = Math.min(last, start + (same ? long : from + long - start));
  const across = same ? clamp(line, low + RIM, high - RIM) : line;
  // (un nombre qui n'en est pas un n'est nulle part)
  if (!(end > start && across >= low + RIM && across <= high - RIM)) {
    return { fence, refusal: long < 1 ? "narrow" : "edge" };
  }
  const kept: Fence = { ...want, [a]: start, [b]: across, long: end - start };
  return {
    fence: kept,
    refusal: isFull(plan, "fence", but) ? "full" : barred(plan, kept),
  };
}

/** Ce que cette clôture traverserait */
function barred(plan: Blueprint, { x, z, along, long }: Fence) {
  const { halls, houses = [], flights = [] } = plan;
  const relief = reliefOf(plan);
  const homes = houses.map(houseRect);
  let found: Conflict | null = null;
  for (let k = 0; k < long; k++) {
    // (les deux cases qu'elle sépare)
    const sides = [0, -1].map((by): Rect => ({
      x: along === "x" ? x + k : x + by,
      z: along === "x" ? z + by : z + k,
      ...{ w: 1, d: 1 },
    }));
    const level = isUpper(relief, sides[0]!.x, sides[0]!.z) ? 1 : 0;
    const steps = flights.flatMap((one) => stepsAt(one, level));
    const through = (rect: Rect) => sides.every((one) => crosses(one, rect));
    found ??= halls.some(
      (hall) =>
        (hall.level ?? 0) === level && sides.some((one) => crosses(one, hall)),
    )
      ? "hall"
      : homes.some(through)
        ? "house"
        : steps.some(through)
          ? "flight"
          : null;
  }
  return found;
}
