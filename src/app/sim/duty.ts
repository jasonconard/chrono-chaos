import type { Rng } from "./rng";

export interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Ce que le mode demande à un bot, tout de suite */
export interface Duty extends Place {
  /** Il se poste au hasard autour de là, jusqu'à cette distance (m) */
  readonly around: number;
  /** Il ne s'arrête pour se battre que si l'autre est plus près que cela (m) */
  readonly nerve: number;
  /** Il y court, sans détour ni soins */
  readonly rush: boolean;
}

/** À plat, d'un point à l'autre (m) */
export const flat = (a: Pick<Place, "x" | "z">, b: Pick<Place, "x" | "z">) =>
  Math.hypot(a.x - b.x, a.z - b.z);

export const duty = (
  { x, y, z }: Place,
  around: number,
  nerve: number,
  rush = false,
): Duty => ({ x, y, z, around, nerve, rush });

/** Un endroit de son poste, au hasard */
export function post({ x, y, z, around }: Duty, rng: Rng): Place {
  const turn = rng() * Math.PI * 2;
  const far = Math.sqrt(rng()) * around;
  return { x: x + Math.cos(turn) * far, y, z: z + Math.sin(turn) * far };
}
