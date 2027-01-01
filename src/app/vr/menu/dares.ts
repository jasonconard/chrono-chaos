import type { HudState } from "../../game/hud-state";
import {
  type Result,
  isOpen,
  isWon,
  loadProgress,
  missing,
  nextOf,
} from "../../game/ligue";
import { aboutTrial, several, whyShut } from "../../game/ligue-words";
import {
  MEDALS,
  MEDAL_NAMES,
  type Medal,
  goalOf,
  rankOf,
  sayScore,
} from "../../game/medals";
import {
  FAMILIES,
  FAMILY_NAMES,
  type Family,
  type Reward,
  type Trial,
  isLeague,
  trialsOf,
} from "../../game/trials";
import { CAST } from "../../sim/cast";
import { MAPS } from "../../sim/maps";
import { button, medalAt, picture, text } from "./parts";
import { BODY, type Box, type Item, type Sheet, cell, split } from "./sheet";

/** Celles qu'on annonce : le reste est une affaire entre le jeu et le joueur */
const SHOWN = ["bronze", "silver", "gold"] as const satisfies readonly Medal[];

/** Le carré de la médaille, au bout droit d'un bouton */
const badge = ({ x, y, w, h }: Box): Box => ({
  ...{ x: x + w - h, y, w: h, h },
});

const prize = (reward: Reward, won: boolean): string =>
  "piece" in reward
    ? `${reward.name}, pour le créateur`
    : won
      ? CAST[reward.cast].name
      : "un personnage mystère";

export interface DarePages {
  pick(family: Family): void;
  show(trial: Trial): void;
  play(trial: Trial): void;
  cast(): void;
  /** « Retour », dans cette case */
  leave(at: Box): Item;
}

/** Ligues et défis : les familles */
export function familiesSheet({ pick, leave }: DarePages): Sheet {
  const progress = loadProgress();
  const at = (i: number) => cell(BODY, [2, 5], i);
  return {
    title: "Ligue et défis",
    items: [
      ...FAMILIES.map((id, i) => {
        const all = trialsOf(id);
        const done = all.filter((one) => progress[one.id]?.medal).length;
        const lacking = missing(id, progress);
        const league = isLeague(id);
        return button(
          ...([at(i), `${league ? "Ligue " : ""}${FAMILY_NAMES[id]}`] as const),
          () => pick(id),
          {
            more: lacking
              ? `Encore ${several(lacking)}`
              : `${several(done)} sur ${all.length}`,
          },
        );
      }),
      leave(at(FAMILIES.length)),
    ],
  };
}

/** Les épreuves d'une famille ; une épreuve fermée se regarde quand même */
export function trialsSheet(family: Family, { show, leave }: DarePages): Sheet {
  const progress = loadProgress();
  const at = (i: number) => cell(BODY, [2, 5], i);
  const all = trialsOf(family);
  return {
    title: `${isLeague(family) ? "Ligue " : ""}${FAMILY_NAMES[family]}`,
    items: [
      ...all.flatMap((trial, i) => [
        button(at(i), trial.name, () => show(trial), {
          more: isOpen(trial, progress) ? MAPS[trial.map].name : "Fermée",
          image: `assets/menu/maps/${trial.map}.webp`,
          badge: true,
        }),
        medalAt(badge(at(i)), progress[trial.id]?.medal ?? null),
      ]),
      leave(at(all.length)),
    ],
  };
}

/** Une ligne par médaille, et ce qu'elle demande */
const goals = (trial: Trial, box: Box, medal: Medal | null): readonly Item[] =>
  SHOWN.flatMap((one, i) => {
    const row = cell(box, [1, SHOWN.length], i, 4);
    const done = rankOf(medal) >= rankOf(one);
    // (tout est atteint : la médaille qu'on a prend la place de l'or)
    const sign = one === "gold" && rankOf(medal) > rankOf(one) ? medal : one;
    return [
      medalAt({ ...row, w: row.h }, sign),
      text(
        { ...row, x: row.x + row.h + 14, w: row.w - row.h - 14 },
        goalOf(trial, one),
        { size: 30, tone: done ? "gold" : "plain" },
      ),
    ];
  });

