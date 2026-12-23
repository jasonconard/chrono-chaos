// Fabriqué par tools/make-ambience.mjs : ne pas modifier à la main
import type { Clip } from "./bank";

/** Début et durée dans ambience.mp3 (s) */
export const AIR = {
  wind: [0.1, 16],
  piano: [16.42, 19.84],
  crowd: [36.58, 9.4],
  gust: [46.3, 4],
  doors: [50.62, 1.7],
  wood: [52.64, 2],
  bell: [54.96, 5.5],
  train: [60.78, 4.8],
  horse: [65.9, 1.28],
  crow: [67.5, 2.4],
  sign: [70.22, 2.6],
} as const satisfies Record<string, Clip>;

export type AirName = keyof typeof AIR;
