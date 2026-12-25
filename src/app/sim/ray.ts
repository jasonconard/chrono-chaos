import type { Block } from "./room";
import { CARD, TARGET, Target } from "./targets";
import { eachAlong } from "./tiles";

/** Un point et une direction de longueur 1 */
export interface Ray {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
}

/** Distance et normale de la face touchée */
export interface Touch {
  t: number;
  nx: number;
  ny: number;
  nz: number;
}

export interface Hit extends Touch {
  x: number;
  y: number;
  z: number;
  /** Ce qui est touché : l'un ou l'autre */
  block: Block | null;
  target: Target | null;
  /** En pleine mouche */
  bull: boolean;
}

/** Première face d'un bloc ou d'une rampe touchée par le rayon, vue de dehors */
export function rayBlock(ray: Ray, block: Block): Touch | null {
  if (!block.corners) {
    return rayPart(ray, block, null);
  }
  const [one, two] = [rayPart(ray, block, "nw"), rayPart(ray, block, "se")];
  return one && (!two || one.t <= two.t) ? one : two;
}

/** La même chose ; d'un terrain en pente, une moitié : chacune est convexe */
function rayPart(
  ray: Ray,
  { min, max, rise, corners }: Block,
  half: "nw" | "se" | null,
): Touch | null {
  let enter = -Infinity;
  let leave = Infinity;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  // Un bloc est l'intersection de demi-espaces (a, b, c) · p <= limit
  const cut = (a: number, b: number, c: number, limit: number): void => {
    const speed = a * ray.dx + b * ray.dy + c * ray.dz;
    const gap = limit - (a * ray.x + b * ray.y + c * ray.z);
    if (Math.abs(speed) < 1e-9) {
      if (gap < 0) {
        leave = -Infinity;
      }
    } else if (speed > 0) {
      leave = Math.min(leave, gap / speed);
    } else if (gap / speed > enter) {
      enter = gap / speed;
      nx = a;
      ny = b;
      nz = c;
    }
  };
  cut(1, 0, 0, max[0]);
  cut(-1, 0, 0, -min[0]);
  cut(0, 1, 0, max[1]);
  cut(0, -1, 0, -min[1]);
  cut(0, 0, 1, max[2]);
  cut(0, 0, -1, -min[2]);
  if (half && corners) {
    const [w, d] = [max[0] - min[0], max[2] - min[2]];
    const [nw, ne, sw, se] = corners;
    const north = half === "nw";
    // Son dessus, puis la coupe entre les deux moitiés
    const [gx, gz] = north
      ? [(ne - nw) / w, (sw - nw) / d]
      : [(se - sw) / w, (se - ne) / d];
    const at = north ? nw : se;
    const [px, pz] = north ? [min[0], min[2]] : [max[0], max[2]];
    const steep = Math.hypot(gx, 1, gz);
    const top = (at - gx * px - gz * pz) / steep;
    cut(-gx / steep, 1 / steep, -gz / steep, top);
    const long = Math.hypot(1 / w, 1 / d) * (north ? 1 : -1);
    const side = (1 + min[0] / w + min[2] / d) / long;
    cut(1 / w / long, 0, 1 / d / long, side);
  }
  if (rise) {
    const k = rise[0] === "x" ? 0 : 2;
    const up = rise[1] === "+" ? 1 : -1;
    const run = max[k] - min[k];
    const height = max[1] - min[1];
    const size = Math.hypot(run, height);
    const along = (-up * height) / size;
    const b = run / size;
    const low = up > 0 ? min[k] : max[k];
    const limit = along * low + b * min[1];
    cut(k === 0 ? along : 0, b, k === 2 ? along : 0, limit);
  }
  return enter >= 0 && enter <= leave ? { t: enter, nx, ny, nz } : null;
}

/** Dans le rectangle d'un carton, la distance étant connue */
function onCard(ray: Ray, t: number, { x, y, z, yaw }: Target): boolean {
  const [dx, dz] = [ray.x + ray.dx * t - x, ray.z + ray.dz * t - z];
  const up = ray.y + ray.dy * t - y;
  const aside = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
  return aside <= CARD.half && up > 0 && up <= CARD.high;
}

/** Une cible debout est un disque, touché des deux côtés */
function rayTarget(ray: Ray, target: Target): (Touch & { off: number }) | null {
  const nx = Math.sin(target.yaw);
  const nz = Math.cos(target.yaw);
  const speed = nx * ray.dx + nz * ray.dz;
  if (!target.up || Math.abs(speed) < 1e-6) {
    return null;
  }
  const t = (nx * (target.x - ray.x) + nz * (target.z - ray.z)) / speed;
  const off = Math.hypot(
    ray.x + ray.dx * t - target.x,
    ray.y + ray.dy * t - (target.y + TARGET.center),
    ray.z + ray.dz * t - target.z,
  );
  const side = speed > 0 ? -1 : 1;
  const hit = target.card ? onCard(ray, t, target) : off <= TARGET.radius;
  return t > 0 && hit ? { t, nx: nx * side, ny: 0, nz: nz * side, off } : null;
}

/** Le rayon, jusqu'à `far`, passe à côté de la boîte : inutile de regarder ses faces */
function misses(ray: Ray, { min, max }: Block, far: number): boolean {
  const x = ray.x + ray.dx * far;
  const y = ray.y + ray.dy * far;
  const z = ray.z + ray.dz * far;
  return (
    (ray.x < min[0] && x < min[0]) ||
    (ray.x > max[0] && x > max[0]) ||
    (ray.z < min[2] && z < min[2]) ||
    (ray.z > max[2] && z > max[2]) ||
    (ray.y < min[1] && y < min[1]) ||
    (ray.y > max[1] && y > max[1])
  );
}

/** Ce que touche un tir, au plus près */
export function castRay(
  ray: Ray,
  blocks: readonly Block[],
  targets: readonly Target[],
  range: number,
): Hit | null {
  let best: Touch | null = null;
  let hitBlock: Block | null = null;
  let hitTarget: Target | null = null;
  let bull = false;
  let far = range;
  eachAlong(blocks, ray, range, (block) => {
    const bars = block.open || block.edge === "fence";
    const skip = bars || misses(ray, block, far);
    const touch = skip ? null : rayBlock(ray, block);
    if (touch && touch.t < far) {
      best = touch;
      far = touch.t;
      hitBlock = block;
    }
    return far;
  });
  for (const target of targets) {
    const touch = rayTarget(ray, target);
    if (touch && touch.t < far) {
      best = touch;
      far = touch.t;
      hitBlock = null;
      hitTarget = target;
      bull = touch.off <= TARGET.bull;
    }
  }
  if (!best) {
    return null;
  }
  const { t, nx, ny, nz } = best;
  return {
    ...{ t, nx, ny, nz, bull, block: hitBlock, target: hitTarget },
    x: ray.x + ray.dx * t,
    y: ray.y + ray.dy * t,
    z: ray.z + ray.dz * t,
  };
}
