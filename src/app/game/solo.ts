import { drawCast } from "../sim/fighter";
import { BODIES } from "../sim/look";
import { MapId, mostBots } from "../sim/maps";
import type { Persona, WorldOptions } from "../sim/world";
import type { Creation } from "./creations";
import { Loadout, fitSet } from "./loadout";
import type { MatchRules } from "./match-rules";

/**
 * Une partie en solo : le personnage choisi, ceux qu'on a créés et invités, puis des
 * bots tous différents ; seul sans règles
 */
export function soloOf(
  { cast, set, made, guests }: Loadout,
  map: MapId,
  rules: MatchRules | null,
  seed: number,
  creations: readonly Creation[] = [],
): WorldOptions {
  const count = Math.min(rules?.bots ?? 0, mostBots(map));
  const own = creations.find(({ id }) => id === made);
  const invited = creations
    .filter((one) => one !== own && guests.includes(one.id))
    .slice(0, count);
  const chosen = own ? BODIES[own.look.body].cast : cast;
  const [other, ...rest] = drawCast(seed, count + 1, chosen ? [chosen] : []);
  const rivals = chosen ? [other!, ...rest] : rest;
  const me: Persona = own
    ? { ...personaOf(own), name: "Vous" }
    : { name: "Vous", cast: chosen ?? other! };
  return {
    rules: rules ?? undefined,
    seed,
    set: fitSet(set, map),
    humans: [me],
    bots: [
      ...invited.map(personaOf),
      ...rivals.slice(0, count - invited.length),
    ],
  };
}

const personaOf = ({ id, name, voice, look }: Creation): Persona => ({
  ...{ name, cast: BODIES[look.body].cast },
  made: { id, voice, look },
});
