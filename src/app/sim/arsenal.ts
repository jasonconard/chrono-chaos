import { ARMS } from "./armory";
import type { Fighter } from "./fighter";
import { Weapon, WeaponDef, createWeapon } from "./weapon";

/** Temps pour sortir une arme avant de pouvoir s'en servir (s) */
const RAISE = 0.35;

/** Ce qu'il reste à celui qui n'a plus une seule balle */
export const LAST = ARMS.pan;

/** Plus rien à tirer, ni dans le chargeur ni en réserve */
export const dry = ({ def, ammo, spare }: Weapon): boolean =>
  !def.melee && ammo === 0 && spare === 0;

/** L'arme portée qui prend ces balles : celles d'un pistolet vont aussi à la paire */
export function owned(
  { weapon, bag }: Fighter,
  def: WeaponDef,
): Weapon | undefined {
  const all = [weapon, ...bag];
  return (
    all.find((one) => one.def === def) ??
    all.find((one) => one.def.single === def.id)
  );
}

/** Une arme qu'il n'a pas, ou dont la réserve est entamée */
export function wants(fighter: Fighter, def: WeaponDef): boolean {
  const own = owned(fighter, def);
  return !own || own.spare < own.def.spare;
}

/** Il porte cette arme, et sa réserve est entamée */
export function lacks(fighter: Fighter, def: WeaponDef): boolean {
  const own = owned(fighter, def);
  return !!own && own.spare < own.def.spare;
}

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
  fighter.bag = fighter.bag.filter(({ def: { id } }) => id !== def.single);
  fighter.weapon = createWeapon(def);
}

/** Refait le plein d'une arme portée, ou la lui donne */
export function supply(fighter: Fighter, def: WeaponDef): void {
  const own = owned(fighter, def);
  if (own) {
    own.spare = own.def.spare;
    leaveLast(fighter, own);
  } else {
    give(fighter, def);
  }
}

/**
 * Ajoute l'arme d'un vaincu et ses balles, sans changer ce qu'il a en main : au milieu
 * d'un duel, ce serait une mauvaise surprise
 */
export function loot(fighter: Fighter, def: WeaponDef, spare: number): void {
  const { bag, weapon } = fighter;
  let own = owned(fighter, def);
  if (own) {
    own.spare = Math.min(own.def.spare, own.spare + spare);
  } else {
    own = { ...createWeapon(def), spare };
    if (def.single === weapon.def.id) {
      fighter.weapon = own;
    } else {
      fighter.bag = bag.filter((o) => o.def.id !== def.single);
      fighter.bag.push(own);
    }
  }
  leaveLast(fighter, own);
}

/** De nouveau armé, il lâche la poêle de secours */
function leaveLast(fighter: Fighter, own: Weapon): void {
  if (fighter.weapon.def === LAST && fighter.start !== LAST) {
    equip(fighter, own.def);
  }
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
export const nextWeapon = ({ bag }: Fighter): Weapon | null =>
  // (une canette n'est pas une arme : elle a sa propre touche)
  bag.find((other) => !dry(other) && !other.def.lure) ?? null;
