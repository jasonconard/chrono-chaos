import { shatter } from "./glass";
import type { World, WorldEvent } from "./world";

/**
 * Une vitre qui éclate toute seule quand un joueur passe devant, et une bête qui bondit.
 * Une fois par vitre et par partie, sans dégâts : rien qu'une peur bleue.
 */
export const HAUNT = {
  /** Où il faut passer : le long de la vitre, puis en face (m) */
  beside: 1.1,
  deep: 3.2,
  /** D'une frayeur à la suivante (s) */
  rest: 5,
} as const;

/** Le temps avant la prochaine frayeur (s) */
export interface Dread {
  rest: number;
}

export function stepHaunts(
  world: World,
  dt: number,
  emit: (event: WorldEvent) => void,
): void {
  const { dread, panes, fighters, mirror } = world;
  dread.rest = Math.max(0, dread.rest - dt);
  // (l'hôte décide pour tous)
  if (mirror || dread.rest > 0) {
    return;
  }
  for (let at = 0; at < panes.length; at++) {
    const { haunt, broken, along, wide, x, y, z } = panes[at]!;
    if (!haunt || broken) {
      continue;
    }
    const alongX = along === "x";
    const near = fighters.some(({ human, alive, body }) => {
      const side = alongX ? body.x - x : body.z - z;
      const out = (alongX ? body.z - z : body.x - x) * haunt;
      return (
        human &&
        alive &&
        Math.abs(side) < Math.max(HAUNT.beside, wide / 2) &&
        out > 0 &&
        out < HAUNT.deep &&
        Math.abs(body.y + 1.6 - y) < 1.5
      );
    });
    if (near) {
      dread.rest = HAUNT.rest;
      shatter(world, at, alongX ? 0 : haunt, alongX ? haunt : 0, emit);
      emit({ type: "lunge", at });
      return;
    }
  }
}