/** La fiche d'une épreuve, et de quoi la jouer */
export function trialSheet(
  trial: Trial,
  role: string,
  { play, cast, leave }: DarePages,
): Sheet {
  const progress = loadProgress();
  const feat = progress[trial.id];
  const open = isOpen(trial, progress);
  const won = isWon(trial, progress);
  const top = { ...BODY, h: BODY.h - 120 };
  const foot = { ...BODY, y: BODY.y + BODY.h - 100, h: 100 };
  const [left, right] = split(top, 0.4, 34);
  const line = (y: number, h: number): Box => ({ ...right, y: right.y + y, h });
  const at = (i: number) => cell(foot, [3, 1], i);
  return {
    title: trial.name,
    items: [
      picture({ ...left, h: 290 }, `assets/menu/maps/${trial.map}.webp`),
      text({ ...left, y: left.y + 310, h: 50 }, "À gagner avec l’argent :", {
        ...{ size: 26, tone: "soft" },
      }),
      text(
        { ...left, y: left.y + 360, h: 50 },
        prize(trial.reward, won) + (won ? " (gagné)" : ""),
        { size: 32, tone: "gold" },
      ),
      text(line(0, 56), trial.line, { size: 30 }),
      text(line(56, 56), aboutTrial(trial), { size: 26, tone: "soft" }),
      ...goals(trial, line(130, 250), feat?.medal ?? null),
      ...(feat
        ? [
            text(
              ...([
                line(400, 56),
                `Votre meilleur : ${sayScore(trial.measure, feat.best)}`,
              ] as const),
              { size: 30, tone: "soft" },
            ),
          ]
        : []),
      leave(at(0)),
      button(at(1), "Personnage", cast, { more: role }),
      open
        ? button(at(2), "Jouer", () => play(trial), { tone: "main" })
        : button(at(2), "Fermée", () => undefined, {
            ...{ off: true, more: whyShut(trial, progress) },
          }),
    ],
  };
}

export interface OverPages {
  again(): void;
  quit(): void;
  /** Quitte la partie, et montre cette épreuve */
  onward(trial: Trial): void;
}

const titleOf = (
  trial: Trial,
  { medal, won }: Result,
  named?: string | null,
) =>
  medal === "platinum"
    ? "Platine !"
    : medal
      ? (named ?? `Médaille : ${MEDAL_NAMES[medal]}`)
      : !trial.win || won
        ? "Raté de peu"
        : trial.drill
          ? "Temps écoulé"
          : "Perdu";

/** La fin d'une épreuve : la médaille, le score, ce qui s'ouvre, et la suite */
export function resultSheet(
  trial: Trial,
  result: Result,
  tale: HudState["tale"],
  { again, quit, onward }: OverPages,
): Sheet {
  const { medal, score, best, record, won, unlocked, opened } = result;
  const say = (value: number) => sayScore(trial.measure, value);
  const above = MEDALS[rankOf(medal)];
  const next = trial.family === "stealth" ? null : nextOf(trial);
  const ahead = next !== null && rankOf(medal) >= rankOf("silver");
  const top = { ...BODY, h: BODY.h - 120 };
  const foot = { ...BODY, y: BODY.y + BODY.h - 100, h: 100 };
  const [left, right] = split(top, 0.3, 34);
  const at = (i: number) => cell(foot, [next ? 3 : 2, 1], i);
  // (une course inachevée n'a pas de temps)
  const counted = won || trial.family !== "race";
  const lines: (readonly [string, "plain" | "soft" | "gold"])[] = [
    [`${FAMILY_NAMES[trial.family]}, ${trial.name}`, "soft"],
    ...(medal === "platinum"
      ? [
          [
            "Personne ne vous en avait parlé. Vous l’avez trouvée quand même.",
            "plain",
          ] as const,
        ]
      : tale?.line
        ? [[tale.line, "plain"] as const]
        : []),
    ...(counted ? [[say(score), "gold"] as const] : []),
    ...(record
      ? [["Record battu !", "gold"] as const]
      : best !== score
        ? [[`Votre meilleur : ${say(best)}`, "soft"] as const]
        : []),
    ...(tale?.costs ?? []).map(
      ({ name, count, lost }) =>
        [`${name} : ${count}${lost ? ` (−${lost})` : ""}`, "plain"] as const,
    ),
    ...(above && rankOf(above) <= rankOf("gold")
      ? [[`${MEDAL_NAMES[above]} : ${goalOf(trial, above)}`, "soft"] as const]
      : []),
    ...(unlocked
      ? [[`Débloqué : ${prize(trial.reward, true)} !`, "gold"] as const]
      : []),
    ...(opened
      ? [[`Ligue ${FAMILY_NAMES[opened]} ouverte`, "gold"] as const]
      : []),
  ];
  return {
    title: titleOf(trial, result, tale?.title),
    items: [
      medalAt({ ...left, h: 300 }, medal),
      ...lines.map(([words, tone], i) =>
        text(cell(right, [1, Math.max(8, lines.length)], i, 6), words, {
          ...{ size: 30, tone },
        }),
      ),
      button(at(0), tale ? "Les défis" : "Quitter", quit),
      button(at(1), "Rejouer", again, ahead ? {} : { tone: "main" }),
      ...(next
        ? [
            button(at(2), "Épreuve suivante", () => onward(next), {
              ...{ more: next.name, ...(ahead ? { tone: "main" } : {}) },
            }),
          ]
        : []),
    ],
  };
}
