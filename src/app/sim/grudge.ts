import type { Fighter } from "./fighter";
import { HORDE } from "./horde";
import type { Level } from "./level";
import { faces, knock } from "./perks";
import type { Ray } from "./ray";
import { SINK, type Stunt } from "./stunt";
import { type World, type WorldEvent, hurt } from "./world";
import type { ZoneHit } from "./zones";

export { SINK };

const FORCES: Readonly<Record<Level, number>> = {
  ...{ easy: 0.7, normal: 1, hard: 1.4 },
};
/** Autour de la proie, à partir de son dos (rad) */
const ROUND = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, Math.PI] as const;

type Emit = (event: WorldEvent) => void;
type Who = Pick<Fighter, "stunt">;
interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export type GrudgeEvent =
  /** Ses cheveux s'étalent là : elle va en surgir */
  | { type: "pool"; by: Fighter; to: Spot }
  /** Son masque se fend */
  | { type: "crack"; who: Fighter };

/** Elle s'enfonce, elle est sous l'encre, ou elle surgit */
export function phaseOf({ stunt }: Who): "dive" | "under" | "surge" | null {
  if (stunt?.perk !== "sink" || stunt.since === null) {
    return null;
  }
  const { windup, pool } = SINK;
  return stunt.since < windup
    ? "dive"
    : stunt.since < windup + pool
      ? "under"
      : "surge";
}

/** Sa flaque, et ce qu'elle a déjà de sa taille (0 à 1) ; nul s'il n'y en a pas */
export function poolOf(who: Who): (Spot & { readonly grown: number }) | null {
  const to = who.stunt?.to;
  return to && phaseOf(who) === "under"
    ? { ...to, grown: (who.stunt!.since! - SINK.windup) / SINK.pool }
    : null;
}

/** De combien elle est enfoncée dans le sol, de 0 à 1 */
export function depthOf(who: Who): number {
  const phase = phaseOf(who);
  const since = who.stunt?.since ?? 0;
  const { windup, pool } = SINK;
  const part = (from: number, time: number) =>
    Math.max(0, Math.min(1, (since - from) / time));
  return phase === "dive"
    ? part(windup - 0.45, 0.45) ** 2
    : phase === "under"
      ? 1
      : phase === "surge"
        ? 1 - part(windup + pool, 0.2)
        : 0;
}

/** Son masque a perdu son éclat */
export const crackOf = ({ stunt }: Who): boolean =>
  stunt?.perk === "sink" &&
  stunt.dry &&
  (stunt.crack === null || stunt.crack >= SINK.split);

/** Un tir dans la flaque, seul endroit où la toucher quand elle est dessous */
export function rayPool(ray: Ray, who: Who, out: ZoneHit): boolean {
  const pool = poolOf(who);
  if (!pool || ray.dy >= 0) {
    return false;
  }
  const t = (pool.y + 0.03 - ray.y) / ray.dy;
  const far = Math.hypot(
    ray.x + ray.dx * t - pool.x,
    ray.z + ray.dz * t - pool.z,
  );
  if (t < 0 || far > SINK.touch) {
    return false;
  }
  Object.assign(out, { t, zone: "torso", side: "R", nx: 0, ny: 1, nz: 0 });
  return true;
}

/** Ce que les lumières perdent là, de 0 à 1, quand elle prépare son coup tout près */
export function gloomAt(
  fighters: readonly Fighter[],
  { x, z }: { readonly x: number; readonly z: number },
): number {
  let most = 0;
  for (const who of fighters) {
    const phase = who.alive ? phaseOf(who) : null;
    if (phase === "dive" || phase === "under") {
      const far = Math.hypot(who.body.x - x, who.body.z - z);
      const near = Math.min(1, Math.max(0, 1.6 - (1.6 * far) / SINK.gloom));
      most = Math.max(most, near * Math.min(1, who.stunt!.since! / 0.5));
    }
  }
  return most;
}

/** Son masque se fend : elle a tout son temps, puis surgit coup sur coup */
export function crack({ stunt }: Fighter): void {
  Object.assign(stunt!, { dry: true, crack: 0, since: null });
  Object.assign(stunt!, { to: null, daze: null });
}

/** Ses cheveux s'étalent là ; elle est déjà dessous */
export function pour({ stunt }: Fighter, to: Spot): void {
  Object.assign(stunt!, { since: SINK.windup, done: false, to });
}

/** Vrai tant que son masque se fend */
export function cracking(stunt: Stunt, dt: number): boolean {
  if (stunt.crack === null) {
    return false;
  }
  stunt.crack += dt;
  stunt.crack = stunt.crack >= SINK.crack ? null : stunt.crack;
  return stunt.crack !== null;
}

