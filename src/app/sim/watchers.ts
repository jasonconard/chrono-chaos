import type { Fighter } from "./fighter";
import { type Player, eyeHeight } from "./player";
import { type Ray, castRay } from "./ray";
import type { Block, Room } from "./room";
import type { World, WorldEvent } from "./world";
import { summon } from "./watch";

/** Une caméra de surveillance : accrochée là, elle va d'un cap à l'autre et s'y arrête */
export interface LensSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Le mur est derrière elle (rad) */
  readonly yaw: number;
  /** Les deux caps (rad) */
  readonly turns: readonly [number, number];
  /** Le sol qu'elle surveille (m) */
  readonly floor: number;
}

export const LENS = {
  /** Du milieu au bord de son faisceau, et vers le bas (rad) */
  ...{ half: 0.36, pitch: -0.42 },
  far: 9,
  /** Elle tourne (rad/s), puis s'attarde à chaque bout (s) */
  ...{ pace: 0.5, rest: 2.5 },
  /** Vous voir aussi longtemps la fait passer au rouge ; elle oublie moins vite (s) */
  ...{ sure: 1.5, forgets: 2.5 },
  /** Elle reste au rouge, puis recommence (s) */
  red: 5,
  /** Touchée par un objet, elle ne voit plus rien (s) ; et ce qu'on peut en toucher (m) */
  ...{ blind: 10, round: 0.75 },
  /** Son objectif dépasse du mur (m) */
  out: 0.32,
  /** Rayons pour dessiner ce qu'elle voit */
  rays: 13,
} as const;

/** Vert : rien ; orange : elle vous voit ; rouge : elle a prévenu un garde */
export type Lamp = "green" | "orange" | "red" | "off";

export interface Lens {
  readonly spot: LensSpot;
  /** Vers où elle regarde (rad), quel bout elle vise, et le temps qu'elle s'y attarde (s) */
  yaw: number;
  turn: 0 | 1;
  rest: number;
  /** De 0 à 1 : à 1, elle appelle */
  gauge: number;
  /** Elle vous a dans son faisceau en ce moment */
  sees: boolean;
  /** Ce qu'il lui reste au rouge, et sans rien voir (s) */
  red: number;
  blind: number;
}

export type LensEvent = {
  type: "lens";
  at: number;
  /** Elle vous voit, elle a prévenu un garde, un objet l'aveugle, ou elle voit de nouveau */
  now: "sees" | "red" | "blind" | "back";
};

type Emit = (event: WorldEvent) => void;

const rested = (spot: LensSpot) => ({
  ...{ yaw: spot.turns[0], turn: 1 as const, rest: LENS.rest as number },
  ...{ gauge: 0, sees: false, red: 0, blind: 0 },
});

export const createLens = (spot: LensSpot): Lens => ({
  spot,
  ...rested(spot),
});

export const resetLens = (lens: Lens): void =>
  void Object.assign(lens, rested(lens.spot));

export const lampOf = ({ gauge, red, blind }: Lens): Lamp =>
  blind > 0 ? "off" : red > 0 ? "red" : gauge > 0 ? "orange" : "green";

/** Où est son objectif */
export function lensAt(
  { spot }: Lens,
  out: { x: number; y: number; z: number },
) {
  out.x = spot.x - Math.sin(spot.yaw) * LENS.out;
  out.y = spot.y;
  out.z = spot.z - Math.cos(spot.yaw) * LENS.out;
  return out;
}

const ray: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

/** Ce point est dans son faisceau, et rien ne le cache */
function lit(
  lens: Lens,
  x: number,
  y: number,
  z: number,
  blocks: readonly Block[],
): boolean {
  lensAt(lens, ray);
  const [dx, dy, dz] = [x - ray.x, y - ray.y, z - ray.z];
  const far = Math.hypot(dx, dy, dz) || 1e-6;
  const flat = Math.cos(LENS.pitch);
  const along =
    (-Math.sin(lens.yaw) * flat * dx +
      Math.sin(LENS.pitch) * dy -
      Math.cos(lens.yaw) * flat * dz) /
    far;
  if (far > LENS.far || along < Math.cos(LENS.half)) {
    return false;
  }
  [ray.dx, ray.dy, ray.dz] = [dx / far, dy / far, dz / far];
  return !castRay(ray, blocks, [], far);
}

