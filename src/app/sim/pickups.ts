import { carries, give } from "./arsenal";
import type { Fighter } from "./fighter";
import type { WeaponDef } from "./weapon";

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

/** Ce combattant la ramasse-t-il ? Pas s'il en porte déjà une. */
export const reaches = (fighter: Fighter, p: Pickup): boolean =>
  fighter.alive &&
  p.wait === 0 &&
  !carries(fighter, p.gives) &&
  Math.abs(fighter.body.y - p.y) < PICKUP.reach &&
  Math.hypot(fighter.body.x - p.x, fighter.body.z - p.z) < PICKUP.reach;

/** Il a cette arme en main, chargée, jusqu'à sa prochaine chute */
export function take(fighter: Fighter, pickup: Pickup): void {
  give(fighter, pickup.gives);
  pickup.wait = PICKUP.back;
}
