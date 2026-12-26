import { clock } from "./hud-state";
import { isOut, livesLeft, wins, campTotal } from "../sim/score";
import type { World } from "../sim/world";

/** Du plus simple au plus rare ; le platine ne s'annonce jamais avant d'être gagné */
export const MEDALS = ["bronze", "silver", "gold", "platinum"] as const;
export type Medal = (typeof MEDALS)[number];

export const MEDAL_NAMES: Readonly<Record<Medal, string>> = {
  ...{ bronze: "Bronze", silver: "Argent" },
  ...{ gold: "Or", platinum: "Platine" },
};

/** 0 : aucune, puis 1 pour le bronze */
export const rankOf = (medal: Medal | null): number =>
  medal ? MEDALS.indexOf(medal) + 1 : 0;

/** Ce qu'il faut atteindre pour chaque médaille, dans leur ordre */
export type Steps = readonly [
  bronze: number,
  silver: number,
  gold: number,
  platinum: number,
];

const s = (n: number) => (n > 1 ? "s" : "");
const count = (n: number, word: string) => `${n} ${word}${s(n)}`;
const more = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
/** 1 250, avec une espace fine insécable */
const thousands = (n: number) => n.toLocaleString("fr-FR");
/** Des secondes et leurs dixièmes : 1:04,2 */
export const lap = (seconds: number): string => {
  const tenths = Math.round(seconds * 10);
  return `${clock(tenths / 10)},${tenths % 10}`;
};

interface Rule {
  /** Le moins compte : une course */
  readonly less?: true;
  readonly of: (world: World) => number;
  /** Le score, tel qu'il s'affiche */
  readonly say: (score: number) => string;
  /** Ce qui s'ajoute à « Gagner », ou l'objectif entier quand il n'y a rien à gagner */
  readonly goal: (score: number) => string;
  /** Ce qui remplace « Gagner », pour le bronze puis pour les autres */
  readonly task?: readonly [first: string, then: string];
}

const best = (all: readonly number[]) => (all.length ? Math.max(...all) : 0);

/** Ce que mesure chaque épreuve */
export const MEASURES = {
  /** Mon avance sur le meilleur des autres, ou celle de mon camp */
  lead: {
    of: (world) => {
      const { me, fighters } = world;
      if (me.camp !== null) {
        const other = me.camp === 0 ? 1 : 0;
        return campTotal(world, me.camp) - campTotal(world, other);
      }
      const others = fighters.filter((f) => f !== me);
      return me.kills - best(others.map(({ kills }) => kills));
    },
    say: (n) => `${more(n)} d’avance`,
    goal: (n) => `avec ${n} point${s(n)} d’avance`,
  },
  kills: {
    of: ({ me }) => me.kills,
    say: (n) => count(n, "victime"),
    goal: (n) => `avec ${count(n, "victime")}`,
  },
  /** Le sablier : mes secondes, moins celles du meilleur des autres */
  sand: {
    of: ({ me, fighters }) =>
      Math.floor(me.points) -
      Math.floor(
        best(fighters.filter((f) => f !== me).map(({ points }) => points)),
      ),
    say: (n) => `${more(n)} s d’avance`,
    goal: (n) => `avec ${n} s d’avance`,
  },
  /** Le virus : mes secondes sain ; jusqu'au bout, mes victimes s'y ajoutent */
  sane: {
    of: ({ me, rules }) =>
      Math.round(me.points) >= rules.time && !me.sick
        ? rules.time + Math.max(0, me.kills)
        : Math.min(rules.time - 1, Math.floor(me.points)),
    say: (n) => `${n} point${s(n)}`,
    goal: (n) => `Rester sain ${n} s`,
  },
  wave: {
    of: ({ siege }) => siege?.wave ?? 0,
    say: (n) => `vague ${n}`,
    goal: (n) => `Atteindre la vague ${n}`,
  },
  /** Stand de tir et casse-tout */
  points: {
    of: ({ drill }) => drill?.score ?? 0,
    say: (n) => `${thousands(n)} point${s(n)}`,
    goal: (n) => `${thousands(n)} points`,
    task: ["Tout casser à temps", "Tout casser, avec"],
  },
  /** La survie d'une carte construite : combien de temps on a tenu, au dixième près */
  held: {
    of: ({ match }) => Math.round((match?.played ?? 0) * 10) / 10,
    say: lap,
    goal: (n) => `Tenir ${clock(n)}`,
  },
  /** La course : arrivé, au dixième près */
  time: {
    less: true,
    of: ({ match }) => Math.round((match?.played ?? 0) * 10) / 10,
    say: lap,
    goal: (n) => `Arriver en ${n % 1 ? lap(n) : clock(n)} au plus`,
  },
} as const satisfies Record<string, Rule>;

