import { BODY } from "./collide";
import { type Knot, NECK } from "./neck";
import type { Ray } from "./ray";

export type Zone = "head" | "torso" | "arm" | "leg" | "foot";
/** Du point de vue de celui qui est touché */
export type Side = "L" | "R";

export interface ZoneHit {
  t: number;
  zone: Zone;
  side: Side;
  nx: number;
  ny: number;
  nz: number;
}

/**
 * Dégâts (en part de ceux de l'arme) et durée de la réaction (s), celle de
 * l'animation « Hit… » (design/roster/gags.py). Seule une flèche en pleine tête, arc
 * tendu à fond, tue d'un coup : sinon, on a le temps de voir le gag.
 */
export const ZONES: Readonly<
  Record<Zone, { readonly damage: number; readonly gag: number }>
> = {
  head: { damage: 1.5, gag: 0.85 },
  torso: { damage: 0.8, gag: 0.75 },
  leg: { damage: 0.6, gag: 0.7 },
  arm: { damage: 0.5, gag: 0.7 },
  foot: { damage: 0.4, gag: 1.4 },
};

type Point = readonly [right: number, up: number, ahead: number];
interface Limb {
  readonly zone: Zone;
  readonly from: Point;
  readonly to: Point;
  readonly radius: number;
}

/** Mesuré sur les modèles en posture de tir. Membres : côté droit, puis en miroir. */
const LIMBS: readonly Limb[] = [
  { zone: "head", from: [0, 1.65, 0.07], to: [0, 1.76, 0.07], radius: 0.15 },
  { zone: "torso", from: [0, 0.98, 0], to: [0, 1.32, 0.02], radius: 0.19 },
  ...both({
    ...{ zone: "arm", radius: 0.075 },
    ...{ from: [0.19, 1.36, 0.02], to: [0.12, 1.32, 0.62] },
  }),
  ...both({
    ...{ zone: "leg", radius: 0.11 },
    ...{ from: [0.1, 0.86, 0], to: [0.22, 0.2, -0.03] },
  }),
  ...both({
    ...{ zone: "foot", radius: 0.09 },
    ...{ from: [0.21, 0.07, -0.1], to: [0.21, 0.07, 0.14] },
  }),
];

function both(limb: Limb): Limb[] {
  const flip = ([right, up, ahead]: Point): Point => [-right, up, ahead];
  return [limb, { ...limb, from: flip(limb.from), to: flip(limb.to) }];
}

/** Penché à un coin, le corps entier se décale : de cette part du décalage des yeux */
export const LEAN = 0.85;

/** Position et regard de celui qu'on vise */
export interface Stance {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly pitch: number;
  /** Baissé ou penché : tout le corps suit les yeux */
  readonly stance?: {
    readonly drop: number;
    readonly leanX: number;
    readonly leanZ: number;
  };
}

/** Corpulence, en épaisseur à toucher (m) */
export interface Build {
  /** Sous la taille : plus grande sous une robe ou un long manteau */
  readonly legs: number;
  /** Le torse, si le ventre dépasse */
  readonly belly?: number;
  /** La tête, si elle est énorme : une peluche */
  readonly head?: number;
  /** Taille, en part de celle d'un adulte ordinaire */
  readonly size?: number;
}

