import type { Blueprint, Place, Rect, Thing, Where } from "./blueprint";
import { houseVolume } from "./house-list";
import type { Lattice } from "./lattice";
import { objectOf } from "./objects";
import { type Relief, isUpper, reliefOf } from "./relief";
import type { Box } from "./shapes";
import { placed } from "./thing-box";

/** Ce qui prend de la place au-dessus du sol : d'où à où, en étages */
interface Built extends Rect {
  readonly level?: number;
  readonly tall?: number;
}

/**
 * L'étage du sol nu de cette case : 1 sur un plateau d'un étage, 0 ailleurs ; nul sous une
 * salle, sous un bâtiment ou hors du terrain. Comme `Lattice.homeAt`, sans refaire la grille.
 */
export function earthIn(
  plan: Blueprint,
): (i: number, j: number) => 0 | 1 | null {
  const { ground, halls, houses = [] } = plan;
  const relief = reliefOf(plan);
  const built: readonly Built[] = [...halls, ...houses.map(houseVolume)];
  const has = ({ x, z, w, d }: Rect, i: number, j: number) =>
    i >= x && j >= z && i < x + w && j < z + d;
  return (i, j) => {
    if (!ground || !has(ground, i, j)) {
      return null;
    }
    const level = isUpper(relief, i, j) ? 1 : 0;
    const taken = built.some(({ level: low = 0, tall = 1, ...rect }) => {
      return level >= low && level < low + tall && has(rect, i, j);
    });
    return taken ? null : level;
  };
}

/** De combien le sol nu monte ou descend sous ce point du rez-de-chaussée ; ailleurs, zéro */
export function landIn(plan: Blueprint): (at: Place) => number {
  const relief = reliefOf(plan);
  if (relief.flat) {
    return () => 0;
  }
  const earth = earthIn(plan);
  return ({ x, z, level = 0 }) =>
    level === 0 && earth(Math.floor(x), Math.floor(z)) === 0
      ? relief.heightAt(x, z)
      : 0;
}

/** Le sol qu'on vise : au rez-de-chaussée, un plateau d'un étage est le sol du premier */
export function atop(lattice: Lattice, at: Where): Where {
  const [i, j] = [Math.floor(at.x), Math.floor(at.z)];
  return at.level === 0 &&
    isUpper(lattice.relief, i, j) &&
    lattice.homeAt(0, i, j) === null
    ? { ...at, level: 1 }
    : at;
}

/** La hauteur de plus de la moitié du terrain : zéro, ou un plateau qui couvre la carte */
export function mainLand({ plan, relief }: Lattice): number {
  const { ground } = plan;
  if (!ground || relief.flat) {
    return 0;
  }
  const { x, z, w, d } = ground;
  const tally = new Map<number, number>();
  for (let k = 0; k < w * d; k++) {
    const [i, j] = [x + (k % w) + 0.5, z + Math.floor(k / w) + 0.5];
    const y = relief.heightAt(i, j);
    tally.set(y, (tally.get(y) ?? 0) + 1);
  }
  const most = [...tally].find(([, count]) => 2 * count > w * d);
  return most?.[0] ?? 0;
}

/** Un bord posé juste sur une ligne ne touche pas la case d'après (m) */
const TINY = 0.002;

/** Le sol sous cet objet, au plus bas : en pente, il s'enfonce un peu au lieu de flotter */
export function footing(relief: Relief, thing: Thing): number {
  const spec = objectOf(thing.piece);
  if (relief.flat || !spec) {
    return 0;
  }
  return groundUnder(relief, placed(spec.box, thing))[0];
}

/** Le sol sous cette boîte, au plus bas et au plus haut ; un bord qu'elle frôle ne compte pas */
export const groundUnder = (
  relief: Relief,
  [x0, , z0, x1, , z1]: Box,
): readonly [low: number, high: number] =>
  relief.range(x0 + TINY, z0 + TINY, x1 - TINY, z1 - TINY);
