import { ALLEY_ROWS } from "./objects-alley";

/**
 * Les objets que contient le kit de Bourbon Alley. La même liste que
 * design/kit/alley-pieces.mjs, qui sert à le fabriquer : tools/craft-check.mjs les compare.
 */
export const ALLEY_PIECES: readonly string[] = Object.values(ALLEY_ROWS)
  .flat()
  .map(([id]) => `alley/${id}`);
