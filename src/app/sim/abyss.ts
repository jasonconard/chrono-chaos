import { settle } from "./countdown";
import type { Fighter } from "./fighter";
import { allied } from "./score";
import { standUp } from "./stance";
import { lower } from "./weapon";
import type { World, WorldEvent } from "./world";

/** Une chute revient à celui qui a touché la victime il y a moins longtemps que cela (s) */
export const BLAME = 6;
/** On cesse de tomber si loin sous le bord (m) */
const DEEP = 60;

/** À qui revient sa chute ou sa noyade ; nul : à personne */
export const pusherOf = ({ hurtAge, foe }: Fighter): Fighter | null =>
  hurtAge < BLAME ? foe : null;

/**
 * Les conséquences d'une chute, ou d'une noyade (`wet`) : pour le pousseur un point, sinon
 * un de moins
 */
export function plunge(
  world: Pick<World, "rules">,
  who: Fighter,
  by: Fighter | null,
  wet = false,
): WorldEvent {
  lower(who.weapon);
  standUp(who.body.stance);
  Object.assign(who, { health: 0, alive: false, since: 0 });
  Object.assign(who, { gag: null, killer: by, fatal: "torso" });
  who.deaths++;
  if (by) {
    by.kills += allied(by, who) ? 0 : 1;
  } else {
    who.kills--;
  }
  settle(world, who, by ?? who, "torso", true);
  return { type: "plunge", who, by, ...(wet ? { wet } : {}) };
}

/** Sous le plancher de l'arène, plus rien ne retient personne */
export function watchVoid(
  world: World,
  emit: (event: WorldEvent) => void,
): void {
  const { abyss } = world.room;
  if (abyss === undefined) {
    return;
  }
  for (const who of world.fighters) {
    const { body } = who;
    if (!who.remote && body.y < abyss - DEEP) {
      body.y = abyss - DEEP;
      body.vy = 0;
    }
    if (who.alive && body.y < abyss && !world.mirror) {
      emit(plunge(world, who, pusherOf(who)));
    }
  }
}
