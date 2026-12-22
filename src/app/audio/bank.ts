// Fabriqué par tools/make-bank.mjs : ne pas modifier à la main
import type { CastId } from "../sim/fighter";

/** Début et durée dans bank.mp3 (s) */
export type Clip = readonly [at: number, length: number];

export const EFFECTS = {
  shot: [0, 0.6458],
  reload: [0.7658, 0.3025],
  bonk: [1.1883, 0.4722],
} as const satisfies Record<string, Clip>;

export const CRIES: Readonly<
  Record<
    CastId,
    { readonly hit: readonly Clip[]; readonly fall: readonly Clip[] }
  >
> = {
  cowboy: {
    hit: [
      [1.7805, 0.766],
      [2.6665, 0.8043],
      [3.5909, 0.5864],
      [4.2972, 1.4413],
      [5.8585, 0.8449],
    ],
    fall: [
      [6.8234, 1.0103],
      [7.9537, 0.9301],
    ],
  },
  rosa: {
    hit: [
      [9.0038, 0.9003],
      [10.0241, 0.8498],
      [10.9939, 0.6911],
      [11.805, 0.4451],
      [12.3701, 0.6878],
      [13.1779, 0.7529],
    ],
    fall: [
      [14.0508, 0.9261],
      [15.097, 1.0595],
    ],
  },
  rascasse: {
    hit: [
      [16.2765, 0.7078],
      [17.1042, 0.7673],
      [17.9915, 0.6194],
      [18.7309, 0.6433],
      [19.4942, 0.6129],
    ],
    fall: [
      [20.2271, 0.9346],
      [21.2817, 1.2351],
    ],
  },
};
