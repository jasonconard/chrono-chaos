// Fabriqué par tools/make-ambience.mjs : ne pas modifier à la main
import type { Clip } from "./bank";

/** Début et durée dans ambience.mp3 (s) */
export const AIR = {
  wind: [0.1, 16],
  piano: [16.42, 19.84],
  crowd: [36.58, 9.4],
  fire: [46.3, 7.8],
  brew: [54.42, 6.4],
  gust: [61.14, 4],
  doors: [65.46, 1.7],
  wood: [67.48, 2],
  bell: [69.8, 5.5],
  train: [75.62, 4.8],
  horse: [80.74, 1.28],
  crow: [82.34, 2.4],
  sign: [85.06, 2.6],
  owl: [87.98, 4.05],
  wolf: [92.35, 4.9],
  drip: [97.57, 2.05],
  cow: [99.94, 1.71],
  goose: [101.97, 0.58],
  portcullis: [102.87, 2.67],
} as const satisfies Record<string, Clip>;

export type AirName = keyof typeof AIR;
/** Ceux qui tournent en boucle */
export type LoopName = "wind" | "piano" | "crowd" | "fire" | "brew";
