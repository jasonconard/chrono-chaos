import { drawCast } from "../sim/fighter";
import { troopsOf } from "../sim/horde";
import { BODIES } from "../sim/look";
import { MapId, mostBots } from "../sim/maps";
import type { Persona, WorldOptions } from "../sim/world";
import type { Creation } from "./creations";
import { Loadout, fitSet } from "./loadout";
import type { MatchRules } from "./match-rules";
import { drawTroop, fitTroop } from "./troops";

/**
 * Une partie en solo : le personnage choisi, puis des bots tous différents, tirés
 * dans la troupe ; seul sans règles
 */
export function soloOf(
  { cast, set, made, troop }: Loadout,
  map: MapId,
  rules: MatchRules | null,
  seed: number,
  creations: readonly Creation[] = [],
): WorldOptions {
  const count = Math.min(rules?.bots ?? 0, mostBots(map));
  const horde = rules?.mode === "horde";
  const own = creations.find(({ id }) => id === made);
  const chosen = own
    ? BODIES[own.look.body].cast
    : (cast ?? drawCast(seed, 1)[0]!);
  const me: Persona = own
    ? { ...personaOf(own), name: "Vous" }
    : { name: "Vous", cast: chosen };
  return {
    rules: rules ?? undefined,
    seed,
    set: fitSet(set, map),
    humans: [me],
    bots: horde
      ? troopsOf(count)
      : drawTroop(
          ...([fitTroop(troop, map), count, seed, [chosen]] as const),
          creations.filter((one) => one !== own),
        ).map((one) => (typeof one === "string" ? one : personaOf(one))),
  };
}

const personaOf = ({ id, name, voice, look }: Creation): Persona => ({
  ...{ name, cast: BODIES[look.body].cast },
  made: { id, voice, look },
});
