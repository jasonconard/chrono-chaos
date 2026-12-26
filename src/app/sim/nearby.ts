import type { Block } from "./room";

/** Côté d'une case (m), et marge autour : un corps, plus ce qu'il parcourt en un pas */
const CELL = 2;
const MARGIN = 1;
/** En dessous, tout parcourir coûte moins cher */
const FEW = 40;

const grids = new WeakMap<readonly Block[], Map<number, readonly Block[]>>();

/**
 * Les blocs qu'un corps en (x, z) peut toucher, dans leur ordre d'origine. Chaque case est
 * calculée à la première visite, puis gardée : une arène ne change jamais ses blocs.
 */
export function nearby(
  blocks: readonly Block[],
  x: number,
  z: number,
): readonly Block[] {
  if (blocks.length <= FEW) {
    return blocks;
  }
  let grid = grids.get(blocks);
  if (!grid) {
    grids.set(blocks, (grid = new Map()));
  }
  const i = Math.floor(x / CELL);
  const k = Math.floor(z / CELL);
  const key = i * 4096 + k;
  let cell = grid.get(key);
  if (!cell) {
    const [left, back] = [i * CELL - MARGIN, k * CELL - MARGIN];
    const size = CELL + 2 * MARGIN;
    cell = blocks.filter((block) => {
      // (ce qui bouge compte partout où il passe)
      const { min, max } = block.sweep ?? block;
      return (
        max[0] > left &&
        min[0] < left + size &&
        max[2] > back &&
        min[2] < back + size
      );
    });
    grid.set(key, cell);
  }
  return cell;
}
