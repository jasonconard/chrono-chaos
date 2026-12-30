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
  murk: [97.74, 12],
  gust: [110.06, 4],
  doors: [114.38, 1.7],
  wood: [116.4, 2],
  bell: [118.72, 5.5],
  train: [124.54, 4.8],
  horse: [129.66, 1.28],
  crow: [131.26, 2.4],
  sign: [133.98, 2.6],
  owl: [136.9, 4.05],
  wolf: [141.27, 4.9],
  drip: [146.49, 2.05],
  cow: [148.86, 1.71],
  goose: [150.89, 0.58],
  portcullis: [151.79, 2.67],
  chime: [154.78, 2.4],
  rail: [157.5, 6],
  crossing: [163.82, 3.4],
  flute: [167.54, 5.4],
  clappers: [173.26, 3.6],
  suzu: [177.18, 2.6],
  blackout: [180.1, 2.8],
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
  | "neon"
  | "murk";
