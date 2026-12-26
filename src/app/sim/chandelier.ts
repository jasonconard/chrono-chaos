import type { Fighter } from "./fighter";
import type { Ray } from "./ray";
import type { Room } from "./room";
import { World, WorldEvent, hurt } from "./world";

export const LUSTRE = {
  gravity: 14,
  /** Temps au sol, puis pour remonter (s) */
  down: 4,
  rise: 6,
  damage: 1000,
  /** Du bas du lustre au début de sa chaîne, et le haut de celle-ci (m) */
  chain: 0.8,
  top: 8,
  /** Écart pardonné autour de la chaîne (m) */
  ease: 0.35,
} as const;

/** Un lustre au bout de sa chaîne : un tir le fait tomber */
export interface Chandelier {
  readonly x: number;
  readonly z: number;
  readonly floor: number;
  readonly hung: number;
  readonly radius: number;
  readonly chain?: number;
  readonly top?: number;
  mode: "hung" | "fall" | "down" | "rise";
  /** Hauteur du bas (m), et vitesse de chute */
  y: number;
  speed: number;
  /** Depuis quand il est dans cet état (s) */
  since: number;
  /** Qui l'a fait tomber */
  by: Fighter | null;
}

type Emit = (event: WorldEvent) => void;

export const createChandelier = ({ chandelier }: Room): Chandelier | null =>
  chandelier
    ? {
        ...chandelier,
        ...{ mode: "hung", y: chandelier.hung, speed: 0, since: 0, by: null },
      }
    : null;

export function hangUp(one: Chandelier): void {
  Object.assign(one, { mode: "hung", y: one.hung, speed: 0, since: 0 });
  one.by = null;
}

/** Ce tir passe-t-il par la chaîne avant de s'arrêter à `far` mètres ? */
function touches(one: Chandelier, ray: Ray, far: number): boolean {
  const flat = ray.dx ** 2 + ray.dz ** 2;
  if (flat < 1e-6) {
    return false;
  }
  const t = ((one.x - ray.x) * ray.dx + (one.z - ray.z) * ray.dz) / flat;
  const gap = Math.hypot(
    ray.x + ray.dx * t - one.x,
    ray.z + ray.dz * t - one.z,
  );
  const y = ray.y + ray.dy * t;
  return (
    t > 0 &&
    t <= far &&
    gap <= LUSTRE.ease &&
    y > one.y + (one.chain ?? LUSTRE.chain) &&
    y < (one.top ?? LUSTRE.top)
  );
}

/** Un tir est passé par là. En ligne, l'hôte seul en décide. */
export function tryChain(
  { chandelier, mirror, match }: World,
  by: Fighter,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  if (
    chandelier?.mode === "hung" &&
    !mirror &&
    !match?.over &&
    touches(chandelier, ray, far)
  ) {
    snap(chandelier, by);
    emit({ type: "snap", by });
  }
}

export function snap(one: Chandelier, by: Fighter): void {
  one.mode = "fall";
  one.since = one.speed = 0;
  one.by = by;
}

export function stepChandelier(world: World, dt: number, emit: Emit): void {
  const { chandelier: one, fighters, mirror } = world;
  if (!one || one.mode === "hung") {
    return;
  }
  one.since += dt;
  if (one.mode === "fall") {
    one.speed += LUSTRE.gravity * dt;
    one.y -= one.speed * dt;
    if (one.y > one.floor) {
      return;
    }
    one.y = one.floor;
    one.mode = "down";
    one.since = 0;
    emit({ type: "crash" });
    for (const who of fighters) {
      const { x, y, z } = who.body;
      const under = Math.hypot(x - one.x, z - one.z) < one.radius;
      if (
        !mirror &&
        one.by &&
        under &&
        y < one.floor + 2 &&
        y > one.floor - 1
      ) {
        hurt(world, who, one.by, "head", "R", LUSTRE.damage, emit, "crush");
      }
    }
  } else if (one.mode === "down") {
    if (one.since >= LUSTRE.down) {
      one.mode = "rise";
      one.since = 0;
    }
  } else {
    const k = Math.min(1, one.since / LUSTRE.rise);
    one.y = one.floor + (one.hung - one.floor) * k;
    if (k === 1) {
      hangUp(one);
    }
  }
}