/** La première partie du corps touchée par le rayon, écrite dans `out` */
export function rayZones(
  ray: Ray,
  body: Stance,
  { legs, belly, head, size: grown = 1 }: Build,
  out: ZoneHit,
  /** Celle d'un personnage créé */
  size = grown,
): boolean {
  // (loin du corps, inutile de regarder chaque membre)
  const cx = body.x - ray.x;
  const cy = body.y + 0.95 - ray.y;
  const cz = body.z - ray.z;
  const along = cx * ray.dx + cy * ray.dy + cz * ray.dz;
  const off2 = cx * cx + cy * cy + cz * cz - along * along;
  if (along < -1.2 || off2 > 1.44) {
    return false;
  }
  const sin = Math.sin(body.yaw);
  const cos = Math.cos(body.yaw);
  const tilt = Math.sin(body.pitch);
  const { drop = 0, leanX = 0, leanZ = 0 } = body.stance ?? {};
  const tall = (1 - drop / BODY.eye) * size;
  let best = Infinity;
  for (const { zone, from, to, radius } of LIMBS) {
    const lift = zone === "arm" ? tilt * 0.6 : 0;
    // (une grosse tête reste entre le cou et le sommet du crâne : elle s'arrondit)
    const wide = zone === "head" && head ? head - radius : 0;
    const ax = body.x + from[0] * cos - from[2] * sin + leanX * LEAN;
    const ay = body.y + (from[1] + wide) * tall;
    const az = body.z - from[0] * sin - from[2] * cos + leanZ * LEAN;
    const bx = body.x + to[0] * cos - to[2] * sin + leanX * LEAN;
    const top = wide ? Math.max(from[1] + wide, to[1] - wide) : to[1];
    const by = body.y + top * tall + lift;
    const bz = body.z - to[0] * sin - to[2] * cos + leanZ * LEAN;
    const own = zone === "leg" ? legs : zone === "torso" ? belly : head;
    const r = (zone === "arm" || zone === "foot" ? null : own) ?? radius;
    const t = rayCapsule(ray, ax, ay, az, bx, by, bz, r);
    if (t < best) {
      best = t;
      const side = right(ray, body, t, sin, cos);
      out.t = t;
      out.zone = zone;
      out.side = side >= 0 ? "R" : "L";
    }
  }
  if (best === Infinity) {
    return false;
  }
  out.nx = -ray.dx;
  out.ny = -ray.dy;
  out.nz = -ray.dz;
  return true;
}

/** Un cou étiré, et la tête au bout : le même point faible */
export function rayNeck(
  ray: Ray,
  neck: readonly Knot[] | null,
  out: ZoneHit,
): boolean {
  if (!neck) {
    return false;
  }
  let best = Infinity;
  for (let i = 1; i < neck.length; i++) {
    const [a, b] = [neck[i - 1]!, neck[i]!];
    const t = rayCapsule(ray, a.x, a.y, a.z, b.x, b.y, b.z, NECK.thick);
    best = Math.min(best, t);
  }
  const { x, y, z } = neck.at(-1)!;
  const t = rayCapsule(ray, x, y, z, x, y + 0.14, z, NECK.head);
  best = Math.min(best, t);
  if (best === Infinity) {
    return false;
  }
  Object.assign(out, { t: best, zone: "head", side: "R" });
  Object.assign(out, { nx: -ray.dx, ny: -ray.dy, nz: -ray.dz });
  return true;
}

/** Écart du point touché vers la droite du corps (m) */
const right = (
  ray: Ray,
  body: Stance,
  t: number,
  sin: number,
  cos: number,
): number =>
  (ray.x + ray.dx * t - body.x) * cos - (ray.z + ray.dz * t - body.z) * sin;

/** Distance d'entrée dans une capsule (segment épais), ou l'infini */
function rayCapsule(
  ray: Ray,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  r: number,
): number {
  const { dx, dy, dz } = ray;
  const ux = bx - ax;
  const uy = by - ay;
  const uz = bz - az;
  const ox = ray.x - ax;
  const oy = ray.y - ay;
  const oz = ray.z - az;
  const uu = ux * ux + uy * uy + uz * uz;
  const ud = ux * dx + uy * dy + uz * dz;
  const uo = ux * ox + uy * oy + uz * oz;
  const od = ox * dx + oy * dy + oz * dz;
  const oo = ox * ox + oy * oy + oz * oz;
  const a = uu - ud * ud;
  const b = uu * od - uo * ud;
  const c = uu * oo - uo * uo - r * r * uu;
  if (a > 1e-9) {
    const h = b * b - a * c;
    if (h < 0) {
      return Infinity;
    }
    const t = (-b - Math.sqrt(h)) / a;
    const s = uo + t * ud;
    if (s > 0 && s < uu) {
      return t > 0 ? t : Infinity;
    }
  }
  // Les deux bouts sont des sphères
  const ball = (sd: number, ss: number): number => {
    const h = sd * sd - ss + r * r;
    const t = h < 0 ? -1 : -sd - Math.sqrt(h);
    return t > 0 ? t : Infinity;
  };
  const px = ox - ux;
  const py = oy - uy;
  const pz = oz - uz;
  return Math.min(
    ball(od, oo),
    ball(px * dx + py * dy + pz * dz, px * px + py * py + pz * pz),
  );
}
