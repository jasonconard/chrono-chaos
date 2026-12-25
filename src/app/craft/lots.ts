import type { PropSpot } from "../sim/props";
import type { Rect, Thing, Where } from "./blueprint";
import { moved } from "./contents";
import type { Lattice } from "./lattice";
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
  readonly props: readonly PropSpot[];
  readonly refused: ThingRefusal | null;
  /** Les cases qu'il prend */
  readonly rect: Rect;
}

/** Le plus de choses à casser dans une carte : read.ts refuse au-delà */
export const MOST_PROPS = 500;
/** Jusqu'où il cherche un mur ou une place autour du doigt (cases) */
const REACH = 2;
/** Un dos sans mur, et un objet laissé de côté, valent bien ce détour (cases) */
const [BARE, LEFT] = [4, 0.5];

/** Le lot après chaque quart de tour, dans le sens des aiguilles */
const spins = new WeakMap<Lot, readonly Stamp[]>();
function spinsOf(lot: Lot): readonly Stamp[] {
  let all = spins.get(lot);
  if (!all) {
    const { w, d, things, props } = lot;
    const first: Stamp = {
      ...{ w, d, things, props, halls: [], spawns: [], arms: [] },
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

/** Ce qui s'accroche a-t-il un mur plein derrière lui ? */
function hangs(lattice: Lattice, thing: Thing): boolean {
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
    }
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
  const { level } = at;
  const { things = [], props = [] } = lattice.plan;
  const home = lattice.cell(level, Math.floor(at.x), Math.floor(at.z))?.hall;
  const sides = quarters === null ? [0, 1, 2, 3] : [((quarters % 4) + 4) % 4];
  const places = sides
    .flatMap((side) => {
      const stamp = spinsOf(lot)[side]!;
      const { w, d } = stamp;
      const [x, z] = [Math.round(at.x - w / 2), Math.round(at.z - d / 2)];
      return Array.from({ length: (2 * REACH + 1) ** 2 }, (_, k) => {
        const [i, j] = [
          x + (k % (2 * REACH + 1)) - REACH,
          z + Math.floor(k / (2 * REACH + 1)) - REACH,
        ];
        const rect: Rect = { x: i, z: j, w, d };
        const far = Math.hypot(i + w / 2 - at.x, j + d / 2 - at.z);
        const bare = lot.outside ? 0 : 1 - backed(lattice, rect, level, side);
        return { stamp, rect, far, cost: far + BARE * bare };
      });
    })
    .sort((a, b) => a.cost - b.cost);
  const build = ({ stamp, rect }: (typeof places)[number]) =>
    moved(stamp, (i, j) => [i + rect.x, j + rect.z], level);
  let best: (LotSettled & { readonly cost: number }) | null = null;
  let first: (LotSettled & { readonly far: number }) | null = null;
  for (const place of places) {
    if (best && place.cost >= best.cost) {
      break;
    }
    const { rect, far } = place;
    const { things: all = [], props: broken = [] } = build(place);
    const held = all.filter((one) => !fastened(one) || hangs(lattice, one));
    const refused = refusal(lattice, rect, level, held, home);
    const settled = { things: held, props: broken, refused, rect };
    if (refused === null) {
      const cost = place.cost + LEFT * (all.length - held.length);
      best = !best || cost < best.cost ? { ...settled, cost } : best;
    } else if (!first || far < first.far) {
      first = { ...settled, things: all, far };
    }
  }
  const { things: own, props: broken, refused, rect } = (best ?? first)!;
  const full =
    things.length + own.length > MOST_THINGS ||
    props.length + broken.length > MOST_PROPS;
  return {
    ...{ things: own, props: broken, rect },
    refused: refused ?? (full ? "full" : null),
  };
}
