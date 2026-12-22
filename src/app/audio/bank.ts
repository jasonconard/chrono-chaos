// Fabriqué par tools/make-bank.mjs : ne pas modifier à la main
import type { CastId } from "../sim/fighter";

/** Début et durée dans bank.mp3 (s) */
export type Clip = readonly [at: number, length: number];

export const EFFECTS = {
  shot: [0, 0.6458],
  reload: [0.7658, 0.3025],
  bonk: [1.1883, 0.5175],
} as const satisfies Record<string, Clip>;

export const CRIES: Readonly<
  Record<
    CastId,
    { readonly hit: readonly Clip[]; readonly fall: readonly Clip[] }
  >
> = {
  cowboy: {
    hit: [
      [1.8258, 0.766],
      [2.7118, 0.8043],
      [3.6362, 0.5864],
      [4.3425, 1.4413],
      [5.9039, 0.8449],
    ],
    fall: [
      [6.8687, 1.0103],
      [7.999, 0.9301],
    ],
  },
  rosa: {
    hit: [
      [9.0491, 0.9003],
      [10.0694, 0.8498],
      [11.0392, 0.6911],
      [11.8503, 0.4451],
      [12.4154, 0.6878],
      [13.2232, 0.7529],
    ],
    fall: [
      [14.0961, 0.9261],
      [15.1423, 1.0595],
    ],
  },
  rascasse: {
    hit: [
      [16.3218, 0.7078],
      [17.1495, 0.7673],
      [18.0368, 0.6194],
      [18.7762, 0.6433],
      [19.5395, 0.6129],
    ],
    fall: [
      [20.2724, 0.9346],
      [21.327, 1.2351],
    ],
  },
};
