import type { Fighter } from "./fighter";
import type { Ray } from "./ray";
import { hitTarget } from "./targets";
import { trace } from "./trace";
import { Charge, WeaponDef, BOW } from "./weapon";
import { explode } from "./blast";
import { tryChain } from "./chandelier";
import { shootGlass } from "./glass";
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
}

const COUNT = 24;
/** Perdue au-delà (s) */
const LIFE = 4;

type Emit = (event: WorldEvent) => void;

export const createArrows = (): Arrow[] =>
  Array.from({ length: COUNT }, () => ({
    ...{ live: false, id: 0, by: null, def: BOW, power: 0, floor: 0, age: 0 },
    ...{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
  }));

/** Tirée d'en haut, elle fait plus mal : par mètre de haut, et au plus */
const HEIGHT = { each: 0.08, most: 0.4 } as const;

/**
 * Dégâts d'une flèche, selon la charge et la hauteur du tireur au-dessus de `floor`, le
 * sol de celui qu'elle touche ; une bombe fait toujours aussi mal
 */
export function damageOf({ def, power, floor: from }: Dart, floor: number) {
  if (def.blast) {
    return def.damage;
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
  if (!def.charge) {
    return;
  }
  // (toutes prises : la plus ancienne est reprise)
  const arrow = arrows.reduce((best, next) =>
    best.live && (!next.live || next.age > best.age) ? next : best,
  );
  const speed = launchSpeed(def.charge, power);
  const last = arrows.reduce((most, a) => Math.max(most, a.id), 0);
  Object.assign(arrow, {
    ...{ live: true, id: id ?? last + 1, by, def, power, age: 0 },
    ...{ floor: by.body.y },
    ...{ x: from.x, y: from.y, z: from.z },
    ...{ vx: from.dx * speed, vy: from.dy * speed, vz: from.dz * speed },
  });
  emit({ type: "loose", by, arrow });
}

export const launchSpeed = ({ speed: [slow, fast] }: Charge, power: number) =>
  slow + (fast - slow) * power;

const ray: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

export function stepArrows(world: World, dt: number, emit: Emit): void {
  for (const arrow of world.arrows) {
    const { by } = arrow;
    if (!arrow.live || !by) {
      continue;
    }
    arrow.age += dt;
    arrow.vy -= (arrow.def.charge?.fall ?? 0) * dt;
    const speed = Math.hypot(arrow.vx, arrow.vy, arrow.vz);
    ray.x = arrow.x;
    ray.y = arrow.y;
    ray.z = arrow.z;
    ray.dx = arrow.vx / speed;
    ray.dy = arrow.vy / speed;
    ray.dz = arrow.vz / speed;
    const hit = trace(world, by, ray, speed * dt);
    tryChain(world, by, ray, hit?.t ?? speed * dt, emit);
    shootGlass(world, ray, hit?.t ?? speed * dt, emit);
    shootProps(world, ray, hit?.t ?? speed * dt, emit);
    arrow.x += arrow.vx * dt;
    arrow.y += arrow.vy * dt;
    arrow.z += arrow.vz * dt;
    if (!hit) {
      arrow.live = arrow.age < LIFE;
      continue;
    }
    arrow.live = false;
    plant(world, arrow.def, ray, hit);
    // (celle d'un autre appareil : c'est lui qui dira qui est touché)
    if (hit.fighter && by.remote) {
      continue;
    }
    const below = hit.fighter?.body ?? hit.target ?? by.body;
    const damage = damageOf(arrow, below.y);
    const down = hit.target !== null && hitTarget(hit.target, damage, hit.bull);
    world.downs += down ? 1 : 0;
    emit({ type: "strike", by, arrow, hit, down });
    if (hit.fighter && hit.zone && !world.mirror) {
      hurt(world, hit.fighter, by, hit.zone, hit.side, damage, emit);
    }
    explode(world, by, arrow, hit, emit);
  }
}
