import {
  MODE_NAMES,
  type MatchRules,
  advised,
  isAdvised,
  loadRules,
  saveRules,
} from "../../game/match-rules";
import { loadLoadout, saveLoadout } from "../../game/loadout";
import { ANYONE, READY, loadTroops, troopView } from "../../game/troops";
import { EXTRAS, gaugesOf, vipNames } from "../../game/rule-gauges";
import { sided } from "../../sim/quests";
import { button, turn } from "./parts";
import { BODY, type Box, type Item, type Sheet, cell, stepper } from "./sheet";

type Line = readonly [string, string, (by: 1 | -1) => void];

const clamp = (at: number, { length }: readonly unknown[]) =>
  Math.min(length - 1, Math.max(0, at));

/** Ce que compte la partie : les mêmes règles que sur les autres écrans */
export function rulesSheet(
  online: boolean,
  leave: (at: Box) => Item,
  rules = loadRules(),
): Sheet {
  const change = (part: Partial<MatchRules>) =>
    saveRules({ ...loadRules(), ...part });
  const flag = (
    key: "lethal" | "friendly" | (typeof EXTRAS)[number][0],
    name: string,
  ): Line => [
    name,
    rules[key] ? "Oui" : "Non",
    () => change({ [key]: !rules[key] }),
  ];
  const lines: readonly Line[] = [
    ...gaugesOf(rules).map(({ key, name, stops, at, value, unit }): Line => [
      ...([name, `${value} ${unit}`.trim()] as const),
      (by: 1 | -1) => change({ [key]: stops[clamp(at + by, stops)] }),
    ]),
    ...(rules.mode === "escort"
      ? [
          [
            "Protégé",
            vipNames(online).find(([id]) => id === rules.vip)![1],
            (by: 1 | -1) =>
              change({
                vip: turn(
                  vipNames(online).map(([id]) => id),
                  rules.vip,
                  by,
                ),
              }),
          ] as const,
        ]
      : []),
    flag("lethal", "Un tir tue"),
    ...(sided(rules.mode) ? [flag("friendly", "Tir allié")] : []),
    ...EXTRAS.map(([key, name]) => flag(key, name)),
  ];
  const loadout = loadLoadout();
  const troop = troopView(loadout.troop, loadout.map);
  // (nulle : celle de la carte)
  const troops = [
    null,
    ANYONE,
    ...[...loadTroops(), ...READY].map(({ id }) => id),
  ];
  const at = (i: number) => cell(BODY, [2, 5], i);
  return {
    title: `Règles : ${MODE_NAMES[rules.mode]}`,
    items: [
      ...lines.flatMap((line, i) => stepper(at(i), ...line)),
      ...(rules.mode === "horde"
        ? []
        : stepper(at(7), "Troupe des bots", troop.name, (by) =>
            saveLoadout({
              ...loadLoadout(),
              troop: turn(troops, loadout.troop, by),
            }),
          )),
      button(
        ...([at(8), "Conseillées"] as const),
        // (le nombre de bots se règle ailleurs)
        () => change({ ...advised(rules.mode), bots: rules.bots }),
        { on: isAdvised({ ...rules, bots: advised(rules.mode).bots }) },
      ),
      leave(at(9)),
    ],
  };
}

export const rulesLine = (): string => {
  const rules = loadRules();
  const { bots } = advised(rules.mode);
  return isAdvised({ ...rules, bots }) ? "Conseillées" : "À votre façon";
};
