import type { CastId } from "../sim/cast";
import { MEDALS, Medal, Outcome, beats, judge, rankOf } from "./medals";
import { loadSettings } from "./settings";
import {
  ALL_TRIALS,
  FAMILIES,
  Family,
  LEAGUES,
  TRIALS,
  Trial,
  isLeague,
  trialsOf,
} from "./trials";

/** Le meilleur résultat d'une épreuve : jamais une médaille sans score */
export interface Feat {
  readonly medal: Medal | null;
  readonly best: number;
}

export type Progress = Readonly<Record<string, Feat>>;

const KEY = "fps-ligue";
/** Ce qu'il faut de médailles dans une ligue pour ouvrir la suivante */
export const PASS = 4;

/** Ce qui est gagné sur cet appareil ; l'abîmé et l'inconnu ne comptent pas */
export function loadProgress(): Progress {
  try {
    const saved = (JSON.parse(localStorage.getItem(KEY) ?? "{}") ??
      {}) as Record<string, Partial<Feat> | null>;
    return Object.fromEntries(
      ALL_TRIALS.flatMap(({ id }) => {
        const { best, medal } = saved[id] ?? {};
        return typeof best === "number" && Number.isFinite(best)
          ? [[id, { best, medal: MEDALS.find((m) => m === medal) ?? null }]]
          : [];
      }),
    );
  } catch {
    return {};
  }
}

const medalIn = (progress: Progress, { id }: Trial): Medal | null =>
  progress[id]?.medal ?? null;

const medals = (progress: Progress, family: Family): number =>
  trialsOf(family).filter((trial) => medalIn(progress, trial)).length;

/** Combien de médailles manquent à la ligue d'avant ; 0 : ouverte */
export function missing(
  family: Family,
  progress = loadProgress(),
  { unlock } = loadSettings(),
): number {
  const before = LEAGUES[LEAGUES.indexOf(family as "pro") - 1];
  return before && !unlock ? Math.max(0, PASS - medals(progress, before)) : 0;
}

/** Une ligue s'ouvre d'un coup ; une famille de défis, l'un après l'autre */
export function isOpen(
  trial: Trial,
  progress = loadProgress(),
  settings = loadSettings(),
): boolean {
  if (settings.unlock) {
    return true;
  }
  if (isLeague(trial.family)) {
    return missing(trial.family, progress, settings) === 0;
  }
  const all = trialsOf(trial.family);
  const before = all[all.indexOf(trial) - 1];
  return !before || medalIn(progress, before) !== null;
}

/** Après celle-ci : la suivante de sa famille, sinon la première encore sans médaille */
export function nextOf(
  trial: Trial,
  progress = loadProgress(),
  settings = loadSettings(),
): Trial | null {
  const all = trialsOf(trial.family);
  const order = [
    ...all.slice(all.indexOf(trial) + 1),
    ...FAMILIES.flatMap(trialsOf).filter((one) => !medalIn(progress, one)),
  ];
  return (
    order.find((one) => one !== trial && isOpen(one, progress, settings)) ??
    null
  );
}

/** L'argent donne la récompense */
export const isWon = (trial: Trial, progress = loadProgress()): boolean =>
  rankOf(medalIn(progress, trial)) >= rankOf("silver");

const idOf = ({ reward }: Trial): string =>
  "cast" in reward ? reward.cast : reward.piece;
const KEEPERS = new Map(TRIALS.map((trial) => [idOf(trial), trial]));

/** Tous les personnages à débloquer, gagnés ici ou non */
export const PRIZES: readonly CastId[] = TRIALS.flatMap(({ reward }) =>
  "cast" in reward ? reward.cast : [],
);

/** L'épreuve qui retient ce personnage ou cette pièce ; nulle : il est à nous */
export function lockOf(
  id: string,
  progress = loadProgress(),
  { unlock } = loadSettings(),
): Trial | null {
  const trial = KEEPERS.get(id);
  return !trial || unlock || isWon(trial, progress) ? null : trial;
}

/** Tout ce qui reste à gagner, par récompense */
export function locks(): ReadonlyMap<string, Trial> {
  const [progress, settings] = [loadProgress(), loadSettings()];
  return new Map([...KEEPERS].filter(([id]) => lockOf(id, progress, settings)));
}

/** Les personnages que le hasard ne donne pas au joueur */
export const lockedCasts = (): CastId[] =>
  [...locks().values()].flatMap(({ reward }) =>
    "cast" in reward ? reward.cast : [],
  );

/** Ce que cette partie change */
export interface Result extends Outcome {
  readonly medal: Medal | null;
  /** Le meilleur score, celui-ci compris, et s'il vient d'être battu */
  readonly best: number;
  readonly record: boolean;
  /** Une médaille de plus que ce qu'on avait */
  readonly better: boolean;
  /** La récompense vient d'être gagnée */
  readonly unlocked: boolean;
  /** Une ligue vient de s'ouvrir */
  readonly opened: Family | null;
}

/** Juge une partie finie et retient le meilleur */
export function record(trial: Trial, outcome: Outcome): Result {
  const progress = loadProgress();
  const old = progress[trial.id];
  const medal = judge(trial, outcome);
  const better = rankOf(medal) > rankOf(old?.medal ?? null);
  const { measure } = trial;
  // (une partie perdue ne fait pas un meilleur score)
  const counts = medal !== null || !trial.win;
  const first = counts && !old;
  const beaten = counts && !!old && beats(measure, outcome.score, old.best);
  const feat: Feat = {
    medal: better ? medal : (old?.medal ?? null),
    best: first || beaten || !old ? outcome.score : old.best,
  };
  const next = { ...progress, [trial.id]: feat };
  if (counts) {
    save(next);
  }
  const shut = (now: Progress) =>
    LEAGUES.filter((one) =>
      missing(one, now, { ...loadSettings(), unlock: false }),
    );
  const after = shut(next);
  return {
    ...{ ...outcome, medal, best: feat.best, better },
    record: beaten,
    unlocked: !isWon(trial, progress) && isWon(trial, next),
    opened: shut(progress).find((one) => !after.includes(one)) ?? null,
  };
}

function save(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // (stockage interdit : la médaille vaut pour cette fois)
  }
}
