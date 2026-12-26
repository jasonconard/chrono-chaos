import { MOVE } from "./player";
import type { Point } from "./works";

/** De combien un vol dépasse le plus haut de ses deux bouts : toujours, puis par mètre (m) */
const OVER = { least: 1.2, more: 0.11 } as const;

/** Un vol d'un point à un autre : la vitesse au départ (m/s), et ce qu'il dure (s) */
export interface Flight {
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly time: number;
  readonly gravity: number;
}

/** Le vol qui retombe pile là, en passant au-dessus des deux bouts */
export function flightTo(
  from: Point,
  to: Point,
  gravity: number = MOVE.gravity,
): Flight {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const top =
    Math.max(from.y, to.y) + OVER.least + OVER.more * Math.hypot(dx, dz);
  const vy = Math.sqrt(2 * gravity * (top - from.y));
  const time = vy / gravity + Math.sqrt((2 * (top - to.y)) / gravity);
  return { vx: dx / time, vy, vz: dz / time, time, gravity };
}

/** Où l'on en est, `t` secondes après le départ */
export const along = (
  { x, y, z }: Point,
  { vx, vy, vz, gravity }: Flight,
  t: number,
): Point => ({
  x: x + vx * t,
  y: y + vy * t - (gravity * t * t) / 2,
  z: z + vz * t,
});
