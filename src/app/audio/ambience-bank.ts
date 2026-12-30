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
  arcade: [68.46, 9.6],
  karaoke: [78.38, 14.72],
  neon: [93.42, 4],
  gust: [97.74, 4],
  doors: [102.06, 1.7],
  wood: [104.08, 2],
  bell: [106.4, 5.5],
  train: [112.22, 4.8],
  horse: [117.34, 1.28],
  crow: [118.94, 2.4],
  sign: [121.66, 2.6],
  owl: [124.58, 4.05],
  wolf: [128.95, 4.9],
  drip: [134.17, 2.05],
  cow: [136.54, 1.71],
  goose: [138.57, 0.58],
  portcullis: [139.47, 2.67],
  chime: [142.46, 2.4],
  rail: [145.18, 6],
  crossing: [151.5, 3.4],
} as const satisfies Record<string, Clip>;

export type AirName = keyof typeof AIR;
/** Ceux qui tournent en boucle */
export type LoopName =
  | "wind"
  | "piano"
  | "crowd"
  | "fire"
  | "brew"
  | "fans"
  | "arcade"
  | "karaoke"
  | "neon";
