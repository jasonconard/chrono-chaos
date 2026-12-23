// Fabriqué par tools/make-ambience.mjs : ne pas modifier à la main
import type { Clip } from "./bank";

/** Début et durée dans ambience.mp3 (s) */
export const AIR = {
  wind: [0.1, 16],
  insects: [16.42, 10],
  piano: [26.74, 19.84],
  crowd: [46.9, 12],
  gust: [59.22, 4],
  sign1: [63.54, 2.8],
  sign2: [66.66, 2.8],
  doors: [69.78, 1.7],
  wood: [71.8, 2],
  weed: [74.12, 1.6],
  horse: [76.04, 2.9],
  crow: [79.26, 1.7],
  coyote: [81.28, 4.4],
  bell: [86, 5.5],
  train: [91.82, 4.8],
} as const satisfies Record<string, Clip>;

export type AirName = keyof typeof AIR;
