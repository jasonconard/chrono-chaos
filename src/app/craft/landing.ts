import { BODY, surfaceAt } from "../sim/collide";
import { nearby } from "../sim/nearby";
import type { Block } from "../sim/room";
import { STOREY } from "./blueprint";
import { shiftOf } from "./build-room";
import { GROUND, type Lattice } from "./lattice";
import { type Spot, storeyOf } from "./pick";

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
    // (en pente, le sol monte d'un côté du corps : c'est son milieu qui porte)
    const lip = block.soil ? BODY.step : 0.01;
    return (
      min[1] >= y + BODY.height - 0.01 ||
      surfaceAt(block, nx, nz) <= y + lip ||
      Math.hypot(x - nx, z - nz) >= BODY.radius - 0.005
    );
  });
}

/**
 * Où se tenir dans sa carte : le plus près de ce point (en mètres sur la grille), sur un
 * sol de cet étage ou, s'il n'y en a pas, du plus proche. En plein air, sur le relief,
 * quel que soit l'étage de son sol. Nul : aucun sol nulle part.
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
  const floored = (spot: Spot) => {
    const [i, j] = [Math.floor(spot.x), Math.floor(spot.z)];
    const at = storeyOf(lattice, spot, level);
    if (lattice.houseAt(at, i, j) !== null) {
      return true;
    }
    const cell = lattice.cell(at, i, j);
    // (dehors, ni où l'on glisse ni où l'on se noie)
    const open = cell?.hall === GROUND && at >= 0;
    return !!cell?.floor && !(open && lattice.relief.hostile(i, j));
  };
  /** Les pieds, si l'on tient là ; dans un bâtiment, sur son plancher */
  const footing = ({ x, z }: Spot): Foothold | null => {
    const at = storeyOf(lattice, { x, z }, level);
    const step = lattice.stepAt(at, x, z);
    const y = at * STOREY + (step ?? 0);
    return step === null ? null : { x: x + dx, y, z: z + dz };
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
