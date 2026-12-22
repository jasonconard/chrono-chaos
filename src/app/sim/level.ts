type Range = readonly [number, number];

export interface Skill {
  /** Erreur de visée (rad) au premier regard, puis une fois installé */
  readonly error: Range;
  /** Temps avant le premier tir sur quelqu'un qui apparaît (s) */
  readonly react: Range;
  /** Entre deux tirs (s) */
  readonly pause: Range;
  /** Envie de se couvrir et de rouler */
  readonly cunning: number;
}

/** Les niveaux de difficulté : surtout la précision des bots, un peu leurs réflexes */
export const LEVELS = {
  easy: {
    error: [0.26, 0.1],
    react: [0.7, 1.3],
    pause: [0.6, 1.3],
    cunning: 0.4,
  },
  normal: {
    error: [0.12, 0.028],
    react: [0.45, 0.9],
    pause: [0.4, 0.95],
    cunning: 1,
  },
  hard: {
    error: [0.04, 0.006],
    react: [0.25, 0.5],
    pause: [0.35, 0.75],
    cunning: 1.6,
  },
} as const satisfies Record<string, Skill>;

export type Level = keyof typeof LEVELS;
