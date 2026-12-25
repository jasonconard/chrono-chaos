import { BODY, surfaceAt } from "../sim/collide";
import { nearby } from "../sim/nearby";
import type { Block } from "../sim/room";
import { STOREY } from "./blueprint";
import { shiftOf } from "./build-room";
import type { Lattice } from "./lattice";
import type { Spot } from "./pick";

/** Un point du monde du jeu (m) */
export interface Foothold {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** On se tient là : rien dans le corps, sinon ce qu'il a sous les pieds */
export function fits(blocks: readonly Block[], { x, y, z }: Foothold): boolean {
  return nearby(blocks, x, z).every((block) => {
    const { min, max } = block;
    const nx = Math.min(max[0], Math.max(min[0], x));
    const nz = Math.min(max[2], Math.max(min[2], z));
    return (
      min[1] >= y + BODY.height - 0.01 ||
      surfaceAt(block, nx, nz) <= y + 0.01 ||
      Math.hypot(x - nx, z - nz) >= BODY.radius - 0.005
    );
  });
}

/**
 * Où se tenir dans sa carte : le plus près de ce point (en mètres sur la grille), sur un
 * sol de cet étage ou, s'il n'y en a pas, du plus proche. Nul : aucun sol nulle part.
 */
export function landing(
  lattice: Lattice,
  blocks: readonly Block[],
  at: Spot,
  level: number,
): Foothold | null {
  const { low, high } = lattice;
  const levels = Array.from({ length: high - low + 1 }, (_, k) => low + k);
  levels.sort((a, b) => Math.abs(a - level) - Math.abs(b - level));
  for (const one of levels) {
    const found = nearest(lattice, blocks, at, one);
    if (found) {
      return found;
    }
  }
  return null;
}

/** De demi-mètre en demi-mètre : dans un couloir de deux cases, on tient au milieu */
function nearest(
  lattice: Lattice,
  blocks: readonly Block[],
  at: Spot,
  level: number,
): Foothold | null {
  const { x, z, w, d } = lattice.bounds;
  const [dx, dz] = shiftOf(lattice);
  const y = level * STOREY;
  const floored = ({ x, z }: Spot) => {
    const [i, j] = [Math.floor(x), Math.floor(z)];
    return (
      lattice.houseAt(level, i, j) !== null ||
      !!lattice.cell(level, i, j)?.floor
    );
  };
  /** Les pieds, si l'on tient là ; dans un bâtiment, sur son plancher */
  const footing = ({ x, z }: Spot): Foothold | null => {
    const step = lattice.stepAt(level, x, z);
    return step === null ? null : { x: x + dx, y: y + step, z: z + dz };
  };
  const spots: Spot[] = [at];
  for (let i = 0; i <= 2 * w; i++) {
    for (let j = 0; j <= 2 * d; j++) {
      spots.push({ x: x + i / 2, z: z + j / 2 });
    }
  }
  const far = (one: Spot) => (one.x - at.x) ** 2 + (one.z - at.z) ** 2;
  const best = spots
    .filter(floored)
    .sort((a, b) => far(a) - far(b))
    .map(footing)
    .find((feet) => feet !== null && fits(blocks, feet));
  return best ?? null;
}
