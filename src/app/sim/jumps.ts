import { BODY, surfaceAt } from "./collide";
import type { Block } from "./room";

/** Sauter par-dessus un vide, d'un endroit à un autre : les bots seulement (nav.ts) */
export const HOP = {
  /** Un joueur qui court (m/s) */
  speed: 6.5,
  /** Il part du bord même et se rattrape de justesse : plus loin que d'une case à l'autre (m) */
  edge: 0.9,
  /** Il passe au moins d'autant au-dessus de là où il se pose (m) */
  over: 0.25,
  /** Ce qu'on descend d'un saut, au plus (m) */
  drop: 8,
} as const;

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** La vitesse au départ (m/s), et ce que dure le vol (s) */
export interface Hop {
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly time: number;
}

/** Le saut qui retombe là ; `high` : ce que monte un saut ordinaire (m) */
export function hopTo(
  from: Point,
  to: Point,
  high: number,
  gravity: number,
): Hop {
  const top = Math.max(high, to.y - from.y + HOP.over);
  const vy = Math.sqrt(2 * gravity * top);
  const time = vy / gravity + Math.sqrt((2 * (from.y + top - to.y)) / gravity);
  return {
    ...{ vx: (to.x - from.x) / time, vy, vz: (to.z - from.z) / time },
    time,
  };
}

/** Le corps n'accroche rien pendant ce saut, sauf le sol où il se pose */
export function clears(
  { x, y, z }: Point,
  { vx, vy, vz, time }: Hop,
  gravity: number,
  blocks: readonly Block[],
): boolean {
  const steps = Math.ceil((Math.hypot(vx, vz) * time) / 0.2) + 6;
  for (let i = 1; i < steps; i++) {
    const t = (i / steps) * time;
    const [px, pz] = [x + vx * t, z + vz * t];
    const feet = y + vy * t - (gravity * t * t) / 2 + 0.02;
    for (const block of blocks) {
      const { min, max } = block;
      if (
        max[1] > feet &&
        min[1] < feet + BODY.height &&
        px > min[0] - BODY.radius &&
        px < max[0] + BODY.radius &&
        pz > min[2] - BODY.radius &&
        pz < max[2] + BODY.radius &&
        surfaceAt(
          block,
          Math.min(max[0], Math.max(min[0], px)),
          Math.min(max[2], Math.max(min[2], pz)),
        ) > feet
      ) {
        return false;
      }
    }
  }
  return true;
}
