import type { Vector3 } from "three/webgpu";
import { castRay } from "../../sim/ray";
import type { Block } from "../../sim/room";

/** Jusqu'où ce qui vole peut aller avant le premier mur, de chaque côté (m) */
export interface Cage {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

/** La cage de ce qui part de ce point */
export type Walls = (x: number, y: number, z: number) => Cage;

export const FREE: Cage = {
  ...{ x0: -Infinity, x1: Infinity },
  ...{ z0: -Infinity, z1: Infinity },
};
export const nowhere: Walls = () => FREE;

/** Rien ne vole plus loin que cela (m), ni plus près d'un mur */
const REACH = 6;
const GAP = 0.04;

/**
 * Quatre rayons au départ, au lieu d'une collision par feuille et par image : une feuille ou
 * une goutte reste du bon côté du mur.
 */
export const wallsOf =
  (blocks: readonly Block[]): Walls =>
  (x, y, z) => {
    const free = (dx: number, dz: number) => {
      const hit = castRay({ x, y, z, dx, dy: 0, dz }, blocks, [], REACH);
      return Math.max(0, (hit ? hit.t : Infinity) - GAP);
    };
    return {
      ...{ x0: x - free(-1, 0), x1: x + free(1, 0) },
      ...{ z0: z - free(0, -1), z1: z + free(0, 1) },
    };
  };

/** Ramène ce point dans sa cage, et l'arrête contre le mur */
export function keep(at: Vector3, speed: Vector3, cage: Cage): void {
  const [x, z] = [
    Math.min(cage.x1, Math.max(cage.x0, at.x)),
    Math.min(cage.z1, Math.max(cage.z0, at.z)),
  ];
  if (x !== at.x) {
    at.x = x;
    speed.x = 0;
  }
  if (z !== at.z) {
    at.z = z;
    speed.z = 0;
  }
}
