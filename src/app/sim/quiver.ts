import { lacks, loot } from "./arsenal";
import { ARMS } from "./armory";
import type { Fighter } from "./fighter";
import type { ShotHit } from "./trace";
import { BOW, WeaponDef } from "./weapon";
import { manning } from "./turret";
import type { World, WorldEvent } from "./world";

export const STUCK = {
  /** Plantées à la fois : au-delà, la plus ancienne disparaît */
  most: 24,
  /** Temps avant de disparaître (s) */
  stay: 40,
  /** On ne la reprend pas à l'instant où elle se plante (s) */
  rest: 0.5,
  /** Distance pour la reprendre, et hauteur au-dessous et au-dessus des pieds (m) */
  reach: 1.1,
  low: 0.6,
  high: 2.4,
} as const;

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Une flèche ou un carreau planté dans le décor. Chaque appareil plante les siennes ;
 * l'hôte seul dit qui en reprend une, et où : leur rang peut différer d'un écran à l'autre.
 */
export interface Stuck {
  def: WeaponDef;
  x: number;
  y: number;
  z: number;
  /** Sens du vol */
  dx: number;
  dy: number;
  dz: number;
  /** Vers où regarde la paroi */
  nx: number;
  nz: number;
  /** Temps avant de disparaître (s) ; 0 : place libre */
  left: number;
  /** Change à chaque flèche plantée ici */
  stamp: number;
}

/** L'arc et l'arbalète : leurs munitions restent entières */
export const sticks = (def: WeaponDef): boolean =>
  def === BOW || def === ARMS.crossbow;

export const createStuck = (): Stuck[] =>
  Array.from({ length: STUCK.most }, () => ({
    ...{ def: BOW, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: -1 },
    ...{ nx: 0, nz: 0, left: 0, stamp: 0 },
  }));

/** Un tir venu de `from` s'arrête dans le décor */
export function plant(
  { stuck }: World,
  def: WeaponDef,
  from: Point,
  hit: ShotHit | null,
): void {
  if (!hit?.block || !sticks(def)) {
    return;
  }
  const slot = stuck.reduce((a, b) => (b.left < a.left ? b : a));
  const { x, y, z, nx, nz } = hit;
  const [dx, dy, dz] = [x - from.x, y - from.y, z - from.z];
  const far = Math.hypot(dx, dy, dz) || 1;
  Object.assign(slot, {
    ...{ def, x, y, z, nx, nz, left: STUCK.stay, stamp: slot.stamp + 1 },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  });
}

/** Seulement du côté où elle dépasse : pas à travers le mur */
function within({ alive, body }: Fighter, s: Stuck): boolean {
  const [dx, up, dz] = [body.x - s.x, s.y - body.y, body.z - s.z];
  return (
    alive &&
    up > -STUCK.low &&
    up < STUCK.high &&
    Math.hypot(dx, dz) < STUCK.reach &&
    dx * s.nx + dz * s.nz > -0.2
  );
}

/** Rend vrai si une autre arme passe dans sa main */
function refund(who: Fighter, def: WeaponDef): boolean {
  const before = who.weapon.def;
  loot(who, def, 1);
  return who.weapon.def !== before;
}

/** Celui qui porte l'arme et manque de flèches les reprend en passant */
export function gather(
  world: World,
  dt: number,
  emit: (event: WorldEvent) => void,
): void {
  for (const s of world.stuck) {
    if (s.left <= 0) {
      continue;
    }
    s.left = Math.max(0, s.left - dt);
    if (world.mirror || s.left > STUCK.stay - STUCK.rest) {
      continue;
    }
    const who = world.fighters.find(
      (f) => !f.feral && within(f, s) && !manning(world, f) && lacks(f, s.def),
    );
    if (who) {
      s.left = 0;
      const { def, x, y, z } = s;
      emit({ type: "fetch", who, def, x, y, z, hand: refund(who, def) });
    }
  }
}

/** L'hôte annonce que `who` a repris celle-ci */
export function fetched(
  world: World,
  who: Fighter,
  def: WeaponDef,
  { x, y, z }: Point,
): boolean {
  const near = world.stuck.find(
    (s) =>
      s.left > 0 &&
      s.def === def &&
      Math.hypot(s.x - x, s.y - y, s.z - z) < 0.5,
  );
  if (near) {
    near.left = 0;
  }
  return refund(who, def);
}
