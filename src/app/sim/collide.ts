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
  /** Une pente plus raide (m par m, 47°) ne se monte pas : on y glisse, à cette vitesse */
  steep: 1.1,
  slide: 3,
} as const;

const EPS = 1e-6;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** Ce qu'on monte sans sauter : en l'air ou au bord du vide, moins haut */
const climbable = (body: Body, block: Block): number =>
  body.grounded && !block.brink ? BODY.stride : BODY.step;

/** De combien un terrain en pente monte par mètre à cet endroit, vers x puis vers z */
export function slopeAt(
  { min, max, corners }: Block,
  x: number,
  z: number,
): readonly [number, number] {
  if (!corners) {
    return [0, 0];
  }
  const [w, d] = [max[0] - min[0], max[2] - min[2]];
  const [nw, ne, sw, se] = corners;
  return (x - min[0]) / w + (z - min[2]) / d <= 1
    ? [(ne - nw) / w, (sw - nw) / d]
    : [(se - sw) / w, (se - ne) / d];
}

/** Hauteur du dessus d'un bloc, au point du bloc le plus proche de (x, z) */
export function surfaceAt(block: Block, x: number, z: number): number {
  const { min, max, rise, corners } = block;
  if (corners) {
    const u = clamp((x - min[0]) / (max[0] - min[0]), 0, 1);
    const v = clamp((z - min[2]) / (max[2] - min[2]), 0, 1);
    const [nw, ne, sw, se] = corners;
    return u + v <= 1
      ? nw + u * (ne - nw) + v * (sw - nw)
      : se + (1 - u) * (sw - se) + (1 - v) * (ne - se);
  }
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
  const { x, z } = body;
  body.x += body.vx * dt;
  body.z += body.vz * dt;
  // (deux passes : dans un coin, sortir d'un mur peut faire entrer dans l'autre)
  for (let pass = 0; pass < 2; pass++) {
    for (const block of nearby(blocks, body.x, body.z)) {
      pushOut(body, block);
    }
  }
  const moved = Math.hypot(body.x - x, body.z - z);
  return fall(body, nearby(blocks, body.x, body.z), dt, moved);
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

/** Debout ici, il ne touche ni mur ni linteau ; ce qu'il a sous les pieds ne compte pas */
export function upright({ x, y, z }: Body, blocks: readonly Block[]): boolean {
  return !nearby(blocks, x, z).some((block) => {
    const { min, max } = block;
    const nx = clamp(x, min[0], max[0]);
    const nz = clamp(z, min[2], max[2]);
    return (
      min[1] < y + BODY.height - EPS &&
      surfaceAt(block, nx, nz) > y + BODY.step &&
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

/** Sur une pente trop raide, on redescend sans avoir prise ; faux si elle se monte */
function slip(body: Body, block: Block, dt: number): boolean {
  const [gx, gz] = slopeAt(block, body.x, body.z);
  const steep = Math.hypot(gx, gz);
  if (steep <= BODY.steep) {
    return false;
  }
  const [ux, uz] = [gx / steep, gz / steep];
  const back = body.vx * ux + body.vz * uz + BODY.slide;
  if (back > 0) {
    body.x -= ux * back * dt;
    body.z -= uz * back * dt;
    body.vx -= ux * back;
    body.vz -= uz * back;
    body.y -= steep * back * dt;
  }
  body.grounded = false;
  return true;
}

function fall(
  body: Body,
  blocks: readonly Block[],
  dt: number,
  moved: number,
): number {
  const before = body.y;
  let y = before + body.vy * dt;
  let ground = -Infinity;
  let under: Block | null = null;
  // Ce qu'une pente a pu monter sous un corps qui était dessus au pas d'avant
  const caught = before + moved * BODY.steep + EPS;
  let slope = -Infinity;
  for (const block of blocks) {
    const nx = clamp(body.x, block.min[0], block.max[0]);
    const nz = clamp(body.z, block.min[2], block.max[2]);
    // (le terrain porte sous le centre : une pente n'est pas un escalier)
    const reach = block.soil ? EPS : BODY.radius - 1e-4;
    if (Math.hypot(body.x - nx, body.z - nz) >= reach) {
      continue;
    }
    const top = surfaceAt(block, nx, nz);
    if (top <= before + climbable(body, block) + EPS && top > ground) {
      ground = top;
      under = block;
    }
    if ((block.rise || block.corners) && top <= caught && top > slope) {
      slope = top;
    }
    const ceiling = block.min[1] - (body.height ?? BODY.height);
    if (body.vy > 0 && before <= ceiling + EPS && y > ceiling) {
      y = ceiling;
      body.vy = 0;
    }
  }
  const wasGrounded = body.grounded;
  // Au sol, on colle aux descentes au lieu de décoller à chaque pas
  const follow = wasGrounded ? BODY.step : 0;
  body.grounded = body.vy <= 0 && y <= ground + follow + EPS;
  if (!body.grounded) {
    // Sauter en montant : l'escalier peut monter plus vite que le corps. Il le porte,
    // sans couper son élan ; on s'y pose quand le saut retombe
    body.y = body.vy > 0 ? Math.max(y, slope) : y;
    return 0;
  }
  body.y = ground;
  body.vy = 0;
  if (under?.corners && slip(body, under, dt)) {
    return 0;
  }
  const climbed = ground - (wasGrounded ? before : Math.min(before, y));
  return wasGrounded || climbed > 0 ? climbed : 0;
}
