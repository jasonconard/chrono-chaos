/** Une lanterne de papier : son milieu */
export type Lantern = readonly [x: number, y: number, z: number];

/** Leur corps pend sous le fil (m) */
const HANGS = 0.27;
/** Les guirlandes d'un mur à l'autre des ruelles, et celles tendues plus haut */
const ALLEYS = [-20.8, -12.8, -8, -0.2, 2.6, 13];
const HIGH = [-20.8, 2.6];
/** Une lanterne au-dessus de ces portes */
const DOORS = [-17, -15, -13, 6.6, 8.2];
/** Les guirlandes de l'avenue, d'un trottoir à l'autre */
const AVENUE = [-17.4, 8.4];

const alleys = [
  ...ALLEYS.flatMap((x) =>
    [1, 2, 4, 5].map((k): Lantern => {
      const t = k / 6;
      const y = 3.75 - 1.5 * t * (1 - t) + (HIGH.includes(x) ? 2.6 : 0);
      return [x + 0.3 * t, y - HANGS, -21.9 + 3.3 * t];
    }),
  ),
  ...DOORS.map((x): Lantern => [x, 2.98 - HANGS, -18.8]),
];

/** Toutes celles du quartier, posées par design/karaoke/street.py : garder les deux d'accord */
export const LANTERNS: readonly Lantern[] = [
  ...alleys,
  // (l'autre côté de l'avenue est le même, tourné d'un demi-tour)
  ...alleys.map(([x, y, z]): Lantern => [-x, y, -z]),
  ...AVENUE.flatMap((x) =>
    Array.from({ length: 9 }, (_, i): Lantern => {
      const t = (i + 1) / 10;
      return [x, 6.4 - 3.2 * t * (1 - t) - HANGS, -4.9 + 9.8 * t];
    }),
  ),
];
