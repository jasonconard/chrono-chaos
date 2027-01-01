import type { WATCHMEN } from "../sim/cast";
import type { Clip } from "./bank";

export type Watchman = (typeof WATCHMEN)[number];
/** Ce que dit un garde */
export type GuardLine =
  | ("doubt" | "seek" | "spotted" | "relief")
  | ("radio" | "snore" | "wake" | "round");
type Keys = "keys1" | "keys2" | "keys3";

/** Fabriqué par tools/make-guards.mjs : la place de chaque son dans guards.mp3 (début et durée, s) */
export const GUARD_CLIPS: Readonly<
  Record<Watchman, Readonly<Record<GuardLine | Keys, Clip>>>
> = {
  kenji: {
    doubt: [0.0, 0.56],
    seek: [0.64, 0.9],
    spotted: [1.62, 0.52],
    relief: [2.22, 1.07],
    radio: [3.37, 1.42],
    snore: [4.87, 2.22],
    wake: [7.17, 1.62],
    round: [8.87, 1.75],
    keys1: [10.7, 0.3],
    keys2: [11.08, 0.3],
    keys3: [11.46, 0.3],
  },
  mika: {
    doubt: [11.84, 0.5],
    seek: [12.42, 0.9],
    spotted: [13.4, 0.48],
    relief: [13.96, 1.07],
    radio: [15.11, 1.27],
    snore: [16.46, 2.22],
    wake: [18.76, 1.62],
    round: [20.46, 1.06],
    keys1: [21.6, 0.3],
    keys2: [21.98, 0.3],
    keys3: [22.36, 0.3],
  },
  ronfle: {
    doubt: [22.74, 0.68],
    seek: [23.5, 0.9],
    spotted: [24.48, 0.64],
    relief: [25.2, 1.07],
    radio: [26.35, 1.59],
    snore: [28.02, 2.22],
    wake: [30.32, 1.62],
    round: [32.02, 1.38],
    keys1: [33.48, 0.3],
    keys2: [33.86, 0.3],
    keys3: [34.24, 0.3],
  },
};
