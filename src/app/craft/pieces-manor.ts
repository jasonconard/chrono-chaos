import { VILLA_ROWS } from "./objects-manor";

/**
 * Les objets que contient le kit de la villa. La même liste que design/kit/manor-pieces.mjs,
 * qui sert à le fabriquer : tools/craft-check.mjs les compare.
 */
export const VILLA_PIECES: readonly string[] = Object.values(VILLA_ROWS)
  .flat()
  .map(([id]) => `manor/${id}`);
