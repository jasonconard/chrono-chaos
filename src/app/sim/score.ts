import type { Camp, Fighter } from "./fighter";
import type { GameMode, Match, Rules } from "./world";

/** De quoi juger une partie */
interface Game {
  readonly rules: Rules;
  readonly fighters: readonly Fighter[];
  readonly match: Match | null;
}

/** Du même camp, sans être la même personne */
export const allied = (a: Fighter, b: Fighter): boolean =>
  a !== b && a.camp !== null && a.camp === b.camp;

/** Ses tirs passent à travers lui */
export const spares = (
  rules: Pick<Rules, "friendly"> | undefined,
  by: Fighter,
  who: Fighter,
): boolean => allied(by, who) && !rules?.friendly;

export function campScore(fighters: readonly Fighter[], camp: Camp): number {
  let sum = 0;
  for (const f of fighters) {
    sum += f.camp === camp ? f.kills : 0;
  }
  return sum;
}

export const livesLeft = (
  { rules }: Pick<Game, "rules">,
  { deaths }: Fighter,
): number =>
  rules.mode === "survival" ? Math.max(0, rules.lives - deaths) : Infinity;

/** Plus de vies, ou plus de temps : il ne revient pas */
export const isOut = (game: Pick<Game, "rules">, who: Fighter): boolean =>
  livesLeft(game, who) === 0 || who.clock <= 0;

/** Les modes où l'on est éliminé : le dernier debout gagne */
export const knockout = (mode: GameMode): boolean =>
  mode === "survival" || mode === "countdown";

/** Combien sont encore dans la partie */
export function standing({
  rules,
  fighters,
}: Pick<Game, "rules" | "fighters">) {
  let count = 0;
  for (const f of fighters) {
    count += isOut({ rules }, f) ? 0 : 1;
  }
  return count;
}

/** La partie est gagnée, sans attendre la fin du temps */
export function settled({ rules, fighters, match }: Game): boolean {
  if (!match) {
    return false;
  }
  switch (rules.mode) {
    case "teams":
      return ([0, 1] as const).some(
        (camp) => campScore(fighters, camp) >= match.goal,
      );
    case "survival":
    case "countdown":
      return standing({ rules, fighters }) <= 1;
    default:
      return fighters.some(({ kills }) => kills >= match.goal);
  }
}

type Order = (a: Fighter, b: Fighter) => number;

const byKills: Order = (a, b) => b.kills - a.kills || a.deaths - b.deaths;

/** L'ordre du classement ; 0 : à égalité */
export function byRank(game: Game): Order {
  const { rules, fighters } = game;
  if (rules.mode === "teams") {
    const total = ([0, 1] as const).map((camp) => campScore(fighters, camp));
    return (a, b) =>
      a.camp === b.camp
        ? byKills(a, b)
        : total[b.camp!]! - total[a.camp!]! || a.camp! - b.camp!;
  }
  if (knockout(rules.mode)) {
    const left = (f: Fighter) =>
      rules.mode === "countdown" ? f.clock : livesLeft(game, f);
    return (a, b) =>
      left(b) - left(a) ||
      // (tombés tous les deux pour de bon : le dernier tombé passe devant)
      (isOut(game, a) ? a.since - b.since : 0) ||
      byKills(a, b);
  }
  return byKills;
}

/** Il fête la victoire, seul, à égalité ou avec son camp */
export function wins(game: Game, who: Fighter): boolean {
  const { rules, fighters } = game;
  if (rules.mode === "teams") {
    const other = who.camp === 0 ? 1 : 0;
    return campScore(fighters, who.camp!) >= campScore(fighters, other);
  }
  if (knockout(rules.mode)) {
    const order = byRank(game);
    return fighters.every((f) => order(who, f) <= 0);
  }
  return fighters.every(({ kills }) => kills <= who.kills);
}
