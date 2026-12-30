/** Fabriqué par tools/make-steps.mjs : la place de chaque pas dans steps.mp3 (s) */
export const STEPS = {
  stone: { at: [0, 0.32, 0.64, 0.96], length: 0.24 },
  wood: { at: [1.28, 1.66, 2.04, 2.42], length: 0.3 },
  metal: { at: [2.8, 3.26, 3.72, 4.18], length: 0.38 },
  sand: { at: [4.64, 5.02, 5.4, 5.78], length: 0.3 },
  grass: { at: [6.16, 6.56, 6.96, 7.36], length: 0.32 },
  snow: { at: [7.76, 8.18, 8.6, 9.02], length: 0.34 },
  carpet: { at: [9.44, 9.74, 10.04, 10.34], length: 0.22 },
  wet: { at: [10.64, 11.02, 11.4, 11.78], length: 0.3 },
  puddle: { at: [12.16, 12.72, 13.28, 13.84], length: 0.48 },
} as const satisfies Record<
  string,
  { readonly at: readonly number[]; readonly length: number }
>;

export type Tread = keyof typeof STEPS;
