import { type Leaf, conceals } from "./doors";
import { type Player, eyeHeight } from "./player";
import { type Ray, castRay } from "./ray";
import type { Block } from "./room";

/** Ce que voit un garde, dans un cône droit devant lui */
export const SIGHT = {
  /** Du milieu au bord (rad) : 76° en tout */
  half: (38 * Math.PI) / 180,
  far: 13,
  /** En deçà, il voit tout de suite (m) */
  close: 2,
  /** La jauge, par seconde : de près, puis tout au bout */
  ...{ quick: 2.5, slow: 0.15 },
  /** De côté, accroupi, ou à moitié caché : autant de fois moins vite */
  ...{ side: 0.45, low: 0.4, part: 0.6 },
  /** Pour savoir qu'un endroit est vide, il doit le voir à cette hauteur (m) */
  empty: 0.9,
} as const;

/** D'où l'on entend quelqu'un, selon son allure (m) */
export const STEPS = {
  ...{ run: 8, walk: 1.8, crouch: 0.7, slide: 3.5 },
  /** Jusque-là il marche, et à partir de là il court (m/s) */
  ...{ stroll: 3.4, dash: 6 },
  least: 0.5,
  /** Un plancher entre les deux (m) : on entend deux fois moins loin */
  ...{ floor: 1.6, muffled: 2 },
} as const;

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Eye extends Place {
  readonly yaw: number;
}

/** Ce qui arrête un regard */
export interface Sights {
  readonly blocks: readonly Block[];
  readonly doors?: readonly Leaf[];
}

/** Un sol qui s'entend plus (`loud` > 1) ou moins que les autres */
export interface Ground {
  readonly min: Block["min"];
  readonly max: Block["max"];
  readonly loud: number;
}

/** Un bruit, et d'où on peut l'entendre (m) */
export interface Noise extends Place {
  readonly reach: number;
}

const NONE: readonly Leaf[] = [];
const ray: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };
const spot = { x: 0, y: 0, z: 0 };

export const wrap = (angle: number) =>
  Math.atan2(Math.sin(angle), Math.cos(angle));

const clamp = (k: number) => Math.min(1, Math.max(0, k));

function clear(
  eye: Eye,
  x: number,
  y: number,
  z: number,
  { blocks, doors = NONE }: Sights,
): boolean {
  const [dx, dy, dz] = [x - eye.x, y - eye.y, z - eye.z];
  const far = Math.hypot(dx, dy, dz) || 1e-6;
  Object.assign(spot, { x, y, z });
  if (conceals(doors, eye, spot)) {
    return false;
  }
  [ray.x, ray.y, ray.z] = [eye.x, eye.y, eye.z];
  [ray.dx, ray.dy, ray.dz] = [dx / far, dy / far, dz / far];
  return !castRay(ray, blocks, [], far);
}

/** À quelle vitesse la jauge monte en le voyant là (par seconde) ; 0 : il ne le voit pas */
export function sightOf(eye: Eye, who: Player, sights: Sights): number {
  const { stance } = who;
  const [x, z] = [who.x + stance.leanX, who.z + stance.leanZ];
  const gap = Math.hypot(x - eye.x, z - eye.z);
  const off = Math.abs(wrap(Math.atan2(eye.x - x, eye.z - z) - eye.yaw));
  if (gap > SIGHT.far || off > SIGHT.half) {
    return 0;
  }
  const top = eyeHeight(who);
  const head = clear(eye, x, top - 0.05, z, sights);
  const chest = clear(eye, who.x, who.y + (top - who.y) * 0.6, who.z, sights);
  if (!head && !chest) {
    return 0;
  }
  const { close, far, quick, slow, side, low, part } = SIGHT;
  const away = clamp((gap - close) / (far - close));
  return (
    quick *
    (slow / quick) ** away *
    (1 - (1 - side) * clamp((off / SIGHT.half - 0.3) / 0.5)) *
    (who.y + 1.3 > top ? low : 1) *
    (head && chest ? 1 : part)
  );
}

/** Il voit ce point, à cette distance au plus et dans son cône */
export function spots(
  eye: Eye,
  { x, y, z }: Place,
  far: number,
  sights: Sights,
): boolean {
  const off = Math.atan2(eye.x - x, eye.z - z) - eye.yaw;
  return (
    Math.hypot(x - eye.x, z - eye.z) < far &&
    Math.abs(wrap(off)) < SIGHT.half &&
    clear(eye, x, y, z, sights)
  );
}

/**
 * Jusqu'où son regard porte, d'un bord à l'autre du cône, de gauche à droite : ce qu'il
 * peut dire vide. `floor` : la hauteur du sol où il est.
 */
export function fan(
  eye: Eye,
  floor: number,
  { blocks, doors = NONE }: Sights,
  out: Float32Array,
): Float32Array {
  const last = out.length - 1;
  const y = floor + SIGHT.empty;
  const from = { x: eye.x, y, z: eye.z };
  for (let i = 0; i <= last; i++) {
    const yaw = eye.yaw + SIGHT.half * (1 - (2 * i) / last);
    [ray.x, ray.y, ray.z] = [eye.x, y, eye.z];
    [ray.dx, ray.dy, ray.dz] = [-Math.sin(yaw), 0, -Math.cos(yaw)];
    let far = castRay(ray, blocks, [], SIGHT.far)?.t ?? SIGHT.far;
    for (const door of doors) {
      const across = door.along === "x" ? ray.dz : ray.dx;
      const t = (door.along === "x" ? door.z - eye.z : door.x - eye.x) / across;
      if (t > 0 && t < far) {
        spot.x = eye.x + ray.dx * (t + 0.01);
        spot.y = y;
        spot.z = eye.z + ray.dz * (t + 0.01);
        far = conceals([door], from, spot) ? t : far;
      }
    }
    out[i] = far;
  }
  return out;
}

/** D'où l'on entend ses pas (m) ; 0 : pas un bruit */
export function stepReach(
  { x, y, z, vx, vz, grounded, stance }: Player,
  grounds: readonly Ground[] = [],
): number {
  const speed = Math.hypot(vx, vz);
  if (!grounded || speed < STEPS.least) {
    return 0;
  }
  const { stroll, dash, walk, run } = STEPS;
  const reach =
    stance.mode === "slide" || stance.mode === "roll"
      ? STEPS.slide
      : stance.mode !== "stand"
        ? STEPS.crouch
        : walk + (run - walk) * clamp((speed - stroll) / (dash - stroll));
  const ground = grounds.find(
    ({ min, max }) =>
      x > min[0] &&
      x < max[0] &&
      y > min[1] &&
      y < max[1] &&
      z > min[2] &&
      z < max[2],
  );
  return reach * (ground?.loud ?? 1);
}

/** De 0, rien, à 1, tout contre lui */
export function heard({ x, y, z, reach }: Noise, ear: Place): number {
  const through = Math.abs(y - ear.y) > STEPS.floor ? STEPS.muffled : 1;
  const gap = Math.hypot(x - ear.x, z - ear.z) * through;
  return reach > 0 ? Math.max(0, 1 - gap / reach) : 0;
}
