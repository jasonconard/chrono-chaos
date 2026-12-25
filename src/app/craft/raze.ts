import {
  HIGHS,
  type Blueprint,
  type Mound,
  type Pool,
  type Ramp,
  type Rect,
} from "./blueprint";
import { MOST_LAND } from "./conflicts";
import { crosses } from "./lattice";
import { RIM } from "./relief";

/** Des cases du terrain, dans l'ordre : 1 là où l'on passe */
export type Cells = Uint8Array;

/** Chaque case de ce rectangle, sauf au bord du terrain (comme dans relief.ts) */
function eachIn(
  ground: Rect,
  { x, z, w, d }: Rect,
  visit: (at: number) => void,
): void {
  const [i0, j0] = [Math.max(x, ground.x + RIM), Math.max(z, ground.z + RIM)];
  const i1 = Math.min(x + w, ground.x + ground.w - RIM);
  const j1 = Math.min(z + d, ground.z + ground.d - RIM);
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      visit((j - ground.z) * ground.w + i - ground.x);
    }
  }
}

function isHit(ground: Rect, area: Rect, hits: Cells): boolean {
  let hit = false;
  eachIn(ground, area, (at) => (hit ||= hits[at] === 1));
  return hit;
}

/** Des rectangles qui couvrent ces cases, sans se recouvrir ; `flat` : rangée par rangée */
function strips({ x, z, w, d }: Rect, cells: Cells, flat: boolean): Rect[] {
  const left = cells.slice();
  const [long, deep] = flat ? [w, d] : [d, w];
  const at = (a: number, b: number) => (flat ? b * w + a : a * w + b);
  const isWhole = (from: number, to: number, row: number) => {
    for (let a = from; a < to; a++) {
      if (!left[at(a, row)]) {
        return false;
      }
    }
    return true;
  };
  const found: Rect[] = [];
  for (let b = 0; b < deep; b++) {
    for (let a = 0; a < long; a++) {
      if (!left[at(a, b)]) {
        continue;
      }
      let [to, end] = [a + 1, b + 1];
      while (to < long && left[at(to, b)]) {
        to++;
      }
      while (end < deep && isWhole(a, to, end)) {
        end++;
      }
      for (let row = b; row < end; row++) {
        for (let k = a; k < to; k++) {
          left[at(k, row)] = 0;
        }
      }
      found.push(
        flat
          ? { x: x + a, z: z + b, w: to - a, d: end - b }
          : { x: x + b, z: z + a, w: end - b, d: to - a },
      );
    }
  }
  return found;
}

/** Ces cases en rectangles : en rangées ou en colonnes, selon ce qui en fait le moins */
function tiled(ground: Rect, cells: Cells): readonly Rect[] {
  const rows = strips(ground, cells, true);
  const columns = strips(ground, cells, false);
  return columns.length < rows.length ? columns : rows;
}

/** Le sol de chaque case, d'après ces seuls plateaux */
function heightsOf(ground: Rect, mounds: readonly Mound[]): Float64Array {
  const heights = new Float64Array(ground.w * ground.d);
  for (const { high, ...area } of mounds) {
    eachIn(ground, area, (at) => (heights[at] = high));
  }
  return heights;
}

const isSame = (a: Mound, b: Mound | undefined): boolean =>
  !!b &&
  (["x", "z", "w", "d", "high"] as const).every((key) => a[key] === b[key]);

/**
 * Ces plateaux, le sol remis à zéro là où l'on passe. Ceux qu'on touche se resserrent sur
 * ce qui s'en voit, ou s'en vont ; un trou dans l'un d'eux est un morceau de sol à zéro,
 * et tous les trous sont redécoupés ensemble : leur nombre ne grossit pas.
 */
export function razedMounds(
  ground: Rect,
  mounds: readonly Mound[],
  hits: Cells,
): readonly Mound[] {
  const touched = mounds.map((one) => isHit(ground, one, hits));
  if (!touched.includes(true)) {
    return mounds;
  }
  const owners = new Int16Array(ground.w * ground.d).fill(-1);
  mounds.forEach((one, k) => eachIn(ground, one, (at) => (owners[at] = k)));
  const wanted = heightsOf(ground, mounds).map((y, at) => (hits[at] ? 0 : y));
  const kept = mounds.flatMap((one, k): Mound[] => {
    if (one.high === 0 || !touched[k]) {
      return one.high === 0 ? [] : [one];
    }
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    eachIn(ground, one, (at) => {
      if (owners[at] === k && !hits[at]) {
        const [i, j] = [at % ground.w, Math.floor(at / ground.w)];
        [x0, x1] = [Math.min(x0, i), Math.max(x1, i + 1)];
        [z0, z1] = [Math.min(z0, j), Math.max(z1, j + 1)];
      }
    });
    const seen = { x: ground.x + x0, z: ground.z + z0, w: x1 - x0, d: z1 - z0 };
    return x1 > x0 ? [{ ...one, ...seen }] : [];
  });
  const under = heightsOf(ground, kept);
  const holes = Uint8Array.from(wanted, (y, at) => (y === under[at] ? 0 : 1));
  let next: readonly Mound[] = [
    ...kept,
    ...tiled(ground, holes).map((rect): Mound => ({ ...rect, high: 0 })),
  ];
  if (next.length > MOST_LAND.mound) {
    // (trop de trous : ce qui reste, hauteur par hauteur)
    next = HIGHS.filter((high) => high !== 0).flatMap((high) =>
      tiled(
        ground,
        Uint8Array.from(wanted, (y) => (y === high ? 1 : 0)),
      ).map((rect): Mound => ({ ...rect, high })),
    );
  }
  const same =
    next.length === mounds.length &&
    next.every((one, k) => isSame(one, mounds[k]));
  return same || next.length > MOST_LAND.mound ? mounds : next;
}