/** Son geste avance, ou commence ; `rest` : selon la difficulté */
export function stepGrudge(
  world: World,
  who: Fighter,
  prey: Fighter | null,
  dt: number,
  emit: Emit,
  rest: number,
): void {
  const stunt = who.stunt!;
  if (stunt.crack !== null) {
    if (!cracking(stunt, dt)) {
      begin(who, SINK.flurry, emit);
    }
    return;
  }
  const phase = phaseOf(who);
  const half = HORDE.health.rancune / 2;
  if (!stunt.dry && who.health <= half && phase !== "under") {
    crack(who);
    return emit({ type: "crack", who });
  }
  if (phase === null) {
    stunt.wait = Math.max(0, stunt.wait - dt);
    if (stunt.wait > 0 || !prey || !who.body.grounded) {
      return;
    }
    const gap = gapOf(who, prey);
    if (gap < SINK.near || gap > SINK.far) {
      return;
    }
    if (reaches(world, who, prey.body)) {
      return begin(who, 1, emit);
    }
    // (chercher un chemin coûte : pas à chaque pas)
    stunt.wait = 0.7;
    return;
  }
  stunt.since! += dt;
  const { windup, pool, strike, length } = SINK;
  const { since } = stunt;
  if (phase === "dive" && since! >= windup) {
    return sink(world, who, prey, emit);
  }
  if (phase !== "dive" && prey && since! < windup + pool + strike) {
    face(who, prey);
  }
  if (!stunt.done && since! >= windup + pool + strike) {
    stunt.done = true;
    return maul(world, who, emit);
  }
  if (since! < length) {
    return;
  }
  stunt.left--;
  if (stunt.left > 0) {
    return sink(world, who, prey, emit);
  }
  Object.assign(stunt, { since: null, to: null, left: 0, wait: rest });
}

function begin(by: Fighter, left: number, emit: Emit): void {
  Object.assign(by.stunt!, { since: 0, done: false, to: null, left });
  emit({ type: "stunt", by, perk: "sink" });
}

/** Elle passe sous l'encre, et déjà près de sa proie */
function sink(
  world: World,
  by: Fighter,
  prey: Fighter | null,
  emit: Emit,
): void {
  const { body } = by;
  const { x, y, z } = body;
  const to = (prey && exit(world, by, prey)) ?? { x, y, z };
  pour(by, to);
  Object.assign(body, { ...to, vx: 0, vy: 0, vz: 0, eyeLag: 0 });
  // (son chemin partait de l'endroit d'avant)
  by.brain?.path.splice(0);
  emit({ type: "pool", by, to });
}

/** Où surgir : dans le dos si possible, sans mur entre elles, ni talisman en travers */
function exit(world: World, by: Fighter, prey: Fighter): Spot | null {
  const { nav, rng } = world;
  const { x, y, z, yaw } = prey.body;
  const turn = yaw + (rng() - 0.5) * 0.7;
  for (const far of SINK.gaps) {
    for (const round of ROUND) {
      const [sx, sz] = [
        x + Math.sin(turn + round) * far,
        z + Math.cos(turn + round) * far,
      ];
      const sy = nav.heightAt(sx, sz, y);
      const spot = { x: sx, y: sy, z: sz };
      const near = Math.abs(sy - y) < 0.6 && nav.walkable(sx, sz, y);
      const seen =
        near && faces(world, { ...by, body: { ...by.body, ...spot } }, prey);
      if (seen && reaches(world, by, spot)) {
        return spot;
      }
    }
  }
  return null;
}

const way: number[] = [];
/** Elle ne passe pas où elle ne pourrait pas marcher : un talisman l'arrête */
function reaches({ nav }: World, { body }: Fighter, to: Spot): boolean {
  nav.spirit = true;
  return nav.path(body, to, way) && way.length <= SINK.walk;
}

/** Ses griffes emportent tout ce qui est resté là */
function maul(world: World, by: Fighter, emit: Emit): void {
  // (le temps de se redresser avant de griffer de nouveau)
  by.clawing = SINK.pause;
  const force = (SINK.damage * FORCES[world.level]) / by.strength;
  for (const who of world.fighters) {
    if (who.feral || !who.alive || who.safe > 0) {
      continue;
    }
    const gap = gapOf(by, who);
    if (gap < SINK.reach && faces(world, by, who)) {
      const dx = (who.body.x - by.body.x) / (gap || 1);
      const dz = (who.body.z - by.body.z) / (gap || 1);
      emit({ type: "claw", by, who });
      emit({ type: "buffet", by, who, dx, dz });
      knock(who, dx, dz);
      hurt(world, who, by, "torso", "R", force, emit);
    }
  }
}

function face({ body }: Fighter, prey: Fighter): void {
  body.yaw = Math.atan2(body.x - prey.body.x, body.z - prey.body.z);
}

const gapOf = ({ body: a }: Fighter, { body: b }: Fighter): number =>
  Math.hypot(a.x - b.x, a.z - b.z);
