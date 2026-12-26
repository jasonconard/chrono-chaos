import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";

export interface Spot {
  x: number;
  y: number;
  z: number;
}

/** Ce qui la sépare toujours d'un mur (m) */
const GAP = 0.25;

/**
 * Place `eye` à `far` mètres de `aim`, dans la direction `d` (de longueur 1), ou plus près
 * si un mur l'arrête. Rend la distance obtenue.
 */
export function holdOut(
  blocks: readonly Block[],
  aim: Readonly<Spot>,
  d: Readonly<Spot>,
  far: number,
  eye: Spot,
): number {
  const ray = { x: aim.x, y: aim.y, z: aim.z, dx: d.x, dy: d.y, dz: d.z };
  const wall = castRay(ray, blocks, [], far + GAP);
  const k = wall ? Math.max(0.3, wall.t - GAP) : far;
  eye.x = aim.x + d.x * k;
  eye.y = aim.y + d.y * k;
  eye.z = aim.z + d.z * k;
  return k;
}