/** Une rampe, avec la rangée de cases d'avant son pied et celle d'après son bout */
const reachOf = ({ x, z, w, d, to }: Ramp): Rect =>
  to === "n" || to === "s"
    ? { x, w, z: z - 1, d: d + 2 }
    : { z, d, x: x - 1, w: w + 2 };

/** Ces rampes, sans celles qu'on touche, ni celles que ce changement laisse sans pente */
export function razedRamps(
  ground: Rect,
  ramps: readonly Ramp[],
  hits: Cells,
  before: readonly Mound[],
  after: readonly Mound[],
): readonly Ramp[] {
  const kept = ramps.filter((one) => !isHit(ground, one, hits));
  const [old, now] = [heightsOf(ground, before), heightsOf(ground, after)];
  /** Tout est à la même hauteur, d'un bout à l'autre : elle ne fait plus rien */
  const isIdle = (heights: Float64Array, area: Rect): boolean => {
    let [low, high] = [Infinity, -Infinity];
    eachIn(ground, area, (at) => {
      low = Math.min(low, heights[at]!);
      high = Math.max(high, heights[at]!);
    });
    return low === high;
  };
  const left = kept.filter((one) => {
    const area = reachOf(one);
    const alone = !kept.some((other) => other !== one && crosses(area, other));
    return !(alone && isIdle(now, area) && !isIdle(old, area));
  });
  return left.length === ramps.length ? ramps : left;
}

/** Deux bassins l'un contre l'autre */
const adjoins = (a: Rect, b: Rect): boolean =>
  crosses({ ...a, x: a.x - 1, w: a.w + 2 }, b) ||
  crosses({ ...a, z: a.z - 1, d: a.d + 2 }, b);

/**
 * Ces bassins, coupés là où l'on passe ; ce qui reste garde son niveau. Un bassin à cheval
 * sur deux hauteurs ne se coupe pas : il s'en va entier.
 */
export function razedPools(
  ground: Rect,
  { mounds = [], ramps = [], pools = [] }: Partial<Blueprint>,
  hits: Cells,
): readonly Pool[] {
  const touched = pools.filter((one) => isHit(ground, one, hits));
  if (touched.length === 0) {
    return pools;
  }
  const heights = heightsOf(ground, mounds);
  ramps.forEach((one) => eachIn(ground, one, (at) => (heights[at] = NaN)));
  /** Le sol où chacun est creusé, et sa profondeur ; nul : à cheval, ou dans un autre */
  const sorts = new Map<Pool, string | null>();
  for (const pool of pools) {
    const under = new Set<number>();
    eachIn(ground, pool, (at) => {
      under.add(heights[at]!);
      heights[at] = NaN;
    });
    const [y] = under;
    const plain = under.size === 1 && !Number.isNaN(y);
    sorts.set(pool, plain ? `${y} ${!!pool.deep}` : null);
  }
  const left = new Set(pools);
  const cut: Pool[] = [];
  for (const first of touched) {
    if (!left.delete(first) || sorts.get(first) === null) {
      continue;
    }
    // (d'un seul tenant avec ses voisins de même niveau : on les redécoupe ensemble)
    const lake = new Set([first]);
    for (const one of lake) {
      for (const other of left) {
        if (sorts.get(other) === sorts.get(first) && adjoins(one, other)) {
          lake.add(other);
          left.delete(other);
        }
      }
    }
    const wet = new Uint8Array(hits.length);
    lake.forEach((one) =>
      eachIn(ground, one, (at) => (wet[at] = hits[at] ? 0 : 1)),
    );
    const { deep } = first;
    cut.push(
      ...tiled(ground, wet).map((rect) => ({ ...rect, ...(deep && { deep }) })),
    );
  }
  // (trop de morceaux : ce qu'on touche s'en va entier)
  return left.size + cut.length > MOST_LAND.pool
    ? [...left]
    : [...left, ...cut];
}
