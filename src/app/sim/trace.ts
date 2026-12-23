import { CAST, Fighter } from "./fighter";
import { Hit, Ray, castRay } from "./ray";
import type { Block } from "./room";
import type { Target } from "./targets";
import { Side, Zone, ZoneHit, rayZones } from "./zones";

export type ShotHit = Hit & {
  fighter: Fighter | null;
  zone: Zone | null;
  side: Side;
};

export interface Scene {
  readonly room: { readonly blocks: readonly Block[] };
  readonly targets: readonly Target[];
  readonly fighters: readonly Fighter[];
}

const touch: ZoneHit = {
  ...{ t: 0, zone: "torso", side: "R", nx: 0, ny: 0, nz: 0 },
};

/** Ce que touche en premier un tir de `by` : un bloc, une cible ou quelqu'un */
export function trace(
  { room, targets, fighters }: Scene,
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
    if (other === by || !other.alive) {
      continue;
    }
    const near = rayZones(ray, other.body, CAST[other.cast], touch);
    if (near && touch.t < (hit?.t ?? range)) {
      const { t, zone, side, nx, ny, nz } = touch;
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
