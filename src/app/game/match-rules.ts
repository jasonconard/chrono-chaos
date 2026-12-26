import { clock } from "./hud-state";
import { GameMode, RULES, Rules } from "../sim/world";

/** Ce qu'on règle avant une partie contre les bots ; leur niveau est un réglage */
export interface MatchRules extends Rules {
  readonly bots: number;
}

export const GOALS = [5, 10, 15, 20, 30, 50, 75, 100] as const;
/** Durées (s) ; la dernière : sans limite */
export const TIMES = [
  ...[180, 300, 600, 900, 1200, 1800, 2700, 3600],
  Infinity,
] as const;
/** Secondes à tenir le sablier, ou points des zones */
export const POINTS = [30, 60, 90, 120, 150, 200, 300, 500] as const;
/** Butins à rapporter */
/** La protection rapprochée : la durée d'une manche (s), et qui est le protégé */
export const ROUNDS = [60, 90, 120, 150, 180, 240, 300] as const;
export const VIPS = ["draw", "me", "bot"] as const;
export const BAGS = [1, 2, 3, 4, 5, 7, 10] as const;
export const LIVES = [1, 3, 5, 10, 20, 30, 50, 100] as const;
/** Compte à rebours : le temps de départ, et le gain par victime (s) */
export const CLOCKS = [30, 45, 60, 90, 120, 180, 240, 300] as const;
export const BONUSES = [5, 10, 15, 20, 30, 45, 60] as const;
/** Sur les plus grandes cartes (mostBots, sim/maps.ts) */
export const MAX_BOTS = 9;
/** Huit combattants, soi compris */
const USUAL = 7;

export const MODE_NAMES: Readonly<Record<GameMode, string>> = {
  solo: "Chacun pour soi",
  teams: "Équipes",
  survival: "Survie",
  countdown: "Compte à rebours",
  hourglass: "Le sablier",
  zones: "Zones",
  virus: "Virus",
  horde: "Horde",
  heist: "Le Magot",
  colossus: "Le Colosse",
  escort: "Protection rapprochée",
};

/** Les règles conseillées, et ce qui en change selon le mode */
export const FIRST_RULES: MatchRules = { ...RULES, bots: USUAL };
const TWEAKS: Readonly<Record<GameMode, Partial<MatchRules>>> = {
  solo: {},
  teams: { goal: 20, time: 300 },
  survival: { time: 300 },
  countdown: {},
  hourglass: { points: 60, time: 300 },
  zones: { points: 200, time: 300 },
  virus: { time: 180 },
  // (autant à la fois que la carte en accepte)
  horde: { bots: MAX_BOTS },
  heist: { bags: 3, time: 300 },
  colossus: { points: 60, time: 300 },
  escort: {},
};
/** Les règles sans effet dans un mode ne comptent pas */
const UNUSED: Readonly<Record<GameMode, readonly (keyof MatchRules)[]>> = {
  solo: ["friendly", "lives", "clock", "bonus", "points"],
  teams: ["lives", "clock", "bonus", "points"],
  survival: ["friendly", "goal", "clock", "bonus", "points"],
  countdown: ["friendly", "goal", "lives", "time", "points"],
  hourglass: ["friendly", "goal", "lives", "clock", "bonus"],
  zones: ["goal", "lives", "clock", "bonus"],
  virus: ["friendly", "goal", "lives", "clock", "bonus", "points"],
  horde: ["friendly", "goal", "time", "clock", "bonus", "points"],
  heist: ["goal", "lives", "clock", "bonus", "points"],
  colossus: ["friendly", "goal", "lives", "clock", "bonus"],
  escort: ["goal", "lives", "time", "clock", "bonus", "points"],
};
/** Celles d'un seul mode ne comptent que là */
const OWN: Partial<Record<keyof MatchRules, GameMode>> = {
  ...{ bags: "heist", round: "escort", vip: "escort" },
};

export const advised = (mode: GameMode): MatchRules => ({
  ...{ ...FIRST_RULES, ...TWEAKS[mode] },
  mode,
});

const KEY = "fps-rules";

