import type { Rect, Thing, Where } from "./blueprint";
import { moved, round } from "./contents";
import { atop } from "./earth";
import { GROUND, type Lattice } from "./lattice";
import type { Lot } from "./lot-list";
import { objectOf } from "./objects";
import { type ThingRefusal, blockedBy, footless } from "./obstacles";
import { backs } from "./pans";
import { MOST_THINGS } from "./settle-thing";
import { SHAPES } from "./shapes";
import { type Stamp, turned } from "./stamp";
import { sideOf, spun } from "./thing-box";

export { LOTS, type Lot, lotOf } from "./lot-list";

/** Un lot à sa place dans la carte ; refusé, il est montré sous le doigt */
export interface LotSettled {
  readonly things: readonly Thing[];
  readonly refused: ThingRefusal | null;
  /** Les cases qu'il prend */
  readonly rect: Rect;
}

/** Jusqu'où il cherche un mur ou une place autour du doigt (cases) */
const REACH = 2;
/** Un dos sans mur, et un objet laissé de côté, valent bien ce détour (cases) */
const [BARE, LEFT] = [4, 0.5];

/** Un de ses meubles se met dos au mur : au milieu d'une salle, on verrait son dos */
export const leans = ({ things, island }: Lot): boolean =>
  !island &&
  things.some(
    (thing) =>
      fastened(thing) ||
      (!!SHAPES[thing.piece] && !!objectOf(thing.piece)!.leans),
  );

/** Le lot après chaque quart de tour, dans le sens des aiguilles */
const spins = new WeakMap<Lot, readonly Stamp[]>();
function spinsOf(lot: Lot): readonly Stamp[] {
  let all = spins.get(lot);
  if (!all) {
    const { w, d, things } = lot;
    const first: Stamp = {
      ...{ w, d, things, halls: [], spawns: [], arms: [] },
    };
    const next = turned(first);
    const half = turned(next);
    spins.set(lot, (all = [first, next, half, turned(half)]));
  }
  return all;
}

/** Ce qui est derrière lui, d'un bout à l'autre : 1 pour un mur plein, 0 pour rien */
function backed(
  lattice: Lattice,
  { x, z, w, d }: Rect,
  level: number,
  quarters: number,
): number {
  const across = quarters % 2 === 0;
  const long = across ? w : d;
  let sum = 0;
  for (let k = 0; k < long; k++) {
    const { kind } = across
      ? lattice.edge(level, "x", x + k, quarters === 0 ? z : z + d)
      : lattice.edge(level, "z", quarters === 3 ? x : x + w, z + k);
    sum +=
      kind === "wall" ? 1 : kind === "window" || kind === "glass" ? 0.5 : 0;
  }
  return sum / long;
}

/** A-t-il un mur plein derrière lui, sur toute sa hauteur ? */
export function hangs(lattice: Lattice, thing: Thing): boolean {
  const { box, back = "n" } = objectOf(thing.piece)!;
  const { x, z, y = 0, turn = 0, level = 0, scale = 1 } = thing;
  const [x0, y0, z0, x1, y1, z1] = spun(box, turn, scale);
  const side = sideOf(back, turn);
  const across = side === "n" || side === "s";
  const face = { n: z + z0, s: z + z1, w: x + x0, e: x + x1 }[side];
  return backs(
    ...([lattice, level, { side, face }] as const),
    across ? [x + x0, x + x1] : [z + z0, z + z1],
    [y + y0, y + y1],
  );
}

const fastened = ({ piece }: Thing) => {
  const { hold, back } = objectOf(piece)!;
  return hold === "wall" || (hold === "ceiling" && back !== undefined);
};

