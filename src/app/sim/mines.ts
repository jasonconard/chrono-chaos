import { blastAt } from "./blast";
import { BODY } from "./collide";
import type { Fighter } from "./fighter";
import { Ray, castRay } from "./ray";
import { ARMS } from "./armory";
import { WeaponDef } from "./weapon";
import { World, WorldEvent } from "./world";

export const MINE = {
  /** Posées à la fois : au-delà, la plus ancienne disparaît */
  most: 10,
  /** Temps avant que le rayon s'allume (s) */
  arm: 1,
  /** Longueur du rayon, au plus (m) */
  beam: 14,
  /** Distance pour la poser (m) */
  reach: 2.6,
  /** Taille à toucher d'un tir (m) */
  size: 0.17,
} as const;

interface Surface {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
}

/** Collée à une paroi : un rayon part droit devant elle, jusqu'au prochain obstacle */
export interface Mine {
  live: boolean;
  by: Fighter | null;
  def: WeaponDef;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  length: number;
  age: number;
}

type Emit = (event: WorldEvent) => void;

export const createMines = (): Mine[] =>
  Array.from({ length: MINE.most }, () => ({
    ...{ live: false, by: null, def: ARMS.mine, length: 0, age: 0 },
    ...{ x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0 },
  }));

/** La paroi devant lui, sinon le sol à ses pieds ; nulle au-dessus du vide */
export function surfaceFor(world: World, sight: Ray): Surface | null {
  const { blocks } = world.room;
  const ahead = castRay(sight, blocks, [], MINE.reach);
  if (ahead) {
    return ahead;
  }
  const far = 0.8;
  const from = {
    ...{ x: sight.x + sight.dx * far, y: sight.y, z: sight.z + sight.dz * far },
    ...{ dx: 0, dy: -1, dz: 0 },
  };
  return castRay(from, blocks, [], MINE.reach);
}

/** La colle là. Seul l'hôte pose, puis il raconte. */
export function layMine(
  world: World,
  by: Fighter,
  spot: Surface,
  emit: Emit,
): void {
  const { mines } = world;
  const age = (m: Mine) => (m.live ? m.age : Infinity);
  const mine = mines.reduce((a, b) => (age(b) > age(a) ? b : a));
  setMine(world, mines.indexOf(mine), by, spot, emit);
}

export function setMine(
  world: World,
  at: number,
  by: Fighter,
  { x, y, z, nx, ny, nz }: Surface,
  emit: Emit,
): void {
  const mine = world.mines[at];
  if (!mine) {
    return;
  }
  const lift = 0.04;
  const from = { x: x + nx * lift, y: y + ny * lift, z: z + nz * lift };
  const ray = { ...from, dx: nx, dy: ny, dz: nz };
  const wall = castRay(ray, world.room.blocks, [], MINE.beam);
  Object.assign(mine, { ...from, nx, ny, nz, by, live: true, age: 0 });
  mine.length = wall?.t ?? MINE.beam;
  emit({ type: "mine", by, at });
}

/** Elle saute ; les mines voisines suivent, chez l'hôte */
export function trigger(world: World, at: number, emit: Emit): void {
  const mine = world.mines[at];
  if (!mine?.live || !mine.by) {
    return;
  }
  mine.live = false;
  const { by, def, x, y, z } = mine;
  emit({ type: "boom", by, at, def, x, y, z });
  blastAt(world, by, def, mine, null, emit);
}

/** Un corps coupe-t-il le rayon ? */
function cut({ alive, body }: Fighter, m: Mine): boolean {
  if (!alive) {
    return false;
  }
  // Le point du rayon le plus proche de l'axe du corps
  const flat = m.nx * m.nx + m.nz * m.nz;
  const along =
    flat > 0.01
      ? ((body.x - m.x) * m.nx + (body.z - m.z) * m.nz) / flat
      : (body.y + 0.6 - m.y) * m.ny;
  const t = Math.min(m.length, Math.max(0, along));
  const gap = Math.hypot(m.x + m.nx * t - body.x, m.z + m.nz * t - body.z);
  const up = m.y + m.ny * t - body.y;
  const tall = BODY.height - body.stance.drop;
  return gap < BODY.radius && up > -0.05 && up < tall;
}

export function stepMines(world: World, dt: number, emit: Emit): void {
  world.mines.forEach((mine, at) => {
    if (!mine.live) {
      return;
    }
    mine.age += dt;
    const armed = mine.age >= MINE.arm && !world.mirror;
    if (armed && world.fighters.some((who) => cut(who, mine))) {
      trigger(world, at, emit);
    }
  });
}

/** Un tir passé par là fait sauter celles qu'il touche */
export function shootMines(
  world: World,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  if (world.mirror) {
    return;
  }
  world.mines.forEach((m, at) => {
    if (!m.live) {
      return;
    }
    const [x, y, z] = [m.x - ray.x, m.y - ray.y, m.z - ray.z];
    const t = x * ray.dx + y * ray.dy + z * ray.dz;
    const off = Math.hypot(x - ray.dx * t, y - ray.dy * t, z - ray.dz * t);
    if (t > 0 && t < far + MINE.size && off < MINE.size) {
      trigger(world, at, emit);
    }
  });
}

/** Une explosion en entraîne d'autres */
export function blastMines(
  world: World,
  { x, y, z }: { x: number; y: number; z: number },
  reach: number,
  emit: Emit,
): void {
  world.mines.forEach((m, at) => {
    if (m.live && Math.hypot(m.x - x, m.y - y, m.z - z) < reach) {
      trigger(world, at, emit);
    }
  });
}
