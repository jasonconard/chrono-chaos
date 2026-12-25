import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import { type House, STOREY } from "./blueprint";
import { houseRect, housed } from "./house-list";

/** Ce qu'il y a entre deux cases : rien, de quoi laisser passer un peu, ou un mur */
export const [OPEN, HOLE, SHUT] = [1, 2, 3] as const;
export type Seam = typeof OPEN | typeof HOLE | typeof SHUT;

/** À hauteur d'homme, on passe par une porte ou une fenêtre ; plus haut, non (m) */
const [MAN, LINTEL] = [1.7, 3.1];
/** Une église n'a pas de plafond à 3,8 m : on cherche un peu au-dessus (m) */
const OVER = 4.3;

const clear = (
  blocks: readonly Block[],
  [x, y, z]: readonly [number, number, number],
  way: 0 | 1 | 2,
  far: number,
): boolean => {
  const [dx, dy, dz] = [0, 1, 2].map((k) => (k === way ? 1 : 0));
  return !castRay({ x, y, z, dx: dx!, dy: dy!, dz: dz! }, blocks, [], far);
};

const known = new WeakMap<House, Map<string, Seam>>();

/**
 * Ce que les murs d'un bâtiment laissent passer au nord (0), à l'ouest (1) ou au-dessus (2)
 * d'une case ; ils ne suivent pas la grille, on les cherche d'un milieu de case à l'autre.
 */
function seamIn(
  house: House,
  side: 0 | 1 | 2,
  i: number,
  j: number,
  level: number,
): Seam {
  const rect = houseRect(house);
  if (
    level < (house.level ?? 0) ||
    i < rect.x ||
    i > rect.x + rect.w ||
    j < rect.z ||
    j > rect.z + rect.d
  ) {
    return OPEN;
  }
  let seams = known.get(house);
  if (!seams) {
    known.set(house, (seams = new Map()));
  }
  const key = `${side},${i},${j},${level}`;
  let seam = seams.get(key);
  if (seam === undefined) {
    const { blocks } = housed(house);
    const [x, z] = [i + 0.5, j + 0.5];
    const floor = level * STOREY;
    if (side === 2) {
      const open = clear(blocks, [x, floor + MAN, z], 1, OVER - MAN);
      seam = open ? OPEN : SHUT;
    } else {
      const from = (high: number) =>
        [
          x - (side === 1 ? 1 : 0),
          floor + high,
          z - (side === 0 ? 1 : 0),
        ] as const;
      const way = side === 0 ? 2 : 0;
      seam = !clear(blocks, from(MAN), way, 1)
        ? SHUT
        : clear(blocks, from(LINTEL), way, 1)
          ? OPEN
          : HOLE;
    }
    seams.set(key, seam);
  }
  return seam;
}

/** Le même, pour tous les bâtiments de la carte : c'est le plus fermé qui compte */
export const seamAt = (
  houses: readonly House[],
  ...at: readonly [side: 0 | 1 | 2, i: number, j: number, level: number]
): Seam =>
  houses.reduce<Seam>((most, house) => {
    const seam = seamIn(house, ...at);
    return seam > most ? seam : most;
  }, OPEN);
