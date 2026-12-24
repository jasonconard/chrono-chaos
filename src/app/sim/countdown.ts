import type { Fighter } from "./fighter";
import { isOut } from "./score";
import type { Rules, World } from "./world";
import type { Zone } from "./zones";

/** Ce que coûte une chute (s) */
export const TOLL = 10;
/** En plus du gain, pour un coup en pleine tête (s) */
const SKILL = 5;
/** D'abord à vitesse normale, puis une fois de plus à chaque durée pareille (s) */
const HASTE = 120;

/** La vitesse des chronos, après `played` secondes : la partie finit toujours */
export const paceAt = (played: number): number => Math.max(1, played / HASTE);

/** Ce que rapporte une victime (s) */
export const prize = (
  { bonus }: Pick<Rules, "bonus">,
  zone: Zone,
  crush = false,
): number => bonus + (zone === "head" && !crush ? SKILL : 0);

/** Une chute : le vaincu perd du temps, le vainqueur en gagne */
export function settle(
  { rules }: Pick<World, "rules">,
  who: Fighter,
  by: Fighter,
  zone: Zone,
  crush: boolean,
): void {
  if (rules.mode !== "countdown") {
    return;
  }
  who.clock = Math.max(0, who.clock - TOLL);
  // (une flèche partie avant son élimination ne ranime personne)
  if (by !== who && !isOut({ rules }, by)) {
    by.clock += prize(rules, zone, crush);
  }
}

/** Fait passer le temps de ceux qui sont debout ; à zéro, ils tombent */
export function runClocks(
  { rules, fighters, match }: Pick<World, "rules" | "fighters" | "match">,
  dt: number,
  fall: (who: Fighter) => void,
): void {
  if (!match || rules.mode !== "countdown") {
    return;
  }
  for (const who of fighters) {
    if (!who.alive) {
      continue;
    }
    who.clock = Math.max(0, who.clock - dt * paceAt(match.played));
    if (who.clock === 0) {
      fall(who);
    }
  }
}
