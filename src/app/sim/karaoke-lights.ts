import { BOARDS } from "./karaoke";
import { FLOORS, type Point, type Tone } from "./karaoke-shell";

const { road: D, one: U, two: V, roof: R } = FLOORS;
const TONE_SIZE = { drapeau: 1.5, plat: 1.9 } as const;
/** Une lumière : sa place, sa force et sa couleur. `out` : dehors, avec halo et reflet */
export interface Light {
  readonly at: Point;
  readonly size: number;
  readonly tone: Tone;
  readonly out?: true;
}

/** Devant chaque enseigne à plat, et de part et d'autre de celles en drapeau */
const glowing = BOARDS.flatMap(({ min, max, tone, south }): Light[] => {
  const [x, y, z] = min.map((low, k) => (low + max[k]!) / 2) as Point;
  const flat = max[0] - min[0] > max[2] - min[2];
  if (flat) {
    const wide = max[0] - min[0];
    const count = Math.max(1, Math.round(wide / 4.5));
    return Array.from({ length: count }, (_, i): Light => ({
      ...{ size: TONE_SIZE.plat, tone, out: true },
      at: [min[0] + (wide * (i + 0.5)) / count, y, z + (south ? -0.7 : 0.7)],
    }));
  }
  return [-0.6, 0.6].map((side) => ({
    ...{ size: TONE_SIZE.drapeau, tone, out: true },
    at: [x + side, y, z],
  }));
});
const both = (
  tone: Tone,
  size: number,
  ...[x, y, z]: Point
): readonly Light[] => [
  { tone, size, out: true, at: [x, y, z] },
  { tone, size, out: true, at: [-x, y, -z] },
];
const indoor = (tone: Tone, size: number, ...at: Point): Light => ({
  ...{ tone, size, at },
});

/** Tout ce qui éclaire : la lumière du décor en est calculée d'avance */
export const LIGHTS: readonly Light[] = [
  ...glowing,
  // Les lampadaires de l'avenue
  ...[-22.2, -14.3, -5, 6, 12.9, 19].flatMap((x) =>
    both("pale", 0.8, x, 4.2, -3.5),
  ),
  // Les distributeurs, les lampes des ruelles, des passages, des cours et des toits
  ...both("pale", 1, -7.5, 1.4, -3.7),
  ...both("pale", 1, 15.6, 1.4, -3.75),
  ...both("pale", 1.1, 18, 1.4, -15.9),
  ...both("red", 1.1, -15, 2.7, -20.9),
  ...both("red", 1.1, -5.3, 2.2, -19.8),
  ...both("gold", 1.1, 3, 2.8, -21),
  ...both("red", 1.1, 8.6, 2.7, -20.9),
  ...both("gold", 1.1, -21.8, 3, -13),
  ...both("gold", 1.1, 13.2, 3, -9),
  ...both("cyan", 1, -2.5, 2.9, -8.4),
  ...both("pale", 1.3, 24, 4, -16),
  ...both("gold", 1, 20.7, 2.7, -9.5),
  ...both("gold", 1.1, -15, R + 2.2, -12),
  ...both("gold", 1.1, 3, R + 2.2, -9),
  ...both("red", 0.9, -5.2, R + 3, -14.6),
  // Dedans : un plafonnier par pièce, à la couleur du lieu
  ...[-17, -11.5].flatMap((x) => [
    indoor("pink", 1.5, x, 2.7, -8.4),
    indoor("blue", 1.4, x, 2.7, -15.4),
    indoor("blue", 1.4, x, U + 2.7, -8.4),
    indoor("pink", 1.4, x, U + 2.7, -15.4),
    indoor("cyan", 1.4, x, V + 2.7, -8.4),
    indoor("pink", 1.4, x, V + 2.7, -15),
    indoor("pale", 0.9, -x, 2.7, 8.4),
    indoor("cyan", 1.4, -x, 2.7, 15),
    indoor("pale", 0.8, -x, U + 2.7, 6.6),
    indoor("cyan", 1.2, -x, U + 2.7, 11.3),
    indoor("gold", 1.1, -x, U + 2.7, 16.6),
    indoor("cyan", 1.2, -x, V + 2.7, 6.6),
    indoor("gold", 1.4, -x, V + 2.7, 13),
  ]),
  ...[5.5, 9.6].flatMap((x) => [
    indoor("gold", 1.5, x, 2.7, -7.4),
    indoor("pale", 0.8, x, 2.7, -15),
    indoor("gold", 1.4, x, U + 2.7, -7.2),
    indoor("pale", 0.8, x, U + 2.7, -15.6),
    indoor("red", 1.3, x, V + 2.7, -8),
    indoor("gold", 1.2, x, V + 2.7, -15.6),
    indoor("pale", 1.2, -x, 2.7, 7.4),
    indoor("pale", 0.8, -x, 2.7, 15),
    indoor("pink", 1.4, -x, V + 2.7, 7.4),
    indoor("blue", 1.3, -x, V + 2.7, 14),
  ]),
  indoor("pink", 1.4, -8.6, U + 2.7, 7.4),
  indoor("cyan", 1.4, -8.6, U + 2.7, 11.8),
  indoor("green", 1.4, -8.6, U + 2.7, 16.2),
  indoor("gold", 1.1, -4.3, U + 2.7, 8),
  indoor("gold", 1.1, -4.3, U + 2.7, 14.6),
  // Les cages d'escalier : une à chaque étage
  ...[0, U, V].flatMap((y) =>
    [-6.2, 1.2].flatMap((x) => [
      indoor("pale", 0.75, x, y + 2.8, -8),
      indoor("pale", 0.75, x, y + 2.8, -16.6),
      indoor("pale", 0.75, -x, y + 2.8, 8),
      indoor("pale", 0.75, -x, y + 2.8, 16.6),
    ]),
  ),
];

/** D'où sort la vapeur : plaques d'égout, cuisines, bains, et la bouilloire du monstre */
export const VENTS: readonly Point[] = [
  [-11, D, 0.6],
  [9.4, D, -0.6],
  [22.4, D, 1.2],
  [6.2, 0, -19],
  [-3.4, 0, 20.4],
  [15.4, 0, 20.8],
  [12.6, 0, -15],
  [8.6, R + 5.4, -7.5],
];
