import type { Fighter } from "./fighter";
import type { Ray } from "./ray";
import { castRay } from "./ray";
import { heftIn } from "./player";
import { hitTarget } from "./targets";
import { ShotHit, trace } from "./trace";
import { WeaponDef, BOW, areaOf, damageAt, flightOf } from "./weapon";
import { blastAt, explode } from "./blast";
import { shootCars } from "./cars";
import { layMine, shootMines } from "./mines";
import { tryChain } from "./chandelier";
import { tryKettle } from "./kettle";
import { shootCameras } from "./screens";
import { hitLenses } from "./watchers";
import { shootSwitches } from "./switches";
import { tryPulley } from "./trap";
import { shootGlass } from "./glass";
import { provoke } from "./cats";
import { shootProps } from "./props";
import { plant } from "./quiver";
import { World, WorldEvent, hurt } from "./world";

/** Ce qu'il faut savoir d'une flèche une fois arrivée */
export interface Dart {
  /** Numéro donné par la partie du tireur : il la désigne à travers le réseau */
  id: number;
  /** L'arme qui l'a lancée, et sa force (0 à 1) */
  def: WeaponDef;
  power: number;
  /** Hauteur du sol sous le tireur, au départ (m) */
  floor: number;
}

/** Une flèche en vol */
export interface Arrow extends Dart {
  live: boolean;
  by: Fighter | null;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  /** Une grenade qui a fini de rouler */
  still: boolean;
  /** Murs déjà touchés, pour ce qui a un nombre de rebonds compté */
  bounced: number;
}

const COUNT = 24;
/** Perdue au-delà (s) */
const LIFE = 4;

type Emit = (event: WorldEvent) => void;

