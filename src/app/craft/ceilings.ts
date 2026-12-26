import type { Block } from "../sim/room";
import type { Place } from "./blueprint";
import { shiftOf } from "./build-room";
import type { Lattice } from "./lattice";
import { WHEEL, hookAt } from "./surprises";

/** Un lustre qui tombe se balance : rien à cette distance de sa chaîne (m) */
const ROOM = 1;

/** Dit si un lustre pendrait là : un plafond au-dessus, et ni mur ni meuble contre lui */
export function pendsIn(
  blocks: readonly Block[],
  lattice: Lattice,
): (at: Place) => boolean {
  const [dx, dz] = shiftOf(lattice);
  return (at) => {
    const hook = hookAt(lattice, at);
    if (!hook) {
      return false;
    }
    const { floor, top, tall } = hook;
    const [x, z] = [at.x + dx, at.z + dz];
    const low = floor + (tall > 1 ? WHEEL.high : WHEEL.low);
    return blocks.every(({ min, max }) => {
      const nx = Math.min(max[0], Math.max(min[0], x));
      const nz = Math.min(max[2], Math.max(min[2], z));
      return (
        max[1] <= low ||
        min[1] >= top - 0.05 ||
        Math.hypot(x - nx, z - nz) >= ROOM
      );
    });
  };
}
