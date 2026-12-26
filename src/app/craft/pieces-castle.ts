import { CASTLE_ROWS } from "./objects-castle";

/**
 * Les objets que contient le kit du château. La même liste que design/kit/castle-pieces.mjs,
 * qui sert à le fabriquer : tools/craft-check.mjs les compare.
 */
export const CASTLE_PIECES: readonly string[] = Object.values(CASTLE_ROWS)
  .flat()
  .map(([id]) => `castle/${id}`);
