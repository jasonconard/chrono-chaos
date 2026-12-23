// Fabriqué par tools/make-ambience.mjs : ne pas modifier à la main
import type { Clip } from "./bank";

/** Début et durée dans ambience.mp3 (s) */
export const AIR = {
  wind: [0.1, 16],
  piano: [16.42, 19.84],
  gust: [36.58, 4],
  doors: [40.9, 1.7],
  wood: [42.92, 2],
  bell: [45.24, 5.5],
  train: [51.06, 4.8],
  horse: [56.18, 1.28],
} as const satisfies Record<string, Clip>;

export type AirName = keyof typeof AIR;