/** Sa tête ou sa poitrine sont dans le faisceau : ce qu'on voit est ce qu'elle voit */
export function lensSees(
  lens: Lens,
  who: Player,
  { blocks }: Pick<Room, "blocks">,
): boolean {
  const { stance } = who;
  const top = eyeHeight(who);
  return (
    lit(lens, who.x, who.y + (top - who.y) * 0.6, who.z, blocks) ||
    lit(lens, who.x + stance.leanX, top - 0.05, who.z + stance.leanZ, blocks)
  );
}

/** Le bord de son faisceau à hauteur de poitrine, pour le radar : x puis z (m) */
export function lensFan(
  lens: Lens,
  { blocks }: Pick<Room, "blocks">,
  out: Float32Array,
): Float32Array {
  const { yaw, spot } = lens;
  const last = LENS.rays - 1;
  for (let i = 0; i <= last; i++) {
    const at = yaw + LENS.half * (1 - (2 * i) / last);
    lensAt(lens, ray);
    [ray.dx, ray.dy, ray.dz] = [-Math.sin(at), 0, -Math.cos(at)];
    ray.y = spot.floor + 1;
    const far = castRay(ray, blocks, [], LENS.far)?.t ?? LENS.far;
    out[2 * i] = ray.x + ray.dx * far;
    out[2 * i + 1] = ray.z + ray.dz * far;
  }
  return out;
}

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Elle va d'un bout à l'autre, et s'arrête sur vous tant qu'elle vous voit */
function sweep(lens: Lens, dt: number): void {
  if (lens.sees || lens.red > 0) {
    return;
  }
  if (lens.rest > 0) {
    lens.rest -= dt;
    return;
  }
  const left = wrap(lens.spot.turns[lens.turn] - lens.yaw);
  const most = LENS.pace * dt;
  lens.yaw = lens.yaw + Math.min(most, Math.max(-most, left));
  if (Math.abs(left) <= most) {
    lens.turn = lens.turn ? 0 : 1;
    lens.rest = LENS.rest;
  }
}

/** Les caméras regardent, s'inquiètent, et envoient un garde */
export function stepLenses(world: World, dt: number, emit: Emit): void {
  const { stealth, me, room } = world;
  stealth?.lenses.forEach((lens, at) => {
    if (lens.blind > 0) {
      lens.blind = Math.max(0, lens.blind - dt);
      if (lens.blind === 0) {
        emit({ type: "lens", at, now: "back" });
      }
      return;
    }
    const before = lens.sees;
    lens.sees = me.alive && lensSees(lens, me.body, room);
    if (lens.red > 0) {
      lens.red = Math.max(0, lens.red - dt);
      lens.gauge = lens.red > 0 ? 1 : 0;
      return;
    }
    sweep(lens, dt);
    const { sure, forgets } = LENS;
    const change = lens.sees ? dt / sure : -dt / forgets;
    const fresh = lens.sees && !before && lens.gauge <= 0;
    lens.gauge = Math.min(1, Math.max(0, lens.gauge + change));
    if (fresh) {
      emit({ type: "lens", at, now: "sees" });
    }
    if (lens.gauge >= 1) {
      lens.red = LENS.red;
      emit({ type: "lens", at, now: "red" });
      summon(world, me.body, emit);
    }
  });
}

/** Un objet passe par là, avant de s'arrêter à `far` mètres : il aveugle la caméra */
export function hitLenses(
  { stealth, me }: World,
  by: Fighter,
  from: Ray,
  far: number,
  emit: Emit,
  round: number = LENS.round,
): void {
  if (by !== me) {
    return;
  }
  stealth?.lenses.forEach((lens, at) => {
    const { spot } = lens;
    // (le milieu de la tête)
    const [px, py, pz] = [
      spot.x - Math.sin(spot.yaw) * LENS.out * 0.6 - from.x,
      spot.y - from.y,
      spot.z - Math.cos(spot.yaw) * LENS.out * 0.6 - from.z,
    ];
    const t = px * from.dx + py * from.dy + pz * from.dz;
    const gap = Math.hypot(
      ...[px - from.dx * t, py - from.dy * t, pz - from.dz * t],
    );
    const { blind } = LENS;
    if (lens.blind === 0 && t > -round && t <= far + round && gap <= round) {
      Object.assign(lens, { blind, gauge: 0, red: 0, sees: false });
      emit({ type: "lens", at, now: "blind" });
    }
  });
}