export const createArrows = (): Arrow[] =>
  Array.from({ length: COUNT }, () => ({
    ...{ live: false, id: 0, by: null, def: BOW, power: 0, floor: 0, age: 0 },
    ...{ still: false, bounced: 0 },
    ...{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
  }));

/** Tirée d'en haut, elle fait plus mal : par mètre de haut, et au plus */
const HEIGHT = { each: 0.08, most: 0.4 } as const;

/**
 * Dégâts d'une flèche, selon la charge et la hauteur du tireur au-dessus de `floor`, le
 * sol de celui qu'elle touche ; une bombe ou une bille font toujours aussi mal, une peluche
 * perd sa force avec la distance (`far`, du tireur à celui qu'elle touche)
 */
export function damageOf(
  { def, power, floor: from }: Dart,
  floor: number,
  far = 0,
) {
  if (areaOf(def) > 0 || !def.charge) {
    return damageAt(def, far);
  }
  const high = Math.max(0, from - floor);
  return def.damage * power * (1 + Math.min(HEIGHT.most, high * HEIGHT.each));
}

/** Lance une flèche ; `id` : son numéro, si elle vient d'un autre appareil */
export function loose(
  { arrows }: World,
  by: Fighter,
  from: Ray,
  power: number,
  emit: Emit,
  id?: number,
): void {
  const { def } = by.weapon;
  const flight = flightOf(def, power);
  if (!flight) {
    return;
  }
  // (toutes prises : la plus ancienne est reprise)
  const arrow = arrows.reduce((best, next) =>
    best.live && (!next.live || next.age > best.age) ? next : best,
  );
  const { speed } = flight;
  const last = arrows.reduce((most, a) => Math.max(most, a.id), 0);
  Object.assign(arrow, {
    ...{ live: true, id: id ?? last + 1, by, def, power, age: 0 },
    ...{ floor: by.body.y, still: false, bounced: 0 },
    ...{ x: from.x, y: from.y, z: from.z },
    ...{ vx: from.dx * speed, vy: from.dy * speed, vz: from.dz * speed },
  });
  emit({ type: "loose", by, arrow });
}

/** Sous cette vitesse, une grenade ne roule plus (m/s) */
const SLUGGISH = 1.2;

/** Ce qui rebondit : une grenade, ou celle que la visée imagine */
export type Bouncer = Pick<
  Arrow,
  "x" | "y" | "z" | "vx" | "vy" | "vz" | "still"
>;

/** Le long d'une paroi, ce qu'une grenade garde de sa vitesse */
const GLIDE = 0.8;

/** Elle repart de la paroi, plus lentement ; `glide` : ce qu'elle garde en glissant */
export function rebound(
  arrow: Bouncer,
  { x, y, z, nx, ny, nz }: Ray & { nx: number; ny: number; nz: number },
  keep: number,
  glide: number = GLIDE,
): void {
  const into = arrow.vx * nx + arrow.vy * ny + arrow.vz * nz;
  arrow.x = x + nx * 0.05;
  arrow.y = y + ny * 0.05;
  arrow.z = z + nz * 0.05;
  // (elle glisse le long de la paroi mieux qu'elle n'en rebondit)
  arrow.vx = (arrow.vx - into * nx) * glide - into * nx * keep;
  arrow.vy = (arrow.vy - into * ny) * glide - into * ny * keep;
  arrow.vz = (arrow.vz - into * nz) * glide - into * nz * keep;
  if (ny > 0.7 && Math.hypot(arrow.vx, arrow.vy, arrow.vz) < SLUGGISH) {
    arrow.vx = arrow.vy = arrow.vz = 0;
    arrow.still = true;
  }
}

/** Ce qu'elle rencontre ; une mine ignore les gens */
export function meet(
  world: World,
  by: Fighter,
  { trap }: WeaponDef,
  along: Ray,
  range: number,
): ShotHit | null {
  if (!trap) {
    return trace(world, by, along, range);
  }
  const wall = castRay(along, world.room.blocks, [], range);
  return wall && { ...wall, fighter: null, zone: null, side: "R" };
}

/** Sa mèche est finie : elle explose où elle est */
function burst(world: World, by: Fighter, arrow: Arrow, emit: Emit): void {
  const { def, x, y, z } = arrow;
  arrow.live = false;
  emit({ type: "burst", by, def, x, y, z });
  blastAt(world, by, def, { x, y, z, nx: 0, ny: 1, nz: 0 }, null, emit);
}

const ray: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

export function stepArrows(world: World, dt: number, emit: Emit): void {
  const weight = heftIn(world.room);
  for (const arrow of world.arrows) {
    const { by } = arrow;
    if (!arrow.live || !by) {
      continue;
    }
    arrow.age += dt;
    const { flight } = arrow.def;
    if (flight?.fuse && arrow.age >= flight.fuse) {
      burst(world, by, arrow, emit);
      continue;
    }
    if (arrow.still) {
      continue;
    }
    arrow.vy -= (arrow.def.charge ?? flight)!.fall * weight * dt;
    const speed = Math.hypot(arrow.vx, arrow.vy, arrow.vz);
    ray.x = arrow.x;
    ray.y = arrow.y;
    ray.z = arrow.z;
    ray.dx = arrow.vx / speed;
    ray.dy = arrow.vy / speed;
    ray.dz = arrow.vz / speed;
    const hit = meet(world, by, arrow.def, ray, speed * dt);
    tryChain(world, by, ray, hit?.t ?? speed * dt, emit);
    tryKettle(world, by, ray, hit?.t ?? speed * dt, emit);
    tryPulley(world, by, ray, hit?.t ?? speed * dt, emit);
    shootSwitches(world, by, ray, hit?.t ?? speed * dt, emit);
    shootCameras(world, by, ray, hit?.t ?? speed * dt, emit);
    hitLenses(world, by, ray, hit?.t ?? speed * dt, emit);
    shootGlass(world, by, ray, hit?.t ?? speed * dt, emit);
    shootProps(world, by, ray, hit?.t ?? speed * dt, emit);
    provoke(world, by, ray, hit?.t ?? speed * dt, emit);
    shootMines(world, ray, hit?.t ?? speed * dt, emit);
    arrow.x += arrow.vx * dt;
    arrow.y += arrow.vy * dt;
    arrow.z += arrow.vz * dt;
    if (!hit) {
      arrow.live = arrow.age < LIFE;
      continue;
    }
    const { bounce, bounces } = flight ?? {};
    const worn = bounces !== undefined && arrow.bounced >= bounces;
    if (bounce && !worn && !hit.fighter && !hit.target) {
      const loud = speed > 3;
      arrow.bounced++;
      // (compté, le rebond est celui d'un miroir : on doit pouvoir le calculer)
      const glide = bounces === undefined ? GLIDE : bounce;
      rebound(arrow, { ...ray, ...hit }, bounce, glide);
      if (loud) {
        emit({ type: "bounce", by, arrow, x: hit.x, y: hit.y, z: hit.z });
      }
      continue;
    }
    arrow.live = false;
    if (arrow.def.trap) {
      // (en ligne, l'hôte la pose et le raconte)
      if (!world.mirror) {
        layMine(world, by, hit, emit);
      }
      continue;
    }
    plant(world, arrow.def, ray, hit);
    // (celle d'un autre appareil : c'est lui qui dira qui est touché)
    if (hit.fighter && by.remote) {
      continue;
    }
    const below = hit.fighter?.body ?? hit.target ?? by.body;
    const gone = Math.hypot(hit.x - by.body.x, hit.z - by.body.z);
    const damage = damageOf(arrow, below.y, gone);
    const down = hit.target !== null && hitTarget(hit.target, damage, hit.bull);
    world.downs += down ? 1 : 0;
    emit({ type: "strike", by, arrow, hit, down });
    if (hit.fighter && hit.zone && !world.mirror && !arrow.def.lure) {
      hurt(world, hit.fighter, by, hit.zone, hit.side, damage, emit);
    }
    if (!arrow.def.lure) {
      shootCars(world, by, ray, hit.t, damage, emit);
    }
    explode(world, by, arrow, hit, emit);
  }
}