/** Pourquoi il ne tient pas là ; nul s'il y tient */
function refusal(
  lattice: Lattice,
  { x, z, w, d }: Rect,
  level: number,
  things: readonly Thing[],
  home: number | undefined,
): ThingRefusal | null {
  for (let j = z; j < z + d; j++) {
    for (let i = x; i < x + w; i++) {
      const cell = lattice.cell(level, i, j);
      if (!cell || home === undefined) {
        return "outside";
      }
      if (cell.hall !== home) {
        return "wall";
      }
      if (home === GROUND && lattice.relief.hostile(i, j)) {
        return "outside";
      }
    }
  }
  const [low, high] = lattice.relief.range(x, z, x + w, z + d);
  if (home === GROUND && low !== high) {
    return "uneven";
  }
  for (const thing of things) {
    const why = SHAPES[thing.piece]
      ? blockedBy(lattice, thing, new Set())
      : fastened(thing)
        ? null
        : footless(lattice, thing);
    if (why) {
      return why;
    }
  }
  return null;
}

/** Ce lot à cette place exacte : son coin nord-ouest, et ses quarts de tour */
export function lotAt(
  lattice: Lattice,
  lot: Lot,
  { x, z, level }: Where,
  quarters: number,
  home = lattice.cell(level, x, z)?.hall,
): LotSettled {
  const stamp = spinsOf(lot)[quarters]!;
  const { w, d } = stamp;
  const rect = { x, z, w, d };
  const { things: flat = [] } = moved(stamp, (i, j) => [i + x, j + z], level);
  // (sur un plateau ou dans une fosse, il en prend la hauteur)
  const up = level === 0 && home === GROUND ? lattice.relief.heightAt(x, z) : 0;
  const things = up
    ? flat.map((one) => ({ ...one, y: round((one.y ?? 0) + up) }))
    : flat;
  const held = things.filter((one) => !fastened(one) || hangs(lattice, one));
  const refused = refusal(lattice, rect, level, held, home);
  // (refusé, on le montre entier)
  return { things: refused ? things : held, refused, rect };
}

/**
 * Pose un lot d'un coup, au plus près du doigt, qui tient son milieu : le dos au mur s'il y
 * en a un tout près. `quarters` : quarts de tour dans le sens des aiguilles, comme les
 * salles ; nul, l'aimant choisit. Ce qui s'accroche et n'a pas de mur est laissé de côté.
 */
export function settleLot(
  lattice: Lattice,
  lot: Lot,
  at: Where,
  quarters: number | null,
): LotSettled {
  // (un plateau d'un étage est le sol du premier)
  const { level } = atop(lattice, at);
  const home = lattice.cell(level, Math.floor(at.x), Math.floor(at.z))?.hall;
  const sides = quarters === null ? [0, 1, 2, 3] : [((quarters % 4) + 4) % 4];
  const wide = 2 * REACH + 1;
  const bare = leans(lot) ? BARE : 0;
  const places = sides
    .flatMap((side) => {
      const { w, d } = spinsOf(lot)[side]!;
      return Array.from({ length: wide ** 2 }, (_, k) => {
        const x = Math.round(at.x - w / 2) + (k % wide) - REACH;
        const z = Math.round(at.z - d / 2) + Math.floor(k / wide) - REACH;
        const far = Math.hypot(x + w / 2 - at.x, z + d / 2 - at.z);
        const open = 1 - backed(lattice, { x, z, w, d }, level, side);
        return { side, x, z, far, cost: far + bare * open };
      });
    })
    .sort((a, b) => a.cost - b.cost);
  let best: { readonly made: LotSettled; readonly cost: number } | null = null;
  let first: { readonly made: LotSettled; readonly far: number } | null = null;
  for (const { side, x, z, far, cost } of places) {
    if (best && cost >= best.cost) {
      break;
    }
    const made = lotAt(lattice, lot, { x, z, level }, side, home);
    if (made.refused === null) {
      const left = lot.things.length - made.things.length;
      const total = cost + LEFT * left;
      best = !best || total < best.cost ? { made, cost: total } : best;
    } else if (!first || far < first.far) {
      first = { made, far };
    }
  }
  const { made } = (best ?? first)!;
  const { things = [] } = lattice.plan;
  const full = things.length + made.things.length > MOST_THINGS;
  return full ? { ...made, refused: made.refused ?? "full" } : made;
}
