import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import type { Extra } from "./extras-at";

/** Jusqu'où un oiseau effrayé s'en va, à quelle hauteur, et combien il tourne là-bas (m) */
export const AWAY = { out: 10, up: 4.5, wide: 2 } as const;
/** Ce qu'il garde entre lui et un mur ou un plafond (m) */
const SPARE = 0.45;
/** Les côtés qu'il essaie, le sien d'abord (rad) */
const WAYS = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI] as const;
/** On part d'un peu plus haut : son perchoir ne le gêne pas (m) */
const PERCH = 0.15;

/** Où il s'en va, depuis sa place (m) */
export interface Flyway {
  readonly dx: number;
  readonly dz: number;
  readonly up: number;
  /** Le rayon du cercle qu'il fait là-bas */
  readonly wide: number;
}

/** Par où s'envoler sans traverser un mur : droit devant lui, si rien ne l'arrête */
export function flywayOf(
  { x, y, z, turn }: Pick<Extra, "x" | "y" | "z" | "turn">,
  blocks: readonly Block[],
): Flyway {
  const free = (
    [px, py, pz]: readonly [number, number, number],
    [dx, dy, dz]: readonly [number, number, number],
    far: number,
  ): number => {
    const ray = { x: px, y: py, z: pz, dx, dy, dz };
    const hit = castRay(ray, blocks, [], far + SPARE);
    return Math.max(0, (hit?.t ?? far + SPARE) - SPARE);
  };
  const up = free([x, y + PERCH, z], [0, 1, 0], AWAY.up);
  // (il monte d'abord : on regarde à cette hauteur ce qu'il a devant lui)
  const high = y + PERCH + up;
  let best = { out: -1, dx: 0, dz: 0 };
  for (const way of WAYS) {
    const [sin, cos] = [Math.sin(turn + way), Math.cos(turn + way)];
    const out = free([x, high, z], [sin, 0, cos], AWAY.out);
    // (à peu près autant de place : il garde le côté qu'il regarde)
    if (out > best.out + 1) {
      best = { out, dx: sin * out, dz: cos * out };
    }
  }
  const { dx, dz } = best;
  const there = [x + dx, high, z + dz] as const;
  const sides = [0, 1, 2, 3].map((k) => (k * Math.PI) / 2);
  const wide = Math.min(
    ...sides.map((a) => free(there, [Math.sin(a), 0, Math.cos(a)], AWAY.wide)),
  );
  return { dx, dz, up, wide };
}
