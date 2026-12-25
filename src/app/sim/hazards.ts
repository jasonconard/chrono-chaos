import type { Dart } from "./arrows";
import type { Fighter } from "./fighter";
import { castRay } from "./ray";
import { WeaponDef } from "./weapon";
import { ARMS } from "./armory";
import { WATER, depthAt } from "./water";
import { World, WorldEvent, hurt } from "./world";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Une flaque de feu au sol, réutilisée */
export interface Fire {
  /** Temps avant de s'éteindre (s) ; 0 : place libre */
  left: number;
  by: Fighter | null;
  def: WeaponDef;
  x: number;
  y: number;
  z: number;
  radius: number;
  /** Temps avant la prochaine brûlure (s) */
  next: number;
}

/** Un nuage qui cache la vue, réutilisé */
export interface Cloud {
  left: number;
  x: number;
  y: number;
  z: number;
  radius: number;
}

const FIRES = 6;
const CLOUDS = 4;
/** Entre deux brûlures (s) */
const TICK = 0.5;
/** Au-dessus de la flaque, on ne brûle plus (m) */
const FLAMES = 1.1;
/** Le nuage : durée (s), rayon, et distance devant celui qui le crache (m) */
export const CLOUD = { last: 6, radius: 2.4, ahead: 2.6 } as const;

type Emit = (event: WorldEvent) => void;

export const createFires = (): Fire[] =>
  Array.from({ length: FIRES }, () => ({
    ...{ left: 0, by: null, def: ARMS.molotov, x: 0, y: 0, z: 0 },
    ...{ radius: 0, next: 0 },
  }));

export const createClouds = (): Cloud[] =>
  Array.from({ length: CLOUDS }, () => ({
    ...{ left: 0, x: 0, y: 0, z: 0, radius: CLOUD.radius },
  }));

/** Une place libre, sinon la plus ancienne */
const spare = <T extends { left: number }>(all: readonly T[]): T =>
  all.reduce((a, b) => (b.left < a.left ? b : a));

/** Une bouteille s'est brisée là : le feu coule jusqu'au sol, juste en dessous */
export function ignite(
  world: World,
  by: Fighter,
  { def }: Pick<Dart, "def">,
  hit: Point & { nx: number; ny: number; nz: number },
  emit: Emit,
): void {
  if (!def.fire) {
    return;
  }
  const from = {
    ...{ x: hit.x + hit.nx * 0.25, z: hit.z + hit.nz * 0.25 },
    y: hit.y + Math.max(0, hit.ny) * 0.2 + 0.1,
  };
  const down = { ...from, dx: 0, dy: -1, dz: 0 };
  const floor = castRay(down, world.room.blocks, [], 14);
  // (dans l'eau, il ne prend pas)
  if (!floor || depthAt(world.room, floor.x, floor.y, floor.z) > WATER.wade) {
    return;
  }
  const fire = spare(world.fires);
  const { radius, last } = def.fire;
  Object.assign(fire, { by, def, radius, left: last, next: 0.15 });
  Object.assign(fire, { x: from.x, y: floor.y, z: from.z });
  emit({ type: "ignite", by, at: world.fires.indexOf(fire) });
}

/** Le nuage de l'extincteur, devant lui ; il éteint le feu */
export function puff(world: World, by: Fighter, emit: Emit): void {
  const { x, y, z, yaw } = by.body;
  const [dx, dz] = [-Math.sin(yaw), -Math.cos(yaw)];
  const ray = { x, y: y + 1.2, z, dx, dy: 0, dz };
  const wall = castRay(ray, world.room.blocks, [], CLOUD.ahead);
  const far = Math.max(0, (wall?.t ?? CLOUD.ahead) - 0.4);
  const cloud = spare(world.clouds);
  Object.assign(cloud, { left: CLOUD.last, radius: CLOUD.radius });
  Object.assign(cloud, { x: x + dx * far, y: y + 1.2, z: z + dz * far });
  for (const fire of world.fires) {
    const gap = Math.hypot(fire.x - cloud.x, fire.z - cloud.z);
    if (Math.abs(fire.y - y) < 2 && gap < cloud.radius + fire.radius * 0.5) {
      fire.left = 0;
    }
  }
  emit({ type: "cloud", by, at: world.clouds.indexOf(cloud) });
}

export const inFire = ({ body }: Fighter, fire: Fire, margin = 0): boolean =>
  fire.left > 0 &&
  body.y > fire.y - 0.4 &&
  body.y < fire.y + FLAMES &&
  Math.hypot(body.x - fire.x, body.z - fire.z) < fire.radius + margin;

export function stepHazards(world: World, dt: number, emit: Emit): void {
  for (const cloud of world.clouds) {
    cloud.left = Math.max(0, cloud.left - dt);
  }
  for (const fire of world.fires) {
    if (fire.left <= 0) {
      continue;
    }
    fire.left = Math.max(0, fire.left - dt);
    fire.next -= dt;
    if (fire.next > 0) {
      continue;
    }
    fire.next += TICK;
    const { by, def } = fire;
    if (!by || world.mirror) {
      continue;
    }
    const damage = (def.fire?.burn ?? 0) * TICK;
    for (const who of world.fighters) {
      if (who.alive && inFire(who, fire)) {
        hurt(world, who, by, "leg", "R", damage, emit, "burn");
      }
    }
  }
}

/** Le regard d'ici à là se perd dans un nuage */
export function hazy(
  clouds: readonly Cloud[],
  from: Point,
  to: Point,
): boolean {
  return clouds.some(({ left, x, y, z, radius }) => {
    if (left <= 0) {
      return false;
    }
    const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
    const along = dx * dx + dy * dy + dz * dz || 1;
    const raw =
      ((x - from.x) * dx + (y - from.y) * dy + (z - from.z) * dz) / along;
    const k = Math.min(1, Math.max(0, raw));
    const off = Math.hypot(
      from.x + dx * k - x,
      from.y + dy * k - y,
      from.z + dz * k - z,
    );
    return off < radius * 0.75;
  });
}
