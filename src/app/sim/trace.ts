import { CAST, Fighter } from "./fighter";
import { figureOf, sizeOf } from "./look";
import { phaseOf, rayPool } from "./grudge";
import { neckOf } from "./neck";
import { sunk } from "./perks";
import { Hit, Ray, castRay } from "./ray";
import type { Block } from "./room";
import { spares } from "./score";
import type { Target } from "./targets";
import type { Rules } from "./world";
import { UP, type Vec, carry } from "./surface";
import { rayBulk, rayString } from "./widow";
import { Side, Zone, ZoneHit, rayNeck, rayZones } from "./zones";

export type ShotHit = Hit & {
  fighter: Fighter | null;
  zone: Zone | null;
  side: Side;
};

export interface Scene {
  readonly room: { readonly blocks: readonly Block[] };
  readonly targets: readonly Target[];
  readonly fighters: readonly Fighter[];
  /** Sans elles, un tir touche tout le monde */
  readonly rules?: Pick<Rules, "friendly">;
}

const touch: ZoneHit = {
  ...{ t: 0, zone: "torso", side: "R", nx: 0, ny: 0, nz: 0 },
};

/** Ce que touche en premier un tir de `by` : un bloc, une cible ou quelqu'un */
export function trace(
  { room, targets, fighters, rules }: Scene,
  by: Fighter,
  ray: Ray,
  range: number,
): ShotHit | null {
  const solid = castRay(ray, room.blocks, targets, range);
  let hit: ShotHit | null = solid && {
    ...solid,
    ...{ fighter: null, zone: null, side: "R" as const },
  };
  for (const other of fighters) {
    if (other === by || !other.alive || spares(rules, by, other)) {
      continue;
    }
    const size = other.made ? sizeOf(figureOf(other.made.look)) : undefined;
    const { grown = 1 } = other.body;
    // (contre un géant : le même corps, vu par un tireur plus petit d'autant)
    const seen = grown === 1 ? ray : shrink(ray, other.body, grown);
    const low = sunk(other);
    const pose =
      low > 0
        ? { ...other.body, stance: { ...other.body.stance, drop: low } }
        : other.body;
    // (sous l'encre, il ne reste que sa flaque)
    const near =
      other.stunt?.perk === "web"
        ? rayWidow(ray, other)
        : phaseOf(other) === "under"
          ? rayPool(ray, other, touch)
          : rayNeck(ray, neckOf(other), touch) ||
            rayZones(seen, pose, CAST[other.cast], touch, size);
    if (near && touch.t * grown < (hit?.t ?? range)) {
      const { zone, side, nx, ny, nz } = touch;
      const t = touch.t * grown;
      hit = {
        ...{ t, zone, side, nx, ny, nz, fighter: other },
        ...{ block: null, target: null, bull: zone === "head" },
        x: ray.x + ray.dx * t,
        y: ray.y + ray.dy * t,
        z: ray.z + ray.dz * t,
      };
    }
  }
  return hit;
}

/**
 * Veuve Filandre se tient droite sur son mur : on la vise comme si c'était le sol. Pendue,
 * ses bras ne comptent pas, pour que seul son fil le fasse tomber.
 */
function rayWidow(ray: Ray, who: Fighter): boolean {
  const { body } = who;
  const n = body.up ?? UP;
  const [at, way]: readonly [Vec, Vec] = [
    carry(n, { x: ray.x - body.x, y: ray.y - body.y, z: ray.z - body.z }, true),
    carry(n, { x: ray.dx, y: ray.dy, z: ray.dz }, true),
  ];
  const own = {
    ...{ x: body.x + at.x, y: body.y + at.y, z: body.z + at.z },
    ...{ dx: way.x, dy: way.y, dz: way.z },
  };
  const lying = who.stunt?.daze != null;
  const parts: ZoneHit[] = [];
  const keep = (hit: boolean, zone: Zone = touch.zone) =>
    void (hit && parts.push({ ...touch, zone }));
  if (!lying) {
    const hit = rayZones(own, body, CAST[who.cast], touch);
    keep(hit, hit && touch.zone === "arm" ? "torso" : touch.zone);
  }
  keep(rayBulk(ray, who, touch));
  keep(rayString(ray, who, touch));
  const [first, ...rest] = parts;
  if (!first) {
    return false;
  }
  const best = rest.reduce((a, b) => (b.t < a.t ? b : a), first);
  Object.assign(touch, best, { nx: -ray.dx, ny: -ray.dy, nz: -ray.dz });
  return true;
}

const shrink = (
  { x, y, z, dx, dy, dz }: Ray,
  body: { readonly x: number; readonly y: number; readonly z: number },
  size: number,
): Ray => ({
  ...{ dx, dy, dz },
  x: body.x + (x - body.x) / size,
  y: body.y + (y - body.y) / size,
  z: body.z + (z - body.z) / size,
});
