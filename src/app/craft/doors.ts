import { STRIDE, type Samples } from "./bake";
import { HALF, STOREY } from "./blueprint";
import type { Axis, Grid } from "./lattice";

/** Le milieu d'un passage à battants, au sol, dans le repère de la carte (m) */
export interface Doorway {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** L'axe du mur */
  readonly along: Axis;
}

/** Du milieu du passage à ses gonds : le tableau du chambranle (design/kit/western.py) */
export const HINGE = 1 - HALF - 0.004;

/** Chaque passage à battants de la carte, étage par étage */
export function doorsOf(grid: Grid): Doorway[] {
  const { low, high } = grid;
  const { x, z, w, d } = grid.bounds;
  const found: Doorway[] = [];
  for (let level = low; level <= high; level++) {
    for (const along of ["x", "z"] as const) {
      for (let j = z; j <= z + d; j++) {
        for (let i = x; i <= x + w; i++) {
          const { kind, part } = grid.edge(level, along, i, j);
          if (kind === "swing" && part === 0) {
            found.push({
              ...(along === "x" ? { x: i + 1, z: j } : { x: i, z: j + 1 }),
              ...{ y: level * STOREY, along },
            });
          }
        }
      }
    }
  }
  return found;
}

/** Les deux battants, fermés, du passage qui commence à ce point de la grille */
export const leavesOf = (along: Axis, i: number, j: number) =>
  along === "x"
    ? ([
        { x: i + 1 - HINGE, z: j, turn: 0 },
        { x: i + 1 + HINGE, z: j, turn: 180 },
      ] as const)
    : ([
        { x: i, z: j + 1 + HINGE, turn: 90 },
        { x: i, z: j + 1 - HINGE, turn: 270 },
      ] as const);
/** Autour d'un passage, les points des murs qui l'éclairent : jusqu'où, et entre quelles hauteurs (m) */
const AROUND = { reach: 1.5, low: 0.3, high: 2.3 } as const;

/**
 * La lumière de chaque passage (bake.ts, STRIDE nombres chacun) : celle des murs d'à côté,
 * les plus proches d'abord, ou à défaut du point le plus proche. Les battants bougent, on ne
 * calcule donc pas la leur.
 */
export function lightAround(
  doors: readonly Doorway[],
  { count, places }: Samples,
  light: Float32Array,
): Float32Array {
  const out = new Float32Array(STRIDE * doors.length);
  const { reach, low, high } = AROUND;
  doors.forEach((door, at) => {
    const own = out.subarray(STRIDE * at, STRIDE * (at + 1));
    let [sum, best, far] = [0, -1, Infinity];
    for (let i = 0; i < count; i++) {
      const dx = places[3 * i]! - door.x;
      const up = places[3 * i + 1]! - door.y;
      const dz = places[3 * i + 2]! - door.z;
      const flat = dx * dx + dz * dz;
      const d2 = flat + up * up;
      if (d2 < far) {
        [best, far] = [i, d2];
      }
      if (flat < reach * reach && up > low && up < high) {
        const part = 1 / (0.1 + flat);
        sum += part;
        for (let k = 0; k < STRIDE; k++) {
          own[k]! += part * light[STRIDE * i + k]!;
        }
      }
    }
    if (sum > 0) {
      own.forEach((value, k) => (own[k] = value / sum));
    } else if (best >= 0) {
      own.set(light.subarray(STRIDE * best, STRIDE * (best + 1)));
    }
  });
  return out;
}
