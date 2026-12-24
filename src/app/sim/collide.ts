import { nearby } from "./nearby";
import type { Block } from "./room";

/** Un corps debout : un cylindre, pieds en (x, y, z). Mètres et m/s. */
export interface Body {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  /** Accroupi, on tient sous un plafond plus bas (m) ; sans elle, debout */
  height?: number;
}

export const BODY = {
  radius: 0.35,
  height: 1.75,
  /** Accroupi : la hauteur d'une gaine d'aération */
  low: 1.05,
  eye: 1.6,
  /** Obstacle bas franchi juste en avançant, les pieds au sol */
  stride: 0.55,
  /** En l'air, le rebord qu'on attrape ; au sol, la descente qu'on suit sans décoller */
  step: 0.4,
} as const;

const EPS = 1e-6;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** Ce qu'on monte sans sauter : en l'air ou au bord du vide, moins haut */
const climbable = (body: Body, block: Block): number =>
  body.grounded && !block.brink ? BODY.stride : BODY.step;

/** Hauteur du dessus d'un bloc, au point du bloc le plus proche de (x, z) */
export function surfaceAt(block: Block, x: number, z: number): number {
  const { min, max, rise } = block;
  if (!rise) {
    return max[1];
  }
  const k = rise[0] === "x" ? 0 : 2;
  const t = clamp(((k === 0 ? x : z) - min[k]) / (max[k] - min[k]), 0, 1);
  return min[1] + (max[1] - min[1]) * (rise[1] === "+" ? t : 1 - t);
}

/**
 * Déplace un corps selon sa vitesse, sans traverser les blocs : il glisse le long
 * des murs, monte les marches et suit les rampes. Rend la hauteur franchie d'un
 * coup (une marche), pour adoucir la vue.
 *
 * Des blocs et des rampes suffisent aux arènes prévues, d'où l'absence de moteur
 * physique. Un corps parcourt moins que son rayon en un pas, donc rien ne se
 * traverse tant que les murs font au moins 35 cm et la vitesse moins de 20 m/s.
 */
export function moveBody(
  body: Body,
  blocks: readonly Block[],
  dt: number,
): number {
  body.x += body.vx * dt;
  body.z += body.vz * dt;
  // (deux passes : dans un coin, sortir d'un mur peut faire entrer dans l'autre)
  for (let pass = 0; pass < 2; pass++) {
    for (const block of nearby(blocks, body.x, body.z)) {
      pushOut(body, block);
    }
  }
  return fall(body, nearby(blocks, body.x, body.z), dt);
}

/** Trop bas pour se relever ici */
export function cramped({ x, y, z }: Body, blocks: readonly Block[]): boolean {
  return nearby(blocks, x, z).some(({ min, max }) => {
    const nx = clamp(x, min[0], max[0]);
    const nz = clamp(z, min[2], max[2]);
    return (
      min[1] < y + BODY.height - EPS &&
      min[1] > y + BODY.step &&
      Math.hypot(x - nx, z - nz) < BODY.radius - EPS
    );
  });
}

function pushOut(body: Body, block: Block): void {
  const { min, max } = block;
  const nx = clamp(body.x, min[0], max[0]);
  const nz = clamp(body.z, min[2], max[2]);
  let dx = body.x - nx;
  let dz = body.z - nz;
  const gap = Math.hypot(dx, dz);
  if (
    gap >= BODY.radius - EPS ||
    min[1] >= body.y + (body.height ?? BODY.height) - EPS ||
    surfaceAt(block, nx, nz) <= body.y + climbable(body, block) + EPS
  ) {
    return;
  }
  let push = BODY.radius - gap;
  if (gap > EPS) {
    dx /= gap;
    dz /= gap;
  } else {
    // Centre dans le bloc : on sort par la face la plus proche
    const left = body.x - min[0];
    const right = max[0] - body.x;
    const back = body.z - min[2];
    const front = max[2] - body.z;
    const out = Math.min(left, right, back, front);
    dx = out === left ? -1 : out === right ? 1 : 0;
    dz = dx !== 0 ? 0 : out === back ? -1 : 1;
    push = BODY.radius + out;
  }
  body.x += dx * push;
  body.z += dz * push;
  // On perd la vitesse vers le mur, on garde celle qui le longe
  const into = body.vx * dx + body.vz * dz;
  if (into < 0) {
    body.vx -= into * dx;
    body.vz -= into * dz;
  }
}

function fall(body: Body, blocks: readonly Block[], dt: number): number {
  const before = body.y;
  let y = before + body.vy * dt;
  let ground = -Infinity;
  for (const block of blocks) {
    const nx = clamp(body.x, block.min[0], block.max[0]);
    const nz = clamp(body.z, block.min[2], block.max[2]);
    if (Math.hypot(body.x - nx, body.z - nz) >= BODY.radius - 1e-4) {
      continue;
    }
    const top = surfaceAt(block, nx, nz);
    if (top <= before + climbable(body, block) + EPS) {
      ground = Math.max(ground, top);
    }
    const ceiling = block.min[1] - (body.height ?? BODY.height);
    if (body.vy > 0 && before <= ceiling + EPS && y > ceiling) {
      y = ceiling;
      body.vy = 0;
    }
  }
  const wasGrounded = body.grounded;
  // Au sol, on colle aux descentes au lieu de décoller à chaque pas
  const reach = wasGrounded ? BODY.step : 0;
  body.grounded = body.vy <= 0 && y <= ground + reach + EPS;
  if (!body.grounded) {
    body.y = y;
    return 0;
  }
  body.y = ground;
  body.vy = 0;
  const climbed = ground - (wasGrounded ? before : Math.min(before, y));
  return wasGrounded || climbed > 0 ? climbed : 0;
}
