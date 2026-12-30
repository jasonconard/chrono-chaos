import { BODY, surfaceAt } from "./collide";
import type { Block } from "./room";
import type { Vault } from "./vault";

/** S'agripper à un rebord, en l'air, et se hisser dessus */
export const LEDGE = {
  /** Durée de la montée (s) */
  time: 0.5,
  /** Du milieu du corps au bord : ce que les bras atteignent (m) */
  reach: 0.8,
  /** Le rebord le plus haut, au-dessus des pieds (m) */
  hang: 1.15,
  /** Un saut n'arrive pas toujours si haut au bon moment (m) */
  spare: 0.1,
  /** Où l'on se pose, derrière le bord (m) : assez pour tenir debout */
  depth: 0.35,
  /** Place pour passer, plié (m) */
  head: 1.05,
} as const;

/** Un rebord où se hisser : on reste dessus */
export interface Ledge extends Vault {
  readonly up: true;
}

/** Ce que les ennemis savent rejoindre : on ne s'agrippe nulle part ailleurs (nav.ts) */
export interface Holds {
  holds(x: number, y: number, z: number): boolean;
}

/** Le rebord le plus haut qu'on attrape en sautant du sol, d'un saut de cette hauteur (m) */
export const highest = (jump: number): number =>
  jump + LEDGE.hang - LEDGE.spare;

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Demi-largeur du corps qui monte (m) */
const SLIM = 0.28;
/** Essayés tour à tour : au coin d'une caisse, on se décale */
const NUDGES = [0, 0.15, -0.15, 0.3, -0.3] as const;

/**
 * Le rebord dans la direction (dirX, dirZ), entre `low` et `high` au-dessus des pieds : une
 * face verticale, avec la place de se hisser devant elle et de tenir debout dessus.
 */
export function findLedge(
  p: Point,
  dirX: number,
  dirZ: number,
  blocks: readonly Block[],
  low: number = BODY.step,
  high: number = LEDGE.hang,
  reach: number = LEDGE.reach,
): Ledge | null {
  const alongX = Math.abs(dirX) > Math.abs(dirZ);
  const [n, a] = alongX ? ([0, 2] as const) : ([2, 0] as const);
  const push = alongX ? dirX : dirZ;
  const far = Math.hypot(dirX, dirZ);
  if (far < 1e-6 || Math.abs(push) / far < 0.75) {
    return null;
  }
  const way = Math.sign(push);
  const [front, side] = alongX ? [p.x, p.z] : [p.z, p.x];
  let best: Ledge | null = null;
  let least = reach;
  for (const { min, max, rise: ramp, corners, soil, edge, sweep } of blocks) {
    const top = max[1];
    const near = way > 0 ? min[n] : max[n];
    const gap = (near - front) * way;
    if (
      gap < 0 ||
      gap > least ||
      top <= p.y + low + 1e-6 ||
      top > p.y + high + 1e-6 ||
      side < min[a] - 0.3 ||
      side > max[a] + 0.3 ||
      ramp ||
      corners ||
      soil ||
      edge ||
      sweep
    ) {
      continue;
    }
    const end = near + way * LEDGE.depth;
    for (const nudge of NUDGES) {
      const at = side + nudge;
      const [x, z] = alongX ? [end, at] : [at, end];
      if (
        at > min[a] &&
        at < max[a] &&
        bears(x, z, top, blocks) &&
        // (droit vers le haut, puis par-dessus le bord, puis debout)
        free(
          p.x,
          p.z,
          p.x,
          p.z,
          SLIM,
          p.y + BODY.stride,
          top + LEDGE.head,
          blocks,
        ) &&
        free(p.x, p.z, x, z, SLIM, top, top + LEDGE.head, blocks) &&
        free(
          x,
          z,
          x,
          z,
          BODY.radius,
          top + BODY.step,
          top + BODY.height,
          blocks,
        )
      ) {
        least = gap;
        const from = { x0: p.x, y0: p.y, z0: p.z };
        best = { ...from, x, z, rise: top - p.y, up: true };
        break;
      }
    }
  }
  return best;
}

/** Un dessus à cette hauteur, juste sous ce point */
function bears(
  x: number,
  z: number,
  top: number,
  blocks: readonly Block[],
): boolean {
  for (const { min, max, rise, corners, sweep } of blocks) {
    const flat = !rise && !corners && !sweep;
    if (
      flat &&
      Math.abs(max[1] - top) < 0.02 &&
      x >= min[0] &&
      x <= max[0] &&
      z >= min[2] &&
      z <= max[2]
    ) {
      return true;
    }
  }
  return false;
}

/** Aucun bloc autour de ce trajet, à `half` près, de la hauteur `y` à `top` */
function free(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  half: number,
  y: number,
  top: number,
  blocks: readonly Block[],
): boolean {
  const [x0, x1] = [Math.min(ax, bx) - half, Math.max(ax, bx) + half];
  const [z0, z1] = [Math.min(az, bz) - half, Math.max(az, bz) + half];
  for (const block of blocks) {
    const { min, max } = block;
    if (
      min[1] < top &&
      max[1] > y + 1e-6 &&
      min[0] < x1 &&
      max[0] > x0 &&
      min[2] < z1 &&
      max[2] > z0 &&
      surfaceAt(block, (x0 + x1) / 2, (z0 + z1) / 2) > y + 1e-6
    ) {
      return false;
    }
  }
  return true;
}

const smooth = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** Où l'on en est, `t` secondes après la prise ; vrai une fois debout sur le rebord */
export function pullUp(
  body: { x: number; y: number; z: number; vx: number; vy: number; vz: number },
  { x0, y0, z0, x, z, rise }: Vault,
  t: number,
): boolean {
  const u = Math.min(1, t / LEDGE.time);
  // (les pieds passent le bord avant d'avancer)
  const k = smooth((u - 0.55) / 0.45);
  body.x = x0 + (x - x0) * k;
  body.z = z0 + (z - z0) * k;
  body.y = y0 + rise * smooth(u / 0.6);
  // (sans élan : certains murets sont étroits)
  body.vx = body.vy = body.vz = 0;
  return u >= 1;
}
