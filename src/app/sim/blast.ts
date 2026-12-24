import type { Dart } from "./arrows";
import type { Fighter } from "./fighter";
import { blastGlass } from "./glass";
import { blastProps } from "./props";
import { castRay } from "./ray";
import type { ShotHit } from "./trace";
import { World, WorldEvent, hurt } from "./world";

/** Au bord de l'explosion, il reste cette part des dégâts */
const EDGE = 0.3;

/**
 * Explose là où elle est tombée : blesse tous ceux qu'aucun mur ne protège, le
 * lanceur aussi, sauf celui qui l'a reçue de plein fouet, déjà touché.
 */
export function explode(
  world: World,
  by: Fighter,
  { def }: Dart,
  hit: ShotHit,
  emit: (event: WorldEvent) => void,
): void {
  const { blast = 0 } = def;
  if (blast === 0) {
    return;
  }
  blastGlass(world, hit, blast, emit);
  blastProps(world, hit, blast, emit);
  if (world.mirror) {
    return;
  }
  const x = hit.x + hit.nx * 0.15;
  const y = hit.y + hit.ny * 0.15 + 0.1;
  const z = hit.z + hit.nz * 0.15;
  for (const who of world.fighters) {
    if (who === hit.fighter || !who.alive) {
      continue;
    }
    const dx = who.body.x - x;
    const dy = who.body.y + 0.9 - who.body.stance.drop * 0.5 - y;
    const dz = who.body.z - z;
    const far = Math.max(0.01, Math.hypot(dx, dy, dz));
    if (far > blast) {
      continue;
    }
    const ray = { x, y, z, dx: dx / far, dy: dy / far, dz: dz / far };
    if (!castRay(ray, world.room.blocks, [], far)) {
      const damage = def.damage * (1 - (1 - EDGE) * (far / blast));
      hurt(world, who, by, "torso", "R", damage, emit);
    }
  }
}
