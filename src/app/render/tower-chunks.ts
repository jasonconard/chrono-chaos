/**
 * Le décor de la tour, en dix-huit morceaux : six par étage. Ces calculs servent au
 * rendu (tower-view.ts), à l'outil qui prévoit ce qu'on voit d'où (tools/tower-blocks.mjs)
 * et à Blender (design/tower/tower.py, qui fait le même découpage).
 */
const HIGH = 3.6;
const EAST = 7;
const NORTH = -6.5;
export const CHUNKS = 18;

/** Le morceau où se trouve ce point */
export function chunkOf(x: number, y: number, z: number): number {
  const floor = Math.min(2, Math.max(0, Math.floor((y + 0.39) / HIGH)));
  const column = x < -EAST ? 0 : x > EAST ? 2 : 1;
  return floor * 6 + (z < NORTH ? 0 : 3) + column;
}

/** Des cases d'un mètre, étage par étage : sight.json dit ce qu'on voit de chacune */
export const SIGHT = {
  ...{ floors: [0, 3.6, 7.2], wide: 40, deep: 30, x0: -20, z0: -15 },
} as const;

/** La case de cet œil ; -1 hors de la tour */
export function sightOf(x: number, y: number, z: number): number {
  const { wide, deep, x0, z0, floors } = SIGHT;
  const [i, j] = [Math.floor(x - x0), Math.floor(z - z0)];
  const f = Math.floor(y / HIGH);
  const inside = i >= 0 && i < wide && j >= 0 && j < deep;
  return inside && f >= 0 && f < floors.length ? (f * deep + j) * wide + i : -1;
}
