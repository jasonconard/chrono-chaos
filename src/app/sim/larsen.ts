import type { Fighter } from "./fighter";
import { castRay } from "./ray";
import { spares } from "./score";
import { shove } from "./shove";
import type { World, WorldEvent } from "./world";

export const LARSEN = {
  /** Jusqu'où porte le larsen (m), et le cône devant celui qui le pousse (cosinus) */
  reach: 4.6,
  cone: 0.5,
  /** Un étage plus haut, on n'entend que le bruit (m) */
  high: 1.8,
} as const;

/**
 * Le larsen d'un micro armé à fond : il repousse un peu ceux qui sont devant, sans leur
 * faire de mal. Chaque appareil pousse ceux qu'il déplace.
 */
export function larsen(
  world: World,
  by: Fighter,
  emit: (event: WorldEvent) => void,
): void {
  const { x, y, z, yaw } = by.body;
  const [aheadX, aheadZ] = [-Math.sin(yaw), -Math.cos(yaw)];
  emit({ type: "larsen", by });
  for (const who of world.fighters) {
    const dx = who.body.x - x;
    const dz = who.body.z - z;
    const far = Math.hypot(dx, dz);
    const low = Math.abs(who.body.y - y) < LARSEN.high;
    if (
      who === by ||
      !who.alive ||
      who.safe > 0 ||
      !low ||
      far > LARSEN.reach
    ) {
      continue;
    }
    const way = { dx: dx / (far || 1), dy: 0, dz: dz / (far || 1) };
    const ahead = far < 0.3 || way.dx * aheadX + way.dz * aheadZ > LARSEN.cone;
    const ray = { x, y: y + 1.2, z, ...way };
    if (
      !ahead ||
      spares(world.rules, by, who) ||
      castRay(ray, world.room.blocks, [], far)
    ) {
      continue;
    }
    // (au bord d'une explosion, pas en son centre)
    shove(who, 0.6 + (0.4 * far) / LARSEN.reach, way.dx, 0, way.dz);
  }
}
