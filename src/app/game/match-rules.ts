import { RULES, Rules } from "../sim/world";

/** Ce qu'on règle avant une partie contre les bots ; leur niveau est un réglage */
export interface MatchRules extends Rules {
  readonly bots: number;
}

export const GOALS = [5, 10, 20, 30] as const;
/** Durées (s) */
export const TIMES = [180, 300, 600] as const;
/** Huit places dans une arène, dont la sienne */
export const MAX_BOTS = 7;

/** Les règles conseillées */
export const FIRST_RULES: MatchRules = { ...RULES, bots: MAX_BOTS };

const KEY = "fps-rules";

export function loadRules(): MatchRules {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? "{}",
    ) as Partial<MatchRules>;
    const flag = (key: "lethal" | "kits") =>
      typeof saved[key] === "boolean" ? saved[key] : FIRST_RULES[key];
    const { bots } = saved;
    const fair = Number.isInteger(bots) && bots! >= 1 && bots! <= MAX_BOTS;
    return {
      goal: GOALS.find((goal) => goal === saved.goal) ?? FIRST_RULES.goal,
      time: TIMES.find((time) => time === saved.time) ?? FIRST_RULES.time,
      ...{ lethal: flag("lethal"), kits: flag("kits") },
      bots: fair ? bots! : FIRST_RULES.bots,
    };
  } catch {
    return FIRST_RULES;
  }
}

export function saveRules(rules: MatchRules): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(rules));
  } catch {
    // (stockage interdit : les règles valent pour cette partie)
  }
}

export const isAdvised = (rules: MatchRules): boolean =>
  (Object.keys(FIRST_RULES) as (keyof MatchRules)[]).every(
    (key) => rules[key] === FIRST_RULES[key],
  );
