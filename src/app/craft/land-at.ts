import { surfaceAt } from "../sim/collide";
import type { Blueprint, Choice, LandKind, Rect } from "./blueprint";
import type { Ray, Spot } from "./pick";
import { type Relief, reliefOf } from "./relief";

/** Ce que le doigt touche du terrain, et ce qu'il y reprendrait */
export interface Landed {
  readonly spot: Spot;
  /** Sa hauteur : le sol, un point de son flanc, ou la surface de l'eau (m) */
  readonly y: number;
  readonly pick: (Choice & { readonly kind: LandKind }) | null;
}

type Cell = readonly [i: number, j: number];

/** Juste derrière la face touchée (m) */
const BEHIND = 1e-3;
/** Une clôture se touche à cette distance, et jusqu'à cette hauteur (m) */
const [NEAR, TALL] = [0.35, 1.1];

/** La hauteur de l'eau de cette case, tout en bas s'il n'y en a pas */
function waterOf(relief: Relief, [i, j]: Cell): number {
  const deep = relief.depth(i, j);
  return deep > 0 ? relief.heightAt(i + 0.5, j + 0.5) + deep : -Infinity;
}

/** Où ce regard entre dans le sol, en suivant les cases ; `last` : celle d'où il vient */
function hitOn(
  relief: Relief,
  { from, way }: Ray,
): { readonly t: number; readonly cell: Cell; readonly last: Cell } | null {
  const at = (t: number, k: 0 | 1 | 2) => from[k] + t * way[k];
  const end = (relief.low - from[1]) / way[1] + 1e-6;
  let t = Math.max(0, (relief.high - from[1]) / way[1]);
  let last: Cell | null = null;
  while (t <= end) {
    // (juste après la ligne : dans la case où l'on entre)
    const next = (k: 0 | 2) => Math.floor(at(t, k) + Math.sign(way[k]) * 1e-9);
    const cell: Cell = [next(0), next(2)];
    const [i, j] = cell;
    const land = {
      ...({ look: "sand", min: [i, 0, j], max: [i + 1, 0, j + 1] } as const),
      corners: relief.cornersOf(i, j),
    };
    const water = waterOf(relief, cell);
    const over = (s: number) =>
      at(s, 1) - Math.max(water, surfaceAt(land, at(s, 0), at(s, 2)));
    const leaves = (k: 0 | 2, low: number) =>
      way[k] === 0 ? Infinity : (low + (way[k] > 0 ? 1 : 0) - from[k]) / way[k];
    const out = Math.max(t, Math.min(leaves(0, i), leaves(2, j), end));
    // Le sol change de pente sur la diagonale, et là où il passe sous l'eau
    const slant = (i + j + 1 - from[0] - from[2]) / (way[0] + way[2]);
    const wet = (water - from[1]) / way[1];
    let [a, high] = [t, over(t)];
    if (high <= 0) {
      return { t, cell, last: last ?? cell };
    }
    for (const b of [slant, wet, out]
      .filter((s) => s > t && s <= out)
      .sort((one, two) => one - two)) {
      const low = over(b);
      if (low <= 0) {
        return { t: a + ((b - a) * high) / (high - low), cell, last: cell };
      }
      [a, high] = [b, low];
    }
    if (out >= end) {
      return null;
    }
    [t, last] = [out, cell];
  }
  return null;
}

const holds = ({ x, z, w, d }: Rect, i: number, j: number): boolean =>
  i >= x && j >= z && i < x + w && j < z + d;

/** Le dernier morceau posé sur cette case : l'eau creuse les rampes, qui coupent les plateaux */
function pieceAt(plan: Blueprint, [i, j]: Cell): Landed["pick"] {
  const { pools = [], ramps = [], mounds = [] } = plan;
  for (const [kind, list] of [
    ["pool", pools],
    ["ramp", ramps],
    ["mound", mounds],
  ] as const) {
    let at = list.length - 1;
    while (at >= 0 && !holds(list[at]!, i, j)) {
      at--;
    }
    if (at >= 0) {
      return kind === "mound" && mounds[at]!.high === 0 ? null : { kind, at };
    }
  }
  return null;
}

/** La clôture que ce regard traverse avant ce point, ou qui en est tout près */
function fenceAt(
  { fences = [] }: Blueprint,
  relief: Relief,
  { from, way }: Ray,
  hit: number,
): number | null {
  let [best, nearest]: [number | null, number] = [null, Infinity];
  fences.forEach(({ x, z, along, long }, at) => {
    const [a, b] = along === "x" ? ([0, 2] as const) : ([2, 0] as const);
    const [start, line] = along === "x" ? [x, z] : [z, x];
    const faces = (t: number): boolean => {
      const run = from[a] + t * way[a];
      return run >= start - NEAR && run <= start + long + NEAR;
    };
    const t = way[b] === 0 ? Infinity : (line - from[b]) / way[b];
    const foot = relief.heightAt(from[0] + t * way[0], from[2] + t * way[2]);
    const crossed =
      t >= 0 && t <= hit && faces(t) && from[1] + t * way[1] < foot + TALL;
    const beside =
      faces(hit) && Math.abs(from[b] + hit * way[b] - line) <= NEAR;
    const far = crossed ? t : beside ? hit : Infinity;
    if (far < Infinity && far <= nearest) {
      [best, nearest] = [at, far];
    }
  });
  return best;
}

/**
 * Le terrain touché par ce regard : le point du sol, et la dernière chose posée là, qu'on
 * reprendrait. Nul hors du terrain, ou si le regard monte.
 */
export function landAt(plan: Blueprint, ray: Ray): Landed | null {
  const { from, way } = ray;
  const { ground } = plan;
  if (!ground || way[1] >= 0) {
    return null;
  }
  const relief = reliefOf(plan);
  const hit = hitOn(relief, ray);
  if (!hit || !holds(ground, ...hit.cell)) {
    return null;
  }
  const { t, cell, last } = hit;
  const at = (k: 0 | 2) => from[k] + t * way[k] + Math.sign(way[k]) * BEHIND;
  const fence = fenceAt(plan, relief, ray, t);
  return {
    ...{ spot: { x: at(0), z: at(2) }, y: from[1] + t * way[1] },
    pick:
      fence !== null
        ? { kind: "fence", at: fence }
        : // (le flanc d'une fosse est au bord du sol d'à côté : c'est elle qu'on reprend)
          (pieceAt(plan, cell) ?? pieceAt(plan, last)),
  };
}
