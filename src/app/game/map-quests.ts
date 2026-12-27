import type { QuestKind } from "../craft/blueprint";
import { Lattice } from "../craft/lattice";
import { RANGE_TIME, SMASH_TIME, drillOf, hasQuest } from "../craft/quests";
import type { WeaponSet } from "../sim/armory";
import type { DrillPlan } from "../sim/drill";
import { troopsOf } from "../sim/horde";
import type { Level } from "../sim/level";
import type { WorldOptions } from "../sim/world";
import type { Craft } from "./craft";
import { crowdOf, eraOf } from "./craft-modes";
import type { Creation } from "./creations";
import { type Loadout, setOf } from "./loadout";
import { MEASURED, type Score } from "./map-scores";
import { type MatchRules, advised } from "./match-rules";
import {
  type Goals,
  type Measure,
  type Outcome,
  type Steps,
  sayScore,
} from "./medals";
import { playerOf } from "./solo";

export const QUEST_NAMES: Readonly<Record<QuestKind, string>> = {
  ...{ race: "Course", range: "Tir aux cibles" },
  ...{ smash: "Casse-tout", siege: "Survie" },
};

/** Le défi d'une carte construite, prêt à jouer : tout est imposé, sauf le personnage */
export interface MapQuest extends Goals {
  readonly kind: QuestKind;
  /** Celui d'un autre, à battre ; nul : il n'y en a pas, et pas de médaille */
  readonly rival: Score | null;
  readonly rules: MatchRules;
  readonly level: Level;
  readonly set: WeaponSet;
  /** Nulle pour la survie, qui se joue contre la horde */
  readonly drill: DrillPlan | null;
}

/** L'argent : à moins de 25 % du score à battre */
const CLOSE = 1.25;
/** Le bronze, quand il n'y a rien à finir : la moitié du score */
const HALF = 0.5;

/** Un cran de mieux : le temps se lit au dixième */
const TENTH = 0.1;
const round = (v: number) => Math.round(v * 10) / 10;

/** Bronze, argent, or ; la quatrième, secrète, ne se gagne que dans la Ligue */
function stepsFor(measure: Measure, rival: Score | null): Steps {
  const { value } = rival ?? {};
  if (measure === "time") {
    return value === undefined
      ? [-1, -1, -1, -1]
      : [Infinity, round(value * CLOSE), round(value - TENTH), -1];
  }
  const more = measure === "points" ? 1 : TENTH;
  return value === undefined
    ? [Infinity, Infinity, Infinity, Infinity]
    : [value * HALF, value / CLOSE, round(value + more), Infinity];
}

/** Le défi de cette carte ouverte ; nul si elle n'en a pas, ou s'il n'est pas prêt */
export function questOf(
  { plan, room }: Pick<Craft, "plan" | "room">,
  rival: Score | null,
): MapQuest | null {
  const { quest } = plan;
  if (!quest || !hasQuest(plan)) {
    return null;
  }
  const { kind } = quest;
  const measure = MEASURED[kind];
  const alone = { bots: 0, kits: false, boosts: false };
  // (la course et la survie n'ont pas de limite : le chrono monte)
  const alive = { lives: 1, time: Infinity };
  const time = { race: Infinity, range: RANGE_TIME, smash: SMASH_TIME };
  const say = rival && sayScore(measure, rival.value);
  return {
    ...{ kind, rival, measure, level: "normal" },
    // (ce qui reste à casser hors d'atteinte n'empêche pas de compter le reste)
    win: kind === "race",
    steps: stepsFor(measure, rival),
    ...(rival ? { lines: { gold: `Battre ${rival.by} : ${say}` } } : {}),
    set: setOf(eraOf(plan)),
    rules:
      kind === "siege"
        ? {
            ...advised("horde"),
            ...{ bots: crowdOf(plan), boosts: false, ...alive },
          }
        : { ...advised("solo"), ...alone, time: quest.time ?? time[kind] },
    drill: drillOf(plan, new Lattice(plan), room.spawn),
  };
}

/** Ce résultat est un score : une course inachevée n'en est pas un, ni zéro point */
export const isDone = ({ win }: MapQuest, { won, score }: Outcome): boolean =>
  (won || !win) && score > 0;

/** La partie : on choisit seulement qui l'on est */
export function questWorld(
  { rules, set, drill }: MapQuest,
  loadout: Loadout,
  seed: number,
  creations: readonly Creation[] = [],
): WorldOptions {
  return {
    ...{ rules, seed, set },
    ...(drill ? { drill } : {}),
    humans: [playerOf(loadout, seed, creations).me],
    bots: rules.mode === "horde" ? troopsOf(rules.bots) : [],
  };
}
