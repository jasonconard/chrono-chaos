// Fabriqué par tools/make-ambience.mjs : ne pas modifier à la main
import type { Clip } from "./bank";

/** Début et durée dans ambience.mp3 (s) */
export const AIR = {
  wind: [0.1, 16],
  piano: [16.42, 19.84],
  crowd: [36.58, 9.4],
  fire: [46.3, 7.8],
  brew: [54.42, 6.4],
  fans: [61.14, 7],
  gust: [68.46, 4],
  doors: [72.78, 1.7],
  wood: [74.8, 2],
  bell: [77.12, 5.5],
  train: [82.94, 4.8],
  horse: [88.06, 1.28],
  crow: [89.66, 2.4],
  sign: [92.38, 2.6],
  owl: [95.3, 4.05],
  wolf: [99.67, 4.9],
  drip: [104.89, 2.05],
  cow: [107.26, 1.71],
  goose: [109.29, 0.58],
  portcullis: [110.19, 2.67],
} as const satisfies Record<string, Clip>;

export type AirName = keyof typeof AIR;
/** Ceux qui tournent en boucle */
export type LoopName = "wind" | "piano" | "crowd" | "fire" | "brew" | "fans";
