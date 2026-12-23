import type { Fighter } from "./fighter";
import { FIGHT } from "./fighter";
import type { Room } from "./room";
import type { Zone } from "./zones";

export const KIT = {
  /** Santé rendue, et armure donnée (points) */
  heal: 50,
  armor: 50,
  reach: 0.9,
  /** Temps avant qu'il revienne (s) */
  back: 20,
} as const;

export type KitKind = "health" | "armor";

/** Un soin ou une armure posés dans l'arène : la santé ne remonte pas autrement */
export interface Kit {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly gives: KitKind;
  /** Temps avant son retour (s) ; 0 : il est là */
  wait: number;
}

export const createKits = ({ kits = [] }: Room): Kit[] =>
  kits.map((spot) => ({ ...spot, wait: 0 }));

/** En a-t-il l'usage ? Sinon, il le laisse aux autres. */
export const needs = ({ health, armor }: Fighter, kind: KitKind): boolean =>
  kind === "health" ? health < FIGHT.health : armor < KIT.armor;

export function reachesKit(fighter: Fighter, kit: Kit): boolean {
  const { x, y, z } = fighter.body;
  return (
    fighter.alive &&
    kit.wait === 0 &&
    Math.abs(y - kit.y) < KIT.reach &&
    Math.hypot(x - kit.x, z - kit.z) < KIT.reach &&
    needs(fighter, kit.gives)
  );
}

export function useKit(fighter: Fighter, kit: Kit): void {
  if (kit.gives === "health") {
    fighter.health = Math.min(FIGHT.health, fighter.health + KIT.heal);
  } else {
    fighter.armor = KIT.armor;
  }
  kit.wait = KIT.back;
}

/** L'armure encaisse d'abord, sauf à la tête ; rend ce qui reste pour la santé */
export function absorb(fighter: Fighter, zone: Zone, damage: number): number {
  const kept = zone === "head" ? 0 : Math.min(fighter.armor, damage);
  fighter.armor -= kept;
  return damage - kept;
}
