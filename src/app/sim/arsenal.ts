import type { Fighter } from "./fighter";
import { PAIR, REVOLVER, Weapon, WeaponDef, createWeapon } from "./weapon";

/** Temps pour sortir une arme avant de pouvoir s'en servir (s) */
const RAISE = 0.35;

export const carries = ({ weapon, bag }: Fighter, def: WeaponDef): boolean =>
  weapon.def === def || bag.some((other) => other.def === def);

/** Range l'arme en main : elle se détend, et son rechargement est à refaire */
function putAway({ weapon, bag }: Fighter): void {
  weapon.drawn = weapon.reloading = 0;
  weapon.wanted = false;
  bag.push(weapon);
}

/** Donne une arme et la met en main. Un deuxième revolver complète la paire. */
export function give(fighter: Fighter, def: WeaponDef): void {
  if (equip(fighter, def)) {
    return;
  }
  putAway(fighter);
  if (def === PAIR) {
    fighter.bag = fighter.bag.filter((other) => other.def !== REVOLVER);
  }
  fighter.weapon = createWeapon(def);
}

/** Prend en main une arme qu'il porte ; faux s'il ne l'a pas */
export function equip(fighter: Fighter, def: WeaponDef | undefined): boolean {
  if (fighter.weapon.def === def) {
    return true;
  }
  const next = fighter.bag.find((other) => other.def === def);
  if (!next) {
    return false;
  }
  putAway(fighter);
  fighter.bag = fighter.bag.filter((other) => other !== next);
  next.wait = Math.max(next.wait, RAISE);
  fighter.weapon = next;
  return true;
}

/** L'arme portée qui vient ensuite : la dernière rangée attend son tour */
export const nextWeapon = ({ bag }: Fighter): Weapon | null => bag[0] ?? null;
