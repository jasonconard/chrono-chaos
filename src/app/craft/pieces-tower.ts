import { TOWER_ROWS } from "./objects-tower";

/**
 * Les objets que contient le kit de la tour. La même liste que design/kit/tower-pieces.mjs,
 * qui sert à le fabriquer : tools/craft-check.mjs les compare.
 */
export const TOWER_PIECES: readonly string[] = Object.values(TOWER_ROWS)
  .flat()
  .map(([id]) => `tower/${id}`);
