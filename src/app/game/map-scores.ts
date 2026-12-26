import type { Blueprint, QuestKind } from "../craft/blueprint";
import { readBlueprint } from "../craft/read";
import { cleanName } from "../net/code";
import type { SavedMap } from "./map-shelf";
import { type Measure, beats, sayScore } from "./medals";

/** Le score de quelqu'un au défi d'une carte ; `by` vide : le sien */
export interface Score {
  readonly by: string;
  readonly value: number;
}

/** Les scores d'une carte, et l'empreinte du plan sur lequel ils ont été faits */
export interface Scores {
  readonly stamp: string;
  readonly mine?: number;
  /** Reçu avec la carte : celui qu'on essaie de battre */
  readonly rival?: Score;
}

/** Ce que compte chaque défi */
export const MEASURED: Readonly<Record<QuestKind, Measure>> = {
  ...{ race: "time", range: "points", smash: "points", siege: "held" },
};
/** Un score plus grand n'est pas d'ici : une heure, un million de points */
const MOST = { time: 3600, held: 3600, points: 1e6 } as const;
export const UNSIGNED = "Quelqu’un";

/** L'empreinte d'une carte, à son nom près : la même tant qu'on n'y touche pas */
export function stampOf(plan: Blueprint): string {
  const text = JSON.stringify(readBlueprint({ ...plan, name: "-" }) ?? plan);
  // (deux condensés de 32 bits : assez pour reconnaître un plan parmi les siens)
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  return `${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`;
}

const measureOf = (plan: Blueprint | null): Measure | null =>
  plan?.quest ? MEASURED[plan.quest.kind] : null;

/** Un score reçu ou relu, vérifié ; nul s'il est impossible */
export function readScore(value: unknown, plan: Blueprint): Score | null {
  const from = (value ?? {}) as Partial<Record<keyof Score, unknown>>;
  const measure = measureOf(plan) as keyof typeof MOST | null;
  const known = from.value;
  return measure &&
    typeof known === "number" &&
    known > 0 &&
    known <= MOST[measure] &&
    (measure !== "points" || Number.isInteger(known))
    ? { by: cleanName(from.by, UNSIGNED), value: known }
    : null;
}

type Scored = Pick<SavedMap, "plan" | "scores">;

/** Ses scores, s'ils sont bien ceux de cette carte ; nul si elle n'a pas de défi */
export function scoresOf({
  plan,
  scores,
}: Scored): Omit<Scores, "stamp"> | null {
  if (!plan?.quest) {
    return null;
  }
  const known = scores && scores.stamp === stampOf(plan) ? scores : null;
  return {
    ...(known?.mine === undefined ? {} : { mine: known.mine }),
    ...(known?.rival ? { rival: known.rival } : {}),
  };
}

/** Celui qu'il faut battre : le meilleur de tous, signé de rien quand c'est le sien */
export function targetOf(map: Scored): Score | null {
  const { mine, rival } = scoresOf(map) ?? {};
  return rival &&
    (mine === undefined || !beats(measureOf(map.plan)!, mine, rival.value))
    ? rival
    : mine === undefined
      ? null
      : { by: "", value: mine };
}

/** « Battez Max : 0:42,0 », ou son propre record ; vide sans score */
export function sayRival(plan: Blueprint, score: Score | null): string {
  const whose = score?.by ? `Battez ${score.by}` : "Votre record";
  return score ? `${whose} : ${sayScore(measureOf(plan)!, score.value)}` : "";
}

export const sayTarget = (map: Scored): string =>
  map.plan ? sayRival(map.plan, targetOf(map)) : "";

const withScores = <T extends Scored>(
  map: T,
  scores: Omit<Scores, "stamp">,
): T => ({ ...map, scores: { ...scores, stamp: stampOf(map.plan!) } });

/** Garde ce score s'il est le meilleur qu'on ait fait sur cette carte */
export function noted<T extends Scored>(
  map: T,
  value: number,
): { readonly map: T; readonly record: boolean } {
  const scores = scoresOf(map);
  const measure = measureOf(map.plan);
  if (
    !scores ||
    !measure ||
    (scores.mine !== undefined && !beats(measure, value, scores.mine))
  ) {
    return { map, record: false };
  }
  return { map: withScores(map, { ...scores, mine: value }), record: true };
}

/** Le score d'un autre arrive avec sa carte : on garde le meilleur à battre */
export function challenged<T extends Scored>(map: T, rival: Score | null): T {
  const scores = scoresOf(map);
  return !scores ||
    !rival ||
    (scores.rival &&
      !beats(measureOf(map.plan)!, rival.value, scores.rival.value))
    ? map
    : withScores(map, { ...scores, rival });
}

/** Ce qui part avec la carte : le meilleur score, signé ; nul s'il n'y en a pas */
export function scoreOf(map: Scored, me: string): Score | null {
  const target = targetOf(map);
  return target && { ...target, by: target.by || me || UNSIGNED };
}

/** Relus du stockage : abîmés, ils s'en vont */
export function readScores(
  value: unknown,
  plan: Blueprint | null,
): Scores | null {
  const { stamp, mine, rival } = (value ?? {}) as Partial<
    Record<keyof Scores, unknown>
  >;
  if (!plan || typeof stamp !== "string") {
    return null;
  }
  const own = readScore({ value: mine }, plan)?.value;
  const other = readScore(rival, plan);
  return own === undefined && !other
    ? null
    : {
        stamp,
        ...(own === undefined ? {} : { mine: own }),
        ...(other ? { rival: other } : {}),
      };
}
