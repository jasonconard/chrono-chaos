import type { Fighter } from "./fighter";
import type { World, WorldEvent } from "./world";

/** Une porte à un battant : le milieu du passage, au sol (m) */
export interface DoorSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** L'axe du mur */
  readonly along: "x" | "z";
  readonly wide: number;
  readonly high: number;
  /** Le côté des gonds, le long du mur ; et vers où elle s'ouvre, en travers */
  readonly hinge: -1 | 1;
  readonly into: -1 | 1;
  /**
   * Un passage secret : une bibliothèque ou une cheminée. Fermé au départ, il se referme
   * tout seul.
   */
  readonly secret?: "shelf" | "hearth";
}

/**
 * Fermée, elle arrête les corps et les regards ; les balles, les flèches et les
 * explosions la traversent. Chacun ferme et ouvre chez lui, l'hôte tranche.
 */
export interface Door extends DoorSpot {
  open: boolean;
  /** Pour l'image : 0 fermée, 1 ouverte */
  turn: number;
  /** Depuis quand elle est ouverte (s), et par qui */
  since: number;
  by: Fighter | null;
}

/** Ce qui ferme un passage : une porte, ou un talisman (wards.ts) */
export interface Leaf extends Pick<
  DoorSpot,
  "x" | "y" | "z" | "along" | "wide" | "high"
> {
  open: boolean;
}

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

type Emit = (event: WorldEvent) => void;

export const DOOR = {
  /** Durée d'un battement (s) */
  time: 0.28,
  /** D'où on l'atteint : en face, puis sans la regarder (m) */
  reach: 1.3,
  close: 0.7,
  /** Un passage secret reste ouvert (s) */
  linger: 5,
} as const;

/** On s'arrête avant le battant, et on ne le ferme pas sur quelqu'un (m) */
const GAP = 0.4;
const TALL = 1.7;
/** Marge le long du mur (m) */
const ASIDE = 0.35;

export const createDoors = (spots: readonly DoorSpot[] = []): Door[] =>
  spots.map((spot) => ({
    ...{ ...spot, open: !spot.secret, turn: spot.secret ? 0 : 1 },
    ...{ since: 0, by: null },
  }));

/** Comme au départ : ouvertes, sauf les passages secrets */
export const resetDoors = (doors: readonly Door[]): void =>
  doors.forEach((door) => {
    door.open = !door.secret;
    door.turn = door.open ? 1 : 0;
  });

export function stepDoors(doors: readonly Door[], dt: number): void {
  for (const door of doors) {
    const way = door.open ? 1 : -1;
    door.turn = Math.min(1, Math.max(0, door.turn + (way * dt) / DOOR.time));
  }
}

/** Les passages secrets se referment, une fois libres. L'hôte seul en décide. */
export function hideSecrets(world: World, dt: number, emit: Emit): void {
  world.doors.forEach((door, at) => {
    if (!door.secret || !door.open || world.mirror) {
      return;
    }
    door.since += dt;
    if (door.since > DOOR.linger) {
      setDoor(world, at, false, door.by ?? world.me, emit);
    }
  });
}

/** En travers de la porte, puis le long du mur, depuis son milieu */
const outOf = (door: Leaf, { x, z }: { x: number; z: number }): number =>
  door.along === "x" ? z - door.z : x - door.x;
const sideOf = (door: Leaf, { x, z }: { x: number; z: number }): number =>
  door.along === "x" ? x - door.x : z - door.z;

const level = ({ y, high }: Leaf, at: Point): boolean =>
  at.y < y + high && at.y + TALL > y;

/** Quelqu'un est dans le passage */
const within = (door: Leaf, at: Point): boolean =>
  level(door, at) &&
  Math.abs(outOf(door, at)) < GAP &&
  Math.abs(sideOf(door, at)) < door.wide / 2 + ASIDE;

/** La porte qu'on peut manœuvrer d'ici ; -1 sinon */
export function doorAt(
  doors: readonly Leaf[],
  body: Point & { readonly yaw: number },
): number {
  return doors.findIndex((door) => {
    const out = outOf(door, body);
    const far = Math.abs(out);
    const beside = Math.abs(sideOf(door, body)) < door.wide / 2 + 0.2;
    if (!level(door, body) || !beside || far > DOOR.reach) {
      return false;
    }
    if (door.open && within(door, body)) {
      return false;
    }
    const ahead =
      door.along === "x" ? -Math.cos(body.yaw) : -Math.sin(body.yaw);
    return far < DOOR.close || -ahead * Math.sign(out) > 0.4;
  });
}

/** L'ouvre ou la ferme ; faux si elle l'est déjà, ou si quelqu'un gêne */
export function setDoor(
  { doors, fighters }: World,
  at: number,
  open: boolean,
  by: Fighter,
  emit: Emit,
  /** L'hôte l'a dit : on ne discute pas */
  sure = false,
): boolean {
  const door = doors[at];
  const held =
    !sure &&
    !open &&
    door !== undefined &&
    fighters.some(({ alive, body }) => alive && within(door, body));
  if (!door || door.open === open || held) {
    return false;
  }
  door.open = open;
  door.since = 0;
  door.by = by;
  emit({ type: "door", by, at, open });
  return true;
}

/** Une porte fermée retient celui qui s'y appuie */
export function block(
  doors: readonly Leaf[],
  body: Point & { x: number; z: number; vx: number; vz: number },
): void {
  for (const door of doors) {
    const out = outOf(door, body);
    const beside = Math.abs(sideOf(door, body)) < door.wide / 2 + 0.1;
    if (door.open || Math.abs(out) >= GAP || !beside || !level(door, body)) {
      continue;
    }
    const way = out < 0 ? -1 : 1;
    const [at, speed] =
      door.along === "x" ? (["z", "vz"] as const) : (["x", "vx"] as const);
    body[at] = door[at] + way * GAP;
    body[speed] = way * Math.max(0, way * body[speed]);
  }
}

/** Une porte fermée est entre ces deux points */
export const conceals = (
  doors: readonly Leaf[],
  from: Point,
  to: Point,
): boolean =>
  doors.some((door) => {
    const [a, b] = [outOf(door, from), outOf(door, to)];
    if (door.open || a * b >= 0) {
      return false;
    }
    const k = a / (a - b);
    const side = sideOf(door, from) * (1 - k) + sideOf(door, to) * k;
    const up = from.y + (to.y - from.y) * k - door.y;
    return Math.abs(side) <= door.wide / 2 && up >= 0 && up <= door.high;
  });

/** Il avance vers une porte fermée, tout près */
export const facesDoor = (
  doors: readonly Door[],
  body: Point,
  { x, z }: { x: number; z: number },
): boolean =>
  doors.some((door) => {
    const out = outOf(door, body);
    const pace = door.along === "x" ? z : x;
    return (
      !door.open &&
      level(door, body) &&
      Math.abs(out) < 0.7 &&
      Math.abs(sideOf(door, body)) < door.wide / 2 &&
      pace * Math.sign(out) < -0.1
    );
  });
