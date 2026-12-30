import { pusherOf } from "./abyss";
import type { Fighter } from "./fighter";
import { MOVE } from "./player";
import { spares } from "./score";
import { type World, type WorldEvent, hurt } from "./world";

type Emit = (event: WorldEvent) => void;

/** On tombe d'aussi haut sans mal (m), puis chaque mètre coûte, jusqu'à un maximum */
export const FALL = { free: 5, each: 12, most: 80 } as const;

/** Ce que coûte une arrivée au sol à cette vitesse (m/s) : c'est elle qui dit la hauteur */
export function harmOf(speed: number): number {
  const high = speed ** 2 / (2 * MOVE.gravity);
  return Math.max(0, Math.min(FALL.most, (high - FALL.free) * FALL.each));
}

/** Les bots n'y sont pas soumis : ils ne savent pas encore choisir leur chemin d'après elle */
const fragile = (world: World, { human, alive, feral, giant }: Fighter) =>
  human &&
  alive &&
  !feral &&
  !giant &&
  world.match !== null &&
  !world.drill &&
  world.fighters.length > 1;

/** Chaque appareil voit ses propres chutes ; l'hôte, lui, décide de la blessure */
export function watchFalls(world: World, emit: Emit): void {
  for (const who of world.fighters) {
    const { fell, wet } = who.body;
    if (fell > 0 && !who.remote && !wet && harmOf(fell) >= 1) {
      if (fragile(world, who)) {
        emit({ type: "tumble", who, speed: fell });
        if (!world.mirror) {
          bruise(world, who, fell, emit);
        }
      }
    }
  }
}

/** Un invité annonce sa chute : elle ne peut blesser que lui */
export function claimFall(
  world: World,
  who: Fighter,
  speed: unknown,
  emit: Emit,
): void {
  if (typeof speed === "number" && speed > 0 && fragile(world, who)) {
    bruise(world, who, speed, emit);
  }
}

/** S'il en meurt, le point va à celui qui l'a touché juste avant */
function bruise(world: World, who: Fighter, speed: number, emit: Emit): void {
  const harm = harmOf(speed);
  const foe = harm >= who.health + who.armor ? pusherOf(who) : null;
  const by = foe && !spares(world.rules, foe, who) ? foe : who;
  if (harm > 0) {
    hurt(world, who, by, "leg", "R", harm, emit, "fall");
  }
}
