import type { Fighter } from "./fighter";
import { PAIR, createWeapon } from "./weapon";

export const PICKUP = {
  /** Distance pour ramasser, au sol et en hauteur (m) */
  reach: 0.9,
  /** Temps avant qu'il revienne (s) */
  back: 20,
} as const;

/** Un revolver posé dans la salle : avec le sien, on a la paire */
export interface Pickup {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Temps avant son retour (s) ; 0 : il est là */
  wait: number;
}

/** Ce combattant le ramasse-t-il ? La paire ne se cumule pas. */
export const reaches = ({ alive, weapon, body }: Fighter, p: Pickup): boolean =>
  alive &&
  p.wait === 0 &&
  weapon.def !== PAIR &&
  Math.abs(body.y - p.y) < PICKUP.reach &&
  Math.hypot(body.x - p.x, body.z - p.z) < PICKUP.reach;

/** Il a la paire, chargée, jusqu'à sa prochaine chute */
export function take(fighter: Fighter, pickup: Pickup): void {
  fighter.weapon = createWeapon(PAIR);
  pickup.wait = PICKUP.back;
}
