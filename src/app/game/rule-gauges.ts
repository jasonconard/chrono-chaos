import type { VipRule } from "../sim/escort";
import { timely } from "../sim/quests";
import { clock } from "./hud-state";
import {
  BAGS,
  BONUSES,
  CLOCKS,
  GOALS,
  LIVES,
  type MatchRules,
  POINTS,
  ROUNDS,
  TIMES,
} from "./match-rules";

/** Ce qu'on met dans la partie, ou pas : chaque bouton s'allume seul */
export const EXTRAS: readonly (readonly [
  key: "kits" | "boosts" | "radar",
  name: string,
])[] = [
  ["kits", "Soins"],
  ["boosts", "Bonus"],
  ["radar", "Radar"],
];

const VIP_NAMES: readonly (readonly [VipRule, string])[] = [
  ["draw", "Au sort"],
  ["me", "Moi"],
  ["bot", "Un bot"],
];
/** À plusieurs, « moi » voudrait dire quelqu'un d'autre sur chaque appareil */
const VIPS_ONLINE: typeof VIP_NAMES = [
  ["draw", "Au sort"],
  ["me", "Joueur"],
  ["bot", "Bot"],
];

export const vipNames = (online: boolean): typeof VIP_NAMES =>
  online ? VIPS_ONLINE : VIP_NAMES;

/** Ce qu'un mode laisse régler, par crans */
export interface Gauge {
  readonly key:
    "goal" | "points" | "bags" | "round" | "lives" | "time" | "clock" | "bonus";
  readonly name: string;
  readonly stops: readonly number[];
  /** Le cran choisi, et ce qu'il vaut */
  readonly at: number;
  readonly value: string;
  readonly unit: string;
}

/** Des crans de plus en plus écartés, selon ce que compte le mode */
export function gaugesOf(rules: MatchRules): readonly Gauge[] {
  const { mode, goal, lives, time, bonus, points } = rules;
  const { clock: start, bags } = rules;
  if (mode === "countdown") {
    return [
      {
        ...{ key: "clock", name: "Au départ", stops: CLOCKS, unit: "" },
        ...{ at: CLOCKS.findIndex((n) => n === start), value: clock(start) },
      },
      {
        ...{ key: "bonus", name: "Par victime", stops: BONUSES, unit: "s" },
        ...{ at: BONUSES.findIndex((n) => n === bonus), value: `+${bonus}` },
      },
    ];
  }
  if (mode === "escort") {
    const { round } = rules;
    const at = ROUNDS.findIndex((n) => n === round);
    return [
      {
        ...{ key: "round", name: "Manche", stops: ROUNDS, unit: "" },
        ...{ at, value: clock(round) },
      },
    ];
  }
  const long = time === Infinity;
  const hours = time >= 3600;
  const score: Gauge =
    mode === "survival" || mode === "horde"
      ? {
          ...{ key: "lives", name: "Vies", stops: LIVES, unit: "" },
          ...{ at: LIVES.findIndex((n) => n === lives), value: `${lives}` },
        }
      : mode === "heist"
        ? {
            ...{ key: "bags", name: "Butins", stops: BAGS, unit: "" },
            ...{ at: BAGS.findIndex((n) => n === bags), value: `${bags}` },
          }
        : timely(mode)
          ? {
              ...{ key: "points", stops: POINTS },
              at: POINTS.findIndex((n) => n === points),
              value: `${points}`,
              ...(mode === "zones" || mode === "colossus"
                ? { name: "Points", unit: "" }
                : { name: "À tenir", unit: "s" }),
            }
          : {
              ...{ key: "goal", name: "Victimes", stops: GOALS, unit: "" },
              ...{ at: GOALS.findIndex((n) => n === goal), value: `${goal}` },
            };
  if (mode === "horde") {
    return [score];
  }
  return [
    // (au virus, seul le temps compte)
    ...(mode === "virus" ? [] : [score]),
    {
      ...{ key: "time", name: "Durée", stops: TIMES },
      at: TIMES.findIndex((n) => n === time),
      value: long ? "" : `${time / (hours ? 3600 : 60)}`,
      unit: long ? "illimitée" : hours ? "h" : "min",
    },
  ];
}
