import type { CastId } from "../sim/cast";
import { DRILLS } from "../sim/drills";
import { drawCast } from "../sim/fighter";
import { carried } from "../sim/handicap";
import { troopsOf } from "../sim/horde";
import { BODIES } from "../sim/look";
import { MapId, mostBots } from "../sim/maps";
import { sided } from "../sim/quests";
import { createRng } from "../sim/rng";
import { sideOf } from "../sim/twists";
import type { Persona, WorldOptions } from "../sim/world";
import type { Creation } from "./creations";
import { lockedCasts } from "./ligue";
import { Loadout, fitSet } from "./loadout";
import type { MatchRules } from "./match-rules";
import type { Trial } from "./trials";
import { drawTroop, fitTroop } from "./troops";

/**
 * Une partie en solo : le personnage choisi, puis des bots tous différents, tirés
 * dans la troupe ; seul sans règles
 */
export function soloOf(
  { cast, set, made, troop, handicap }: Loadout,
  map: MapId,
  rules: MatchRules | null,
  seed: number,
  creations: readonly Creation[] = [],
  /** Au plus de bots ; une carte construite a le sien (craft-modes.ts) */
  most = mostBots(map),
): WorldOptions {
  const count = Math.min(rules?.bots ?? 0, most);
  const horde = rules?.mode === "horde";
  const { me, own } = playerOf({ cast, made }, seed, creations);
  const others = creations.filter((one) => one !== own);
  return {
    rules: rules ?? undefined,
    seed,
    set: fitSet(set, map),
    humans: [{ ...me, ...carried(handicap) }],
    bots: horde
      ? troopsOf(count, others.map(personaOf), map)
      : drawTroop(
          ...([fitTroop(troop, map), count, seed, [me.cast]] as const),
          others,
        ).map((one) => (typeof one === "string" ? one : personaOf(one))),
  };
}

/** Le joueur : son personnage, un des siens, ou un au hasard parmi ceux qu'il a */
export function playerOf(
  { cast, made }: Pick<Loadout, "cast" | "made">,
  seed: number,
  creations: readonly Creation[],
): { readonly me: Persona; readonly own: Creation | undefined } {
  const own = creations.find(({ id }) => id === made);
  const drawn = () => drawCast(seed, 1, lockedCasts())[0]!;
  const me = own ? personaOf(own) : { cast: cast ?? drawn() };
  return { me: { ...me, name: "Vous" }, own };
}

/** Une épreuve : tout est imposé, sauf le personnage ; sans handicap, les médailles se valent */
export function trialOf(
  trial: Trial,
  loadout: Loadout,
  seed: number,
  creations: readonly Creation[] = [],
): WorldOptions {
  const { rules, set, twists, foes = [], mates = foes } = trial;
  const drill = trial.drill && DRILLS[trial.drill];
  const { me } = playerOf(loadout, seed, creations);
  const count = Math.min(rules.bots, mostBots(trial.map));
  const rng = createRng(seed);
  const taken = [me.cast];
  const draw = (from: readonly CastId[]): CastId => {
    const left = from.filter((one) => !taken.includes(one));
    const next =
      left[Math.floor(rng() * left.length)] ?? drawCast(seed, 1, taken)[0]!;
    taken.push(next);
    return next;
  };
  const sides = Array.from({ length: count }, (_, i) =>
    sided(rules.mode) ? sideOf(i + 1, twists?.allies)[0] : 1,
  );
  return {
    ...{ rules, seed, set, twists, drill, humans: [me] },
    bots:
      rules.mode === "horde"
        ? troopsOf(count, [], trial.map)
        : (trial.lineup ??
          sides.map((side) => draw(side === 0 ? mates : foes))),
  };
}

const personaOf = ({ id, name, voice, look }: Creation): Persona => ({
  ...{ name, cast: BODIES[look.body].cast },
  made: { id, voice, look },
});
