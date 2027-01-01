import { hasQuest } from "../../craft/quests";
import { modesOf } from "../../craft/modes";
import type { KeptScore } from "../../game/keep-score";
import { crowdOf } from "../../game/craft-modes";
import { type MapQuest, QUEST_NAMES, isDone } from "../../game/map-quests";
import { sayTarget } from "../../game/map-scores";
import type { SavedMap } from "../../game/map-shelf";
import {
  MODE_NAMES,
  type MatchRules,
  inMode,
  loadRules,
  saveRules,
} from "../../game/match-rules";
import {
  MEDALS,
  MEDAL_NAMES,
  type Outcome,
  goalOf,
  judge,
  rankOf,
  sayScore,
} from "../../game/medals";
import type { VrPrefs } from "../prefs";
import { rulesLine } from "./rules";
import { button, medalAt, picture, text, turn } from "./parts";
import {
  BODY,
  type Box,
  type Item,
  type Sheet,
  cell,
  split,
  stepper,
} from "./sheet";

/** Autant de cartes par page */
export const PER_PAGE = 6;

export interface MapPages {
  show(map: SavedMap): void;
  leaf(by: 1 | -1): void;
  /** `quest` : son défi, au lieu d'une partie contre des bots */
  play(map: SavedMap, quest: boolean): void;
  arms(): void;
  rules(): void;
  cast(): void;
  leave(at: Box): Item;
}

/** Les règles d'une partie sur sa carte : le mode choisi, s'il y est possible */
export function ownRules(
  rules: MatchRules,
  plan: NonNullable<SavedMap["plan"]>,
  { bots }: VrPrefs,
): MatchRules {
  const fits = modesOf(plan).includes(rules.mode);
  const fair = fits ? rules : inMode(rules, "solo");
  return { ...fair, bots: Math.min(bots, crowdOf(plan)) };
}

/** Ses cartes, la plus récente d'abord ; nulles : on les cherche encore */
export function mapsSheet(
  maps: readonly SavedMap[] | null,
  leaf: number,
  { show, leaf: flip, leave }: MapPages,
): Sheet {
  const title = "Vos cartes";
  const at = (i: number) => cell(BODY, [2, 4], i);
  if (!maps?.length) {
    const words = maps
      ? "Aucune carte ici. Faites-en une dans l’éditeur, ou recevez celle d’un ami."
      : "On les cherche…";
    const box = { ...BODY, h: BODY.h * 0.6 };
    return {
      title,
      items: [
        text(box, words, { size: 34, align: "center" }),
        leave(cell(BODY, [1, 5], 4)),
      ],
    };
  }
  const leaves = Math.ceil(maps.length / PER_PAGE);
  const from = leaf * PER_PAGE;
  return {
    title,
    items: [
      ...maps.slice(from, from + PER_PAGE).map((map, i) => {
        const fine = map.plan !== null && modesOf(map.plan).length > 0;
        return button(at(i), map.name, () => show(map), {
          more: !fine
            ? "Vide ou illisible"
            : map.origin
              ? `De ${map.origin.by || "quelqu’un"}`
              : "Faite ici",
          ...(map.photo ? { image: map.photo } : {}),
          off: !fine,
        });
      }),
      leave(at(6)),
      ...(leaves > 1
        ? stepper(at(7), "Page", `${leaf + 1} sur ${leaves}`, flip)
        : []),
    ],
  };
}

/** Une carte : le mode, les adversaires, ou son défi */
export function mapSheet(
  map: SavedMap,
  prefs: VrPrefs,
  tune: (prefs: VrPrefs) => void,
  [kit, role]: readonly [kit: string, role: string],
  { play, arms, rules: open, cast, leave }: MapPages,
): Sheet {
  const plan = map.plan!;
  const rules = ownRules(loadRules(), plan, prefs);
  const top = { ...BODY, h: 250 };
  const low = { ...BODY, y: BODY.y + 270, h: BODY.h - 270 };
  const [view, rest] = split(top, 0.42);
  const row = (i: number) => cell(rest, [1, 2], i);
  const at = (i: number) => cell(low, [2, 3], i);
  return {
    title: map.name,
    items: [
      map.photo
        ? picture(view, map.photo)
        : text(view, "?", { size: 160, align: "center" }),
      ...stepper(row(0), "Mode", MODE_NAMES[rules.mode], (by) =>
        saveRules(inMode(loadRules(), turn(modesOf(plan), rules.mode, by))),
      ),
      ...stepper(row(1), "Adversaires", `${rules.bots}`, (by) =>
        tune({
          ...prefs,
          bots: Math.min(crowdOf(plan), Math.max(1, rules.bots + by)),
        }),
      ),
      button(at(0), "Armes", arms, { more: kit }),
      button(at(1), "Personnage", cast, { more: role }),
      ...(plan.quest && hasQuest(plan)
        ? [
            button(
              ...([at(2), `Défi : ${QUEST_NAMES[plan.quest.kind]}`] as const),
              () => play(map, true),
              { more: sayTarget(map) || "Aucun score à battre" },
            ),
          ]
        : []),
      button(at(3), "Jouer contre des bots", () => play(map, false), {
        tone: "main",
      }),
      leave(at(4)),
      button(at(5), "Règles", open, { more: rulesLine() }),
    ],
  };
}

/** La fin du défi d'une de ses cartes */
export function questSheet(
  name: string,
  quest: MapQuest,
  outcome: Outcome,
  score: KeptScore | null,
  { again, quit }: { again(): void; quit(): void },
): Sheet {
  const done = isDone(quest, outcome);
  const medal = judge(quest, outcome);
  const above = quest.rival ? MEDALS[rankOf(medal)] : undefined;
  const say = (value: number) => sayScore(quest.measure, value);
  const top = { ...BODY, h: BODY.h - 120 };
  const foot = { ...BODY, y: BODY.y + BODY.h - 100, h: 100 };
  const [left, right] = split(top, 0.3, 34);
  const lines = [
    `${QUEST_NAMES[quest.kind]}, ${name}`,
    ...(done ? [say(outcome.score)] : []),
    ...(score?.record
      ? ["Votre record !"]
      : score?.best
        ? [`Votre meilleur : ${say(score.best)}`]
        : []),
    ...(above && rankOf(above) <= rankOf("gold")
      ? [`${MEDAL_NAMES[above]} : ${goalOf(quest, above)}`]
      : []),
    ...(score?.kept === false
      ? ["Ce score n’a pas pu être gardé sur cet appareil."]
      : []),
  ];
  return {
    title: medal
      ? `Médaille : ${MEDAL_NAMES[medal]}`
      : !done
        ? "Temps écoulé"
        : quest.rival
          ? "Raté de peu"
          : "Terminé",
    items: [
      ...(quest.rival ? [medalAt({ ...left, h: 300 }, medal)] : []),
      ...lines.map((line, i) =>
        text(cell(right, [1, 6], i), line, {
          ...{ size: i === 1 ? 44 : 30, tone: i === 1 ? "gold" : "plain" },
        }),
      ),
      button(cell(foot, [2, 1], 0), "Quitter", quit),
      button(cell(foot, [2, 1], 1), "Rejouer", again, { tone: "main" }),
    ],
  };
}
