import { PLANET_ROWS } from "./objects-planet";

/**
 * Les objets que contient le kit de la Planète K. La même liste que
 * design/kit/planet-pieces.mjs, qui sert à le fabriquer : tools/craft-check.mjs les compare.
 */
export const PLANET_PIECES: readonly string[] = Object.values(PLANET_ROWS)
  .flat()
  .map(([id]) => `planet/${id}`);
