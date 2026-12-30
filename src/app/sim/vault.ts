import { BODY, surfaceAt } from "./collide";
import type { Block } from "./room";

/** Un obstacle à chevaucher : la rambarde ou l'appui d'une fenêtre */
export interface Vault {
  readonly x0: number;
  readonly y0: number;
  readonly z0: number;
  /** Où l'on retombe */
  readonly x: number;
  readonly z: number;
  /** Hauteur à franchir au-dessus des pieds (m) */
  readonly rise: number;
  /** Un rebord : on se hisse dessus et l'on y reste (ledge.ts) */
  readonly up?: true;
}

export const VAULT = {
  /** Durée, celle de l'animation « Vault » (design/roster/gags.py), en s */
  time: 0.6,
  /** De combien les yeux descendent au passage (m) */
  drop: 0.75,
  /** Distance au bord de l'obstacle, hauteur et épaisseur acceptées (m) */
  reach: 0.95,
  low: 0.56,
  high: 1.3,
  thick: 0.9,
  /** Place à garder au-dessus, puis de l'autre côté (m) */
  head: 1.05,
  beyond: 0.5,
  /** Vitesse en repartant (m/s) */
  exit: 3,
  /**
   * Un second appui projette plus loin : vers l'avant et vers le haut (m/s). Il compte de
   * `deaf` après le départ à `late` après la fin (s) ; on part au plus tôt à cette part du
   * passage, les pieds encore sur l'obstacle
   */
  ...{ bound: 8, lift: 5, deaf: 0.1, late: 0.18, push: 0.7 },
} as const;

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Essayés tour à tour : au bord d'une fenêtre, on se recentre */
const NUDGES = [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45];
/** Demi-largeur du corps qui passe, de côté (m) */
const SLIM = 0.28;

/** L'obstacle à chevaucher dans la direction (dirX, dirZ), s'il y en a un */
export function findVault(
  p: Point,
  dirX: number,
  dirZ: number,
  blocks: readonly Block[],
): Vault | null {
  const alongX = Math.abs(dirX) > Math.abs(dirZ);
  const [n, a] = alongX ? ([0, 2] as const) : ([2, 0] as const);
  const push = alongX ? dirX : dirZ;
  const far = Math.hypot(dirX, dirZ);
  if (far < 1e-6 || Math.abs(push) / far < 0.75) {
    return null;
  }
  const way = Math.sign(push);
  const [front, side] = alongX ? [p.x, p.z] : [p.z, p.x];
  let best: Vault | null = null;
  let least: number = VAULT.reach;
  for (const { min, max, rise: ramp, corners, edge } of blocks) {
    const rise = max[1] - p.y;
    const near = way > 0 ? min[n] : max[n];
    const back = way > 0 ? max[n] : min[n];
    const gap = (near - front) * way;
    if (
      ramp ||
      corners ||
      edge ||
      rise <= 0 ||
      rise > VAULT.high ||
      min[1] > p.y + VAULT.low ||
      max[n] - min[n] > VAULT.thick ||
      gap < 0 ||
      gap > least ||
      side < min[a] - 0.1 ||
      side > max[a] + 0.1
    ) {
      continue;
    }
    const end = back + way * VAULT.beyond;
    const lane = NUDGES.find((nudge) => {
      const at = side + nudge;
      const inside = at > min[a] && at < max[a];
      const box = (from: number, to: number, half: number, y: number) =>
        alongX
          ? [Math.min(from, to), at - half, Math.max(from, to), at + half, y]
          : [at - half, Math.min(from, to), at + half, Math.max(from, to), y];
      const over = box(front, end, SLIM, max[1] + 0.02);
      // (un rebord si bas se passe en marchant, sauf si la tête touche : une fenêtre,
      // du haut d'un coffre)
      if (rise < VAULT.low && free(over, max[1] + BODY.height, blocks)) {
        return false;
      }
      const land = box(end, end, BODY.radius, p.y + BODY.stride);
      return (
        inside &&
        free(over, max[1] + VAULT.head, blocks) &&
        free(land, p.y + BODY.height, blocks) &&
        ground(alongX ? end : at, alongX ? at : end, p.y, blocks)
      );
    });
    if (lane !== undefined) {
      least = gap;
      const at = side + lane;
      best = {
        ...{ x0: p.x, y0: p.y, z0: p.z, rise },
        ...(alongX ? { x: end, z: at } : { x: at, z: end }),
      };
    }
  }
  return best;
}

/** Aucun bloc dans cette boîte, de `y` à `top` */
const free = (
  [x0, z0, x1, z1, y]: readonly number[],
  top: number,
  blocks: readonly Block[],
): boolean =>
  !blocks.some(
    (block) =>
      block.min[0] < x1! &&
      block.max[0] > x0! &&
      block.min[2] < z1! &&
      block.max[2] > z0! &&
      block.min[1] < top &&
      surfaceAt(block, (x0! + x1!) / 2, (z0! + z1!) / 2) > y! + 1e-6,
  );

/** Il y a un sol, à cette hauteur ou plus bas */
const ground = (
  x: number,
  z: number,
  y: number,
  blocks: readonly Block[],
): boolean =>
  blocks.some(
    ({ min, max, edge }) =>
      !edge &&
      x > min[0] &&
      x < max[0] &&
      z > min[2] &&
      z < max[2] &&
      max[1] <= y + BODY.stride,
  );

const smooth = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** Où l'on en est, `t` secondes après le départ ; vrai une fois de l'autre côté */
export function crossVault(
  body: { x: number; y: number; z: number; vx: number; vy: number; vz: number },
  { x0, y0, z0, x, z, rise }: Vault,
  t: number,
): boolean {
  const u = Math.min(1, t / VAULT.time);
  // (on monte d'abord, puis on avance)
  const k = 0.35 * smooth(u / 0.4) + 0.65 * smooth((u - 0.2) / 0.8);
  body.x = x0 + (x - x0) * k;
  body.z = z0 + (z - z0) * k;
  body.y = y0 + rise * (smooth(u / 0.35) - smooth((u - 0.7) / 0.3));
  const far = Math.hypot(x - x0, z - z0) || 1;
  body.vx = ((x - x0) / far) * VAULT.exit;
  body.vz = ((z - z0) / far) * VAULT.exit;
  body.vy = 0;
  return u >= 1;
}
