import { type ColossusEvent, GIANT } from "../sim/colossus";
import { ESCORT } from "../sim/escort";
import { FIGHT, type Fighter } from "../sim/fighter";
import type { World } from "../sim/world";

/** Ce qu'il lui reste de vie, en pour cent */
export const vigour = ({ giant, vip, health }: Fighter): number => {
  const most = giant ? GIANT.health : vip ? ESCORT.health : FIGHT.health;
  return Math.ceil((health / most) * 100);
};

export function colossusQuest({ reign, me }: World): string {
  const { who, wait } = reign!;
  if (!who?.alive) {
    return `Le Colosse arrive dans ${Math.max(0, Math.ceil(wait))} s`;
  }
  // (par pas de 5 : la phrase ne tremble pas à chaque balle)
  const left = Math.ceil(vigour(who) / 5) * 5;
  return who === me
    ? "Vous êtes le Colosse : tenez bon !"
    : `Abattez ${who.name}, le Colosse ! ${left} %`;
}

export function colossusNews(
  { who, from }: ColossusEvent,
  { me }: World,
): string {
  if (who === me) {
    return from
      ? `Vous avez abattu ${from.name} : à vous de régner !`
      : "Vous êtes le Colosse !";
  }
  return from === me
    ? `${who.name} vous a abattu et prend votre place !`
    : from
      ? `${who.name} abat ${from.name} et devient le Colosse !`
      : `${who.name} devient le Colosse !`;
}
