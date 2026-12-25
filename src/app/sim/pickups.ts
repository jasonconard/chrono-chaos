import { LAST, loot, supply, wants } from "./arsenal";
import type { Fighter } from "./fighter";
import { castRay } from "./ray";
import type { Room } from "./room";
import { afloat } from "./water";
import { REVOLVER, WeaponDef } from "./weapon";

export const PICKUP = {
  /** Distance pour ramasser, au sol et en hauteur (m) */
  reach: 0.9,
  /** Temps avant qu'il revienne (s) */
  back: 20,
} as const;

/** L'arme d'un vaincu, tombée à côté de lui */
export const LOOT = {
  reach: 1.4,
  /** Temps avant de disparaître (s) */
  stay: 12,
  /** Au sol à la fois : au-delà, la plus ancienne disparaît */
  most: 5,
  /** Part d'une réserve pleine */
  share: 0.5,
} as const;

/** Une arme posée dans la salle, ou tombée. Un revolver de plus : on a la paire. */
export interface Pickup {
  x: number;
  y: number;
  z: number;
  gives: WeaponDef;
  /** Temps avant son retour (s) ; 0 : il est là, l'infini : pas de retour */
  wait: number;
  /** Une place pour le butin, réutilisée */
  readonly loot: boolean;
  /** Butin : temps avant de disparaître (s) */
  left: number;
}

export const createLoot = (): Pickup[] =>
  Array.from({ length: LOOT.most }, () => ({
    ...{ x: 0, y: 0, z: 0, gives: REVOLVER, wait: Infinity },
    ...{ loot: true, left: 0 },
  }));

/** Ce combattant le ramasse-t-il ? Pas s'il en porte déjà une, réserve pleine. */
export function reaches(fighter: Fighter, p: Pickup): boolean {
  const { x, y, z } = fighter.body;
  const reach = p.loot ? LOOT.reach : PICKUP.reach;
  return (
    fighter.alive &&
    p.wait === 0 &&
    Math.abs(y - p.y) < PICKUP.reach &&
    Math.hypot(x - p.x, z - p.z) < reach &&
    wants(fighter, p.gives)
  );
}

/** Il porte cette arme jusqu'à sa prochaine chute. Vrai si elle passe dans sa main. */
export function take(fighter: Fighter, pickup: Pickup): boolean {
  const { def } = fighter.weapon;
  if (pickup.loot) {
    loot(fighter, pickup.gives, lootOf(pickup.gives));
    pickup.wait = Infinity;
  } else {
    supply(fighter, pickup.gives);
    pickup.wait = pickup.gives.back ?? PICKUP.back;
  }
  return fighter.weapon.def !== def;
}

/** Balles trouvées sur un vaincu */
export const lootOf = ({ spare }: WeaponDef): number =>
  Math.floor(spare * LOOT.share);

export function stepPickup(p: Pickup, dt: number): void {
  p.wait = Math.max(0, p.wait - dt);
  if (p.loot && p.wait === 0 && (p.left -= dt) <= 0) {
    p.wait = Infinity;
  }
}

/** Une place pour l'arme de `who` : libre, sinon la plus ancienne ; -1 s'il n'a rien */
export function drop(
  who: Fighter,
  pickups: readonly Pickup[],
  room: Pick<Room, "blocks" | "waters">,
): number {
  const { def } = who.weapon;
  if (def === LAST && who.start !== LAST) {
    return -1;
  }
  const age = (p: Pickup) => (p.wait > 0 ? -1 : p.left);
  let best = -1;
  pickups.forEach((p, i) => {
    if (p.loot && (best < 0 || age(p) < age(pickups[best]!))) {
      best = i;
    }
  });
  const slot = pickups[best];
  if (slot) {
    const { x, y, z } = who.body;
    const down = { x, y: y + 0.5, z, dx: 0, dy: -1, dz: 0 };
    const floor = castRay(down, room.blocks, [], 30);
    lay(slot, def, x, afloat(room, x, floor ? y + 0.5 - floor.t : y, z), z);
  }
  return best;
}

export function lay(
  slot: Pickup,
  gives: WeaponDef,
  x: number,
  y: number,
  z: number,
): void {
  Object.assign(slot, { gives, x, y, z, wait: 0, left: LOOT.stay });
}
