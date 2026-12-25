import type { Blueprint } from "../craft/blueprint";
import { AREAS, BASES, floorOf, modesOf } from "../craft/modes";
import type { MapId } from "../sim/maps";
import type { GameMode } from "../sim/world";
import type { SavedMap } from "./map-shelf";
import { FIRST_RULES, MAX_BOTS, type MatchRules } from "./match-rules";

/** À partir de tant de sol, la carte prend tous les bots (m²) */
const WIDE = 1000;
const FEWER = 7;
const COUNTS = ["", "une", "deux", "trois"];

/** Il en manque tant : « Il manque une base », « Il manque les trois zones » */
const missing = (have: number, want: number, name: string): string => {
  const left = want - have;
  const all = have === 0 ? "les " : "";
  return `Il manque ${all}${COUNTS[left]} ${name}${left > 1 ? "s" : ""}`;
};

/** Pourquoi cette carte ne permet pas ce mode ; nul si elle le permet */
export function lackOf(plan: Blueprint, mode: GameMode): string | null {
  const modes = modesOf(plan);
  if (modes.includes(mode)) {
    return null;
  }
  const { areas = [], bases = [] } = plan;
  return modes.length === 0
    ? "La carte est vide"
    : mode === "heist"
      ? missing(bases.length, BASES, "base")
      : mode === "zones"
        ? missing(areas.length, AREAS, "zone")
        : "Il manque la zone A";
}

/** Une carte de l'appareil où l'on peut jouer */
export type Playable = SavedMap & { readonly plan: Blueprint };

/** Encore là, lisible, et avec tout ce que ce mode demande */
export const allows = (
  map: SavedMap | null | undefined,
  mode: GameMode,
): map is Playable => !!map?.plan && !lackOf(map.plan, mode);

/** Les bots qu'on peut mettre sur cette carte */
export const crowdOf = (plan: Blueprint): number =>
  floorOf(plan) >= WIDE ? MAX_BOTS : FEWER;

/** Avec des bots pendant la visite : de quoi se battre, sans score ni fin */
export const FREE_RULES: MatchRules = {
  ...{ ...FIRST_RULES, bots: 5 },
  ...{ goal: Infinity, time: Infinity },
};

/** La carte officielle dont elle prend les armes et la troupe conseillées */
export const eraOf = ({ mood }: Blueprint): MapId => mood?.arms ?? "town";

/** Les règles de l'Arcade ; si la carte n'a pas ce que le mode demande, chacun pour soi */
export function craftRules(
  rules: MatchRules | null,
  plan: Blueprint,
): MatchRules {
  const wanted = rules ?? FIRST_RULES;
  const bots = Math.min(wanted.bots, crowdOf(plan));
  return lackOf(plan, wanted.mode)
    ? { ...FIRST_RULES, bots }
    : { ...wanted, bots };
}
