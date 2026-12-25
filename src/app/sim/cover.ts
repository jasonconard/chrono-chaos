import type { Block } from "./room";

/** Une place à l'abri d'un obstacle */
export interface Cover {
  /** Où se tenir */
  readonly x: number;
  readonly z: number;
  /** Hauteur des yeux au-dessus des pieds : caché, puis en train de viser (m) */
  readonly hide: number;
  readonly peek: number;
  /** Décalage des yeux pour regarder au-delà d'un coin ; nul derrière une caisse */
  readonly leanX: number;
  readonly leanZ: number;
}

const COVER = {
  /** Distance entre le corps et l'obstacle (m) */
  reach: 0.75,
  /** On vise par-dessus jusqu'à cette hauteur, au-delà il faut un coin */
  low: 0.75,
  high: 1.5,
  corner: 0.9,
  /** Plus étroit, comme un poteau, un obstacle ne cache personne */
  wide: 0.5,
  /** Sur des pieds plus hauts, comme une table, il laisse tout voir */
  legs: 0.6,
  /** Centre du corps : à cette distance de la face, et en deçà du coin */
  stand: 0.37,
  behind: 0.22,
  /** Les yeux dépassent d'autant */
  beyond: 0.28,
} as const;

/**
 * Les postures à couvert, en hauteur des yeux (m) : ce sont celles des animations
 * (design/roster/gags.py). La tête qu'on voit est ainsi toujours celle qu'on touche.
 */
export const POSTURE = {
  ...{ tuck: 0.55, duck: 1, low: 1, crouch: 1.36, stand: 1.6 },
} as const;

/** Caché derrière un obstacle haut de `top` : la tête ne dépasse pas */
const hideFor = (top: number): number =>
  top < 1.3 ? POSTURE.tuck : top < 1.95 ? POSTURE.duck : POSTURE.stand;

/** Les yeux juste au-dessus, pour viser */
const peekFor = (top: number): number =>
  top < 0.9 ? POSTURE.low : top < 1.25 ? POSTURE.crouch : POSTURE.stand;

interface Seeker {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** La couverture la plus proche, devant ou sur le côté, s'il y en a une */
export function findCover(p: Seeker, blocks: readonly Block[]): Cover | null {
  let best: Cover | null = null;
  let least: number = COVER.reach + 0.35;
  for (const block of blocks) {
    const { min, max, rise, corners, edge, open } = block;
    if (
      rise ||
      corners ||
      edge ||
      open ||
      min[1] > p.y + COVER.legs ||
      max[1] < p.y + COVER.low
    ) {
      continue;
    }
    if (Math.max(max[0] - min[0], max[2] - min[2]) < COVER.wide) {
      continue;
    }
    const x = p.x - clamp(p.x, min[0], max[0]);
    const z = p.z - clamp(p.z, min[2], max[2]);
    const gap = Math.hypot(x, z);
    if (gap >= least || gap < 1e-6) {
      continue;
    }
    // La face tournée vers le joueur
    const alongX = Math.abs(z) >= Math.abs(x);
    const nx = alongX ? 0 : Math.sign(x);
    const nz = alongX ? Math.sign(z) : 0;
    const facing = Math.sin(p.yaw) * nx + Math.cos(p.yaw) * nz;
    const cover = facing > -0.3 && behind(p, block, alongX, nx + nz, blocks);
    if (cover) {
      least = gap;
      best = cover;
    }
  }
  return best;
}

/** `side` : de quel côté du bloc on se tient, -1 ou 1 */
function behind(
  p: Seeker,
  { min, max }: Block,
  alongX: boolean,
  side: number,
  blocks: readonly Block[],
): Cover | null {
  const [a, n] = alongX ? ([0, 2] as const) : ([2, 0] as const);
  const face = side > 0 ? max[n] : min[n];
  const at = clamp(alongX ? p.x : p.z, min[a] + 0.1, max[a] - 0.1);
  const point = (along: number, out: number): [number, number] =>
    alongX ? [along, face + side * out] : [face + side * out, along];

  const top = topAt(...point(at, -0.15), max[1], blocks) - p.y;
  if (top <= COVER.high) {
    const [x, z] = point(at, COVER.stand);
    const [hide, peek] = [hideFor(top), peekFor(top)];
    return { x, z, hide, peek, leanX: 0, leanZ: 0 };
  }
  const y = p.y + 1.45;
  let best: Cover | null = null;
  let least: number = COVER.corner;
  for (const way of [-1, 1]) {
    const end = way > 0 ? max[a] : min[a];
    const gap = Math.abs(end - at);
    const past = end + way * COVER.beyond;
    const open =
      !solidAt(...point(past, COVER.stand), y, blocks) &&
      !solidAt(...point(past, -0.4), y, blocks);
    if (gap < least && open) {
      least = gap;
      const [x, z] = point(end - way * COVER.behind, COVER.stand);
      const lean = way * (COVER.behind + COVER.beyond);
      best = {
        ...{ x, z, hide: hideFor(top), peek: POSTURE.stand },
        ...{ leanX: alongX ? lean : 0, leanZ: alongX ? 0 : lean },
      };
    }
  }
  return best;
}

/** Le dessus de la pile à cet endroit, à partir d'un bloc haut de `top` */
function topAt(
  x: number,
  z: number,
  top: number,
  blocks: readonly Block[],
): number {
  let height = top;
  for (let pass = 0; pass < 3; pass++) {
    for (const { min, max } of blocks) {
      const over = x > min[0] && x < max[0] && z > min[2] && z < max[2];
      if (over && min[1] <= height + 0.05 && max[1] > height) {
        height = max[1];
      }
    }
  }
  return height;
}

/** Vrai si un bloc occupe ce point, à quelques centimètres près */
const solidAt = (
  x: number,
  z: number,
  y: number,
  blocks: readonly Block[],
): boolean =>
  blocks.some(
    ({ min, max }) =>
      x > min[0] - 0.12 &&
      x < max[0] + 0.12 &&
      z > min[2] - 0.12 &&
      z < max[2] + 0.12 &&
      y > min[1] &&
      y < max[1],
  );
