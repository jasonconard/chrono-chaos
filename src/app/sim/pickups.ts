import type { Fighter } from "./fighter";
import { WeaponDef, createWeapon } from "./weapon";

export const PICKUP = {
  /** Distance pour ramasser, au sol et en hauteur (m) */
  reach: 0.9,
  /** Temps avant qu'il revienne (s) */
  back: 20,
} as const;

/** Une arme posée dans la salle. Un revolver : avec le sien, on a la paire. */
export interface Pickup {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly gives: WeaponDef;
  /** Temps avant son retour (s) ; 0 : il est là */
  wait: number;
}

/** Ce combattant la ramasse-t-il ? Pas s'il a déjà la même. */
export const reaches = ({ alive, weapon, body }: Fighter, p: Pickup): boolean =>
  alive &&
  p.wait === 0 &&
  weapon.def !== p.gives &&
  Math.abs(body.y - p.y) < PICKUP.reach &&
  Math.hypot(body.x - p.x, body.z - p.z) < PICKUP.reach;

/** Il a cette arme, chargée, jusqu'à sa prochaine chute */
export function take(fighter: Fighter, pickup: Pickup): void {
  fighter.weapon = createWeapon(pickup.gives);
  pickup.wait = PICKUP.back;
}
