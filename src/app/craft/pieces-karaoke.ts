import { KARAOKE_ROWS } from "./objects-karaoke";

/**
 * Les objets que contient le kit de Karaoké-chō. La même liste que
 * design/kit/karaoke-pieces.mjs, qui sert à le fabriquer : tools/craft-check.mjs les compare.
 */
export const KARAOKE_PIECES: readonly string[] = Object.values(KARAOKE_ROWS)
  .flat()
  .map(([id]) => `karaoke/${id}`);
