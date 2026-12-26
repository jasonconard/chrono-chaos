import type { Camp, Fighter } from "./fighter";
import type { Room, Spot } from "./room";
import type { World, WorldEvent } from "./world";

/** Le mode Magot : voler le sac de l'autre camp, et le ramener chez soi */
export const HEIST = {
  /** Pour ramasser un sac, et pour le déposer chez soi (m) */
  reach: 1,
  drop: 1.5,
  tall: 1.8,
  /** L'allure de celui qui le porte */
  burden: 0.9,
  /** Oublié par terre, il rentre tout seul (s) */
  lost: 20,
} as const;

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Le sac d'un camp : chez lui, sur le dos d'un voleur, ou par terre */
export interface Bag {
  readonly camp: Camp;
  readonly home: Place;
  x: number;
  y: number;
  z: number;
  holder: Fighter | null;
  /** Il n'est pas chez lui */
  out: boolean;
  /** Depuis quand il est par terre (s) */
  idle: number;
}

/** `camp` : à qui est le sac, sauf pour `bank`, celui qui marque */
export type HeistEvent =
  | { type: "grab"; who: Fighter; camp: Camp }
  | { type: "spill"; who: Fighter; camp: Camp }
  /** Il est rentré, touché par `who`, ou tout seul */
  | { type: "return"; who: Fighter | null; camp: Camp }
  | { type: "bank"; who: Fighter; camp: Camp };

type Emit = (event: WorldEvent) => void;

const flat = (a: Pick<Place, "x" | "z">, b: Pick<Place, "x" | "z">) =>
  Math.hypot(a.x - b.x, a.z - b.z);

/** Les deux bases ; sans elles, les deux départs les plus éloignés */
export function basesOf({
  bases,
  spawns,
  spawn,
}: Room): readonly [Place, Place] {
  if (bases) {
    return bases;
  }
  const first = spawns[0] ?? spawn;
  const last = spawns.reduce(
    (a, b) => (flat(b, first) > flat(a, first) ? b : a),
    first,
  );
  return [first, last];
}

export const createBags = (mode: string, room: Room): Bag[] =>
  mode === "heist"
    ? basesOf(room).map(({ x, y, z }, i) => ({
        ...{ camp: i === 0 ? 0 : 1, home: { x, y, z }, x, y, z },
        ...{ holder: null, out: false, idle: 0 },
      }))
    : [];

/** Le remet chez lui */
export const tidy = (bag: Bag): Bag =>
  Object.assign(bag, bag.home, { holder: null, out: false, idle: 0 });

/** Il porte le sac de l'autre camp */
export const loaded = ({ bags }: Pick<World, "bags">, who: Fighter): boolean =>
  bags.some(({ holder }) => holder === who);

/** De combien ce départ est plus près de la base de ce camp que de l'autre (m) */
function lead(room: Room, camp: Camp, spot: Spot): number {
  const bases = basesOf(room);
  return flat(spot, bases[camp === 0 ? 1 : 0]) - flat(spot, bases[camp]);
}

/** Les départs d'un camp, du plus proche de sa base au plus loin */
export const homeSpots = (room: Room, camp: Camp): readonly Spot[] =>
  [...room.spawns].sort((a, b) => lead(room, camp, b) - lead(room, camp, a));

/** Où un camp revient : autant de lieux pour l'un que pour l'autre */
export const ownSpots = (room: Room, camp: Camp): readonly Spot[] =>
  homeSpots(room, camp).slice(0, Math.ceil(room.spawns.length / 2));

/** Chez un invité : le sac suit celui qui le porte, là où on le voit */
export function echoHeist({ bags }: World): void {
  for (const bag of bags) {
    if (bag.holder) {
      const { x, y, z } = bag.holder.body;
      Object.assign(bag, { x, y, z });
    }
  }
}

export function stepHeist(world: World, dt: number, emit: Emit): void {
  for (const bag of world.bags) {
    haul(world, bag, dt, emit);
  }
  for (const bag of world.bags) {
    deliver(world, bag, emit);
  }
}

const touches = ({ alive, body }: Fighter, at: Place, reach: number) =>
  alive && flat(body, at) < reach && Math.abs(body.y - at.y) < HEIST.tall;

function haul(world: World, bag: Bag, dt: number, emit: Emit): void {
  const { fighters } = world;
  const { holder, camp } = bag;
  if (holder?.alive) {
    const { x, y, z } = holder.body;
    Object.assign(bag, { x, y, z });
    return;
  }
  if (holder) {
    Object.assign(bag, { holder: null, idle: 0 });
    emit({ type: "spill", who: holder, camp });
    if (!settle(world, bag)) {
      emit({ type: "return", who: null, camp });
      return;
    }
  }
  const near = fighters.filter((f) => touches(f, bag, HEIST.reach));
  // (au même instant, celui qui le défend l'emporte)
  const owner = bag.out && near.find((f) => f.camp === camp);
  if (owner) {
    tidy(bag);
    emit({ type: "return", who: owner, camp });
    return;
  }
  const thief = near.find((f) => f.camp !== camp && !loaded(world, f));
  if (thief) {
    Object.assign(bag, { holder: thief, out: true });
    emit({ type: "grab", who: thief, camp });
    return;
  }
  bag.idle += bag.out ? dt : 0;
  if (bag.idle > HEIST.lost) {
    tidy(bag);
    emit({ type: "return", who: null, camp });
  }
}

/** Là où l'on peut le reprendre ; faux s'il est tombé dans le vide : il rentre */
function settle({ nav, room }: World, bag: Bag): boolean {
  const { x, y, z } = bag;
  const cell = y < (room.abyss ?? -Infinity) ? -1 : nav.near(x, y, z);
  if (cell < 0) {
    tidy(bag);
    return false;
  }
  Object.assign(bag, { x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) });
  return true;
}

/** Le voleur est chez lui, et son propre sac aussi : un point */
function deliver(world: World, bag: Bag, emit: Emit): void {
  const { holder } = bag;
  const own = world.bags.find(({ camp }) => camp !== bag.camp);
  if (holder && own && !own.out && touches(holder, own.home, HEIST.drop)) {
    tidy(bag);
    world.tally[own.camp]++;
    holder.deeds++;
    emit({ type: "bank", who: holder, camp: own.camp });
  }
}
