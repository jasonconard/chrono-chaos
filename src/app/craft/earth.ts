import type { Blueprint, Rect } from "./blueprint";
import { houseVolume } from "./house-list";
import { isUpper, reliefOf } from "./relief";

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
