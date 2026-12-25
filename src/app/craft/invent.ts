import { createRng } from "../sim/rng";
import { type Blueprint, ERAS, type Era } from "./blueprint";
import { fillPoints } from "./auto";

export const SHAPES = [
  "duel",
  "arena",
  "street",
  "building",
  "valley",
] as const;
export type Shape = (typeof SHAPES)[number];
/** Le grand côté du terrain (m) */
export const EXTENTS = [20, 40, 60, 80] as const;

/** Ce qu'on demande au hasard */
export interface Wish {
  readonly shape: Shape;
  /** Le sol, et ce qu'on voit au loin */
  readonly soil: Era;
  readonly extent: (typeof EXTENTS)[number];
}

/** Une carte neuve, meublée, prête à jouer dans tous les modes ; même graine, même carte */
export function invent({ soil, extent }: Wish, seed: number): Blueprint {
  // (en attendant le vrai générateur : un terrain, et une maison quelque part)
  const rng = createRng(seed);
  const at = () => 2 + Math.floor(rng() * (extent - 12));
  return fillPoints({
    ...{ version: 1, name: "Au hasard", spawns: [], arms: [] },
    ground: { x: 0, z: 0, w: extent, d: extent },
    halls: [
      { x: at(), z: at(), w: 8, d: 7, dress: "saloon", walls: { s: "door" } },
    ],
    mood: { horizon: soil },
  }).plan;
}

/** Un vœu au hasard, à la taille d'une partie d'Arcade */
export function anyWish(seed: number): Wish {
  const rng = createRng(seed);
  const one = <T>(all: readonly T[]): T => all[Math.floor(rng() * all.length)]!;
  return {
    ...{ shape: one(SHAPES), soil: one(ERAS) },
    extent: one([40, 40, 60] as const),
  };
}
