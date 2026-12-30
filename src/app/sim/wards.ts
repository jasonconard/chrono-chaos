import { type Leaf, doorAt } from "./doors";
import type { Fighter } from "./fighter";
import { arrivals } from "./horde";
import type { Guard } from "./ways";
import type { World, WorldEvent } from "./world";

export const WARD = {
  /** Le papier brûle en ce temps (s) */
  time: 25,
  /** Ce qu'un joueur en porte (pièces) */
  most: 2,
  /** On ramasse celui qui est par terre d'aussi loin (m) */
  pick: 1.1,
  /** Moins d'un mètre carré coupé du reste : un recoin, pas un abri (cases) */
  nook: 4,
} as const;

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Un cadre de papier contre un mur ; `yaw` : vers où il regarde (0 : z+) */
export interface Mark extends Point {
  readonly yaw: number;
}

/** Un passage qu'un talisman peut fermer : son milieu, au sol, et ses cadres */
export interface WardSpot extends Omit<Leaf, "open"> {
  readonly marks: readonly Mark[];
}

/** `open` : rien n'y est collé. `left` : ce qu'il lui reste à brûler (s) */
export interface Ward extends WardSpot {
  open: boolean;
  left: number;
}

export interface Wards {
  readonly spots: readonly Ward[];
  /** Où l'on en trouve, et le rang de celui qui attend là ; -1 : aucun */
  readonly places: readonly Point[];
  at: number;
  /** Un répit commence : il en faut un nouveau */
  due: boolean;
}

export type WardEvent =
  /** Un talisman attend par terre ; quelqu'un l'a ramassé */
  | { type: "offer"; at: number }
  | { type: "charm"; who: Fighter }
  /** Collé, refusé (ce serait le dernier chemin), ou brûlé */
  | { type: "seal"; by: Fighter; at: number }
  | { type: "refuse"; by: Fighter; at: number }
  | { type: "lapse"; at: number }
  /** Chez un invité : il demande à l'hôte */
  | { type: "beg"; at: number };

type Emit = (event: WorldEvent) => void;

export const createWards = ({
  room: { wards = [], charms = [] },
  rules,
}: Pick<World, "room" | "rules">): Wards | null =>
  rules.mode === "horde" && wards.length > 0
    ? {
        spots: wards.map((spot) => ({ ...spot, open: true, left: 0 })),
        ...{ places: charms, at: -1, due: true },
      }
    : null;

export function resetWards({ wards, fighters }: World): void {
  fighters.forEach((who) => (who.charms = 0));
  wards?.spots.forEach(peel);
  if (wards) {
    Object.assign(wards, { at: -1, due: true });
  }
}

export function peel(ward: Ward): void {
  ward.open = true;
  ward.left = 0;
}

/** Ce que les chemins des yōkai évitent */
export const wardGuards = (wards: Wards | null): Guard[] =>
  (wards?.spots ?? []).map((spot) => {
    const { x, y, z, along, wide, high } = spot;
    const [dx, dz] = along === "x" ? [wide / 2, 0.3] : [0.3, wide / 2];
    return {
      ...{ min: [x - dx, y, z - dz], max: [x + dx, y + high, z + dz] },
      shut: () => !spot.open,
    };
  });

export function stepWards(world: World, dt: number, emit: Emit): void {
  const { wards, mirror, rng, fighters } = world;
  if (!wards) {
    return;
  }
  wards.spots.forEach((ward, at) => {
    ward.left = Math.max(0, ward.left - dt);
    if (!ward.open && ward.left === 0 && !mirror) {
      peel(ward);
      emit({ type: "lapse", at });
    }
  });
  if (mirror) {
    return;
  }
  if (wards.due) {
    wards.due = false;
    if (wards.at < 0 && wards.places.length > 0) {
      wards.at = Math.floor(rng() * wards.places.length);
      emit({ type: "offer", at: wards.at });
    }
  }
  const lying = wards.places[wards.at];
  const who = lying && fighters.find((one) => takes(one, lying));
  if (who) {
    gain(wards, who);
    emit({ type: "charm", who });
  }
}

const takes = (
  { alive, feral, charms, body }: Fighter,
  { x, y, z }: Point,
): boolean =>
  alive &&
  !feral &&
  charms < WARD.most &&
  Math.hypot(body.x - x, body.z - z) < WARD.pick &&
  Math.abs(body.y - y) < 1;

export function gain(wards: Wards, who: Fighter): void {
  wards.at = -1;
  who.charms = Math.min(WARD.most, who.charms + 1);
}

/** L'emplacement libre devant lui, s'il a de quoi le fermer ; -1 sinon */
export const wardAt = (
  { wards }: Pick<World, "wards">,
  { charms, feral, body }: Fighter,
): number => {
  const at = wards && charms > 0 && !feral ? doorAt(wards.spots, body) : -1;
  return wards?.spots[at]?.open ? at : -1;
};

/** Y colle un talisman ; faux si ce serait le dernier chemin. Un invité demande. */
export function stick(
  world: World,
  at: number,
  by: Fighter,
  emit: Emit,
): boolean {
  const ward = world.wards?.spots[at];
  if (!ward?.open || by.charms < 1) {
    return false;
  }
  if (world.mirror) {
    emit({ type: "beg", at });
    return true;
  }
  if (severed(world, ward)) {
    emit({ type: "refuse", by, at });
    return false;
  }
  seal(ward, by);
  emit({ type: "seal", by, at });
  return true;
}

export function seal(ward: Ward, by: Fighter): void {
  by.charms = Math.max(0, by.charms - 1);
  ward.open = false;
  ward.left = WARD.time;
}

/**
 * Ce talisman-là couperait un endroit du reste de la carte. Que quelqu'un y soit ou non :
 * il suffirait d'y entrer ensuite.
 */
function severed(world: World, ward: Ward): boolean {
  const { nav, room } = world;
  const from = arrivals(room).find((gate) => gate.from === 1)?.spots ?? [];
  const lost = () => nav.reached(from);
  const before = lost();
  ward.open = false;
  const after = lost();
  let cut = 0;
  nav.eachCell((cell) => {
    cut += before[cell] && !after[cell] && !nav.warded(cell) ? 1 : 0;
  });
  ward.open = true;
  return cut > WARD.nook;
}
