import { fits } from "../craft/landing";
import { CASTS, type CastId, UNDEAD } from "../sim/cast";
import { surfaceAt } from "../sim/collide";
import { nearby } from "../sim/nearby";
import type { Block } from "../sim/room";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Autant que les autres dans la plus grande partie */
export const COMPANY = 9;

/** Du plus près au plus loin (m), et l'écart entre deux (m) */
const RINGS = [2.5, 3.5, 4.5, 6, 8, 10] as const;
const AROUND = 12;
const APART = 1.4;

/** Neuf personnages, pris d'un bout à l'autre de la troupe */
export function guests(): readonly CastId[] {
  const alive = CASTS.filter((id) => !UNDEAD[id]);
  return Array.from(
    { length: COMPANY },
    (_, i) => alive[Math.floor((i * alive.length) / COMPANY)]!,
  );
}

/** Ils ont un sol sous le milieu du corps, à cette hauteur */
const stands = (blocks: readonly Block[], { x, y, z }: Point): boolean =>
  nearby(blocks, x, z).some((block) => {
    const { min, max } = block;
    const over = x > min[0] && x < max[0] && z > min[2] && z < max[2];
    return over && Math.abs(surfaceAt(block, x, z) - y) < 0.02;
  });

/** Où les poser autour de lui, au même étage ; moins de neuf si la place manque */
export function places(blocks: readonly Block[], at: Point): readonly Point[] {
  const spots: Point[] = [];
  RINGS.forEach((far, ring) => {
    for (let i = 0; i < AROUND && spots.length < COMPANY; i++) {
      const a = ((i + (ring % 2) / 2) * 2 * Math.PI) / AROUND;
      const spot = {
        ...{ x: at.x + Math.sin(a) * far, y: at.y },
        z: at.z + Math.cos(a) * far,
      };
      const free = spots.every(
        ({ x, z }) => Math.hypot(x - spot.x, z - spot.z) > APART,
      );
      if (free && fits(blocks, spot) && stands(blocks, spot)) {
        spots.push(spot);
      }
    }
  });
  return spots;
}
