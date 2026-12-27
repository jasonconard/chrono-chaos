import type { Dart } from "./arrows";
import { startle } from "./cats";
import type { Fighter } from "./fighter";
import { blastGlass } from "./glass";
import { ignite } from "./hazards";
import { blastMines } from "./mines";
import { blastProps } from "./props";
import { castRay } from "./ray";
import { shove } from "./shove";
import type { ShotHit } from "./trace";
import type { WeaponDef } from "./weapon";
import { World, WorldEvent, hurt } from "./world";

/** Au bord de l'explosion, il reste cette part des dégâts */
const EDGE = 0.3;

type Emit = (event: WorldEvent) => void;

interface Surface {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
}

/** Une bombe est tombée là : elle explose, ou prend feu */
export function explode(
  world: World,
  by: Fighter,
  { def }: Pick<Dart, "def">,
  hit: ShotHit,
  emit: Emit,
): void {
  blastAt(world, by, def, hit, hit.fighter, emit);
  ignite(world, by, { def }, hit, emit);
}

/**
 * Souffle et blesse tous ceux qu'aucun mur ne protège, le lanceur aussi. `struck` l'a
 * reçue de plein fouet : déjà blessé, il est seulement emporté.
 */
export function blastAt(
  world: World,
  by: Fighter,
  def: WeaponDef,
  at: Surface,
  struck: Fighter | null,
  emit: Emit,
): void {
  const { blast = 0 } = def;
  if (blast === 0) {
    return;
  }
  blastGlass(world, by, at, blast, emit);
  blastProps(world, by, at, blast, emit);
  startle(world, by, at, blast, emit);
  const x = at.x + at.nx * 0.15;
  const y = at.y + at.ny * 0.15 + 0.1;
  const z = at.z + at.nz * 0.15;
  for (const who of world.fighters) {
    if (!who.alive) {
      continue;
    }
    const dx = who.body.x - x;
    const dy = who.body.y + 0.9 - who.body.stance.drop * 0.5 - y;
    const dz = who.body.z - z;
    const far = Math.max(0.01, Math.hypot(dx, dy, dz));
    if (far > blast && who !== struck) {
      continue;
    }
    const k = Math.min(1, far / blast);
    const ray = { x, y, z, dx: dx / far, dy: dy / far, dz: dz / far };
    if (who !== struck && castRay(ray, world.room.blocks, [], far)) {
      continue;
    }
    shove(who, k, ray.dx, ray.dy, ray.dz);
    if (who !== struck && !world.mirror) {
      const own = who === by ? (def.mild ?? 1) : 1;
      const damage = def.damage * own * (1 - (1 - EDGE) * k);
      hurt(world, who, by, "torso", "R", damage, emit);
    }
  }
  if (!world.mirror) {
    blastMines(world, at, blast, emit);
  }
}
