import { drawCast } from "../sim/fighter";
import { MapId, mostBots } from "../sim/maps";
import type { WorldOptions } from "../sim/world";
import { Loadout, fitSet } from "./loadout";
import type { MatchRules } from "./match-rules";

/** Une partie en solo : le personnage choisi, et des bots tous différents de lui ; seul sans règles */
export function soloOf(
  { cast, set }: Loadout,
  map: MapId,
  rules: MatchRules | null,
  seed: number,
): WorldOptions {
  const bots = Math.min(rules?.bots ?? 0, mostBots(map));
  const taken = cast ? [cast] : [];
  const [other, ...rest] = drawCast(seed, bots + 1, taken);
  const mine = cast ?? other!;
  const rivals = cast ? [other!, ...rest].slice(0, bots) : rest;
  return {
    rules: rules ?? undefined,
    seed,
    set: fitSet(set, map),
    humans: [{ name: "Vous", cast: mine }],
    bots: rivals,
  };
}
