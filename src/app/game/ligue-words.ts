import { MAPS } from "../sim/maps";
import { clock } from "./hud-state";
import { loadProgress, missing } from "./ligue";
import { MODE_NAMES, summary } from "./match-rules";
import { loadSettings } from "./settings";
import {
  FAMILY_NAMES,
  LEAGUES,
  type Trial,
  isLeague,
  trialsOf,
} from "./trials";
import { WEAPON_NAMES } from "./weapon-names";

export const several = (n: number) => `${n} médaille${n > 1 ? "s" : ""}`;

/** Où se joue une épreuve, et ses règles, en une phrase */
export function aboutTrial({ rules, map, drill, set }: Trial): string {
  const { name } = MAPS[map];
  if (rules.time === Infinity) {
    return `${name}. Seul contre ${rules.bots} gardes, à mains nues`;
  }
  if (drill) {
    const arm = WEAPON_NAMES[set[0]!];
    return `${name}. Seul, ${clock(rules.time)} au plus. ${arm}`;
  }
  return `${name}. ${MODE_NAMES[rules.mode]} : ${summary(rules)}`;
}

/** Ce qu'il faut faire pour ouvrir une épreuve fermée */
export function whyShut(
  { family, id }: Trial,
  progress = loadProgress(),
  settings = loadSettings(),
): string {
  if (isLeague(family)) {
    const lacking = missing(family, progress, settings);
    const before = LEAGUES[LEAGUES.indexOf(family as "pro") - 1]!;
    return `Encore ${several(lacking)} en ligue ${FAMILY_NAMES[before]}`;
  }
  const all = trialsOf(family);
  const before = all[all.findIndex((one) => one.id === id) - 1]!;
  return `D’abord une médaille dans «\u00a0${before.name}\u00a0»`;
}