export type Measure = keyof typeof MEASURES;

const ruleOf = (measure: Measure): Rule => MEASURES[measure];

/** Ce qu'une épreuve demande */
export interface Goals {
  readonly measure: Measure;
  /** Sans victoire, pas de médaille */
  readonly win: boolean;
  readonly steps: Steps;
  /** L'objectif d'une médaille, dit autrement */
  readonly lines?: Readonly<Partial<Record<Medal, string>>>;
}

/** Une épreuve terminée, prête à juger */
export interface Outcome {
  readonly won: boolean;
  readonly score: number;
}

export const reaches = (measure: Measure, score: number, step: number) =>
  ruleOf(measure).less ? score <= step : score >= step;

/** Le premier score vaut mieux que le second */
export const beats = (measure: Measure, score: number, than: number) =>
  ruleOf(measure).less ? score < than : score > than;

export const sayScore = (measure: Measure, score: number): string =>
  ruleOf(measure).say(score);

/** La médaille que mérite cette partie ; nulle si aucune */
export function judge(goals: Goals, { won, score }: Outcome): Medal | null {
  if (goals.win && !won) {
    return null;
  }
  const reached = goals.steps.filter((step) =>
    reaches(goals.measure, score, step),
  );
  return MEDALS[reached.length - 1] ?? null;
}

/**
 * La médaille à viser maintenant : la prochaine quand le score monte, la meilleure encore
 * possible quand le temps passe ; nulle après l'or
 */
export function aimAt(goals: Goals, score: number): Medal | null {
  const shown = MEDALS.slice(0, rankOf("gold"));
  const ok = (medal: Medal) =>
    reaches(goals.measure, score, goals.steps[rankOf(medal) - 1]!);
  return (
    (ruleOf(goals.measure).less
      ? shown.reverse().find(ok)
      : shown.find((medal) => !ok(medal))) ?? null
  );
}

/** L'objectif d'une médaille, en une phrase */
export function goalOf(
  { measure, win, steps, lines }: Goals,
  medal: Medal,
): string {
  const line = lines?.[medal];
  if (line) {
    return line;
  }
  const rule = ruleOf(measure);
  const goal = rule.goal(steps[rankOf(medal) - 1]!);
  const [first, then] = rule.task ?? ["Gagner", "Gagner"];
  return !win || rule.less
    ? goal
    : medal === "bronze"
      ? first
      : `${then} ${goal}`;
}

/** Ce que vaut la partie à cet instant : à la fin, c'est son résultat */
export function outcomeOf(world: World, measure: Measure): Outcome {
  const { me, match, rules } = world;
  const score = ruleOf(measure).of(world);
  if (rules.mode === "virus") {
    return { score, won: !me.sick };
  }
  if (rules.mode === "horde") {
    return { score, won: livesLeft(world, me) > 0 };
  }
  if (world.drill) {
    // (au stand, le temps passe toujours ; ailleurs, il faut avoir tout fait)
    const { plan, done } = world.drill;
    return { score, won: done || plan.kind === "range" };
  }
  // (l'éliminé qui n'attend pas la fin n'a rien gagné)
  return { score, won: !!match && !isOut(world, me) && wins(world, me) };
}