export function loadRules(): MatchRules {
  try {
    return readRules(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return FIRST_RULES;
  }
}

/** Des règles enregistrées, ou reçues d'un autre appareil : l'inconnu redevient conseillé */
export function readRules(value: unknown): MatchRules {
  const saved = (value ?? {}) as Partial<MatchRules>;
  const known = Object.keys(MODE_NAMES) as GameMode[];
  const first = advised(known.find((id) => id === saved.mode) ?? "solo");
  const flag = (key: "lethal" | "kits" | "friendly" | "radar") =>
    typeof saved[key] === "boolean" ? saved[key] : first[key];
  const endless = saved.time === null ? Infinity : undefined;
  const { bots } = saved;
  const fair = Number.isInteger(bots) && bots! >= 1 && bots! <= MAX_BOTS;
  return {
    mode: first.mode,
    goal: GOALS.find((goal) => goal === saved.goal) ?? first.goal,
    points: POINTS.find((points) => points === saved.points) ?? first.points,
    bags: BAGS.find((bags) => bags === saved.bags) ?? first.bags,
    // (l'infini s'enregistre « null »)
    time: TIMES.find((time) => time === (saved.time ?? endless)) ?? first.time,
    lives: LIVES.find((lives) => lives === saved.lives) ?? first.lives,
    clock: CLOCKS.find((clock) => clock === saved.clock) ?? first.clock,
    bonus: BONUSES.find((bonus) => bonus === saved.bonus) ?? first.bonus,
    round: ROUNDS.find((round) => round === saved.round) ?? first.round,
    vip: VIPS.find((vip) => vip === saved.vip) ?? first.vip,
    ...{ lethal: flag("lethal"), kits: flag("kits") },
    ...{ friendly: flag("friendly"), radar: flag("radar") },
    bots: fair ? bots! : first.bots,
  };
}

export function saveRules(rules: MatchRules): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(rules));
  } catch {
    // (stockage interdit : les règles valent pour cette partie)
  }
}

export function isAdvised(rules: MatchRules): boolean {
  const first = advised(rules.mode);
  return (Object.keys(first) as (keyof MatchRules)[]).every(
    (key) =>
      UNUSED[rules.mode].includes(key) ||
      (OWN[key] ?? rules.mode) !== rules.mode ||
      rules[key] === first[key],
  );
}

/** Les deux camps : le sien a la place en trop */
export const sidesOf = ({ bots }: MatchRules): string =>
  `${Math.ceil((bots + 1) / 2)} contre ${Math.floor((bots + 1) / 2)}`;

/** L'essentiel en une ligne */
export function summary(rules: MatchRules): string {
  const { mode, goal, time, lives, bonus, points } = rules;
  const long =
    time === Infinity
      ? "sans limite"
      : time < 3600
        ? `${time / 60} min`
        : `${time / 3600} h`;
  return {
    solo: `${goal} victimes, ${long}`,
    teams: `${sidesOf(rules)}, ${goal} victimes`,
    survival: `${lives} ${lives > 1 ? "vies" : "vie"} chacun`,
    countdown: `${clock(rules.clock)} au départ, +${bonus} s`,
    hourglass: `${points} s à tenir, ${long}`,
    zones: `${sidesOf(rules)}, ${points} points`,
    virus: `${long} à tenir`,
    horde: `${lives} ${lives > 1 ? "vies" : "vie"}, ${rules.bots} à la fois`,
    heist: `${sidesOf(rules)}, ${rules.bags} butin${rules.bags > 1 ? "s" : ""}`,
    colossus: `${points} points, ${long}`,
    escort: `${sidesOf(rules)}, 2 × ${clock(rules.round)}`,
  }[mode];
}

/** Les modes qui se jouent à plusieurs */
export const ONLINE_MODES: readonly GameMode[] = [
  ...(["solo", "teams", "survival", "countdown", "horde"] as const),
  ...(["hourglass", "zones", "virus"] as const),
];

/** Les règles d'une partie en ligne : un mode qui s'y joue, et toutes les places prises */
export function onlineRules(rules: MatchRules): MatchRules {
  const good = ONLINE_MODES.includes(rules.mode);
  const own = good ? rules : inMode(rules, "solo");
  // (la horde vient en plus des joueurs : son nombre se choisit)
  return own.mode === "horde" ? own : { ...own, bots: USUAL };
}

/** Change de mode : les règles conseillées le restent, les siennes aussi */
export const inMode = (rules: MatchRules, mode: GameMode): MatchRules =>
  isAdvised(rules) ? advised(mode) : { ...rules, mode };
