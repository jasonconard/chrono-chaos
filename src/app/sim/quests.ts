import { GIANT } from "./colossus";
import type { Camp, Fighter } from "./fighter";
import { HEIST, loaded } from "./heist";
import type { Room } from "./room";
import type { GameMode, World, WorldEvent } from "./world";

/** Les modes où l'on ne gagne pas en comptant ses victimes */
export const QUEST = {
  /** Le sablier : à quelle distance on le prend (m) ; sa charge ralentit */
  reach: 1,
  burden: 0.85,
  /** Oublié par terre, il rentre à sa place (s) */
  lost: 12,
  /** Une zone : son rayon et sa hauteur (m), le temps pour la prendre seul (s) */
  radius: 3,
  tall: 1.8,
  capture: 3,
  /** Le virus : la distance d'un toucher (m), l'élan du contaminé, l'avance (s) */
  touch: 1.15,
  haste: 1.15,
  grace: 8,
  /** À peine contaminé, il ne craint rien et ne transmet rien (s) */
  brood: 4,
  /** Ce que les coups lui font en plus */
  frail: 2,
} as const;

/** Le nom des zones, dans l'ordre de `Room.areas` */
export const LETTERS = ["A", "B", "C"] as const;

/** Le sablier : à terre, ou sur le dos de quelqu'un */
export interface Sand {
  x: number;
  y: number;
  z: number;
  holder: Fighter | null;
  /** Depuis quand personne ne le porte (s) */
  idle: number;
}

/** Un lieu à tenir */
export interface Area {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  owner: Camp | null;
  /** Le camp en train de la prendre, et où il en est (0 à 1) */
  taker: Camp | null;
  taken: number;
}

export type QuestEvent =
  /** Le sablier est pris, tombe, ou rentre à sa place */
  | { type: "take"; who: Fighter }
  | { type: "lose"; who: Fighter }
  | { type: "home" }
  /** Une zone change de camp : `at`, laquelle */
  | { type: "claim"; at: number; camp: Camp }
  | { type: "infect"; who: Fighter; by: Fighter };

type Emit = (event: WorldEvent) => void;

/** Deux camps, un score commun */
export const sided = (mode: GameMode): boolean =>
  mode === "teams" || mode === "zones" || mode === "heist" || mode === "escort";

/** On ne gagne pas au nombre de victimes : au temps passé, ou aux sacs */
export const timely = (mode: GameMode): boolean =>
  mode === "hourglass" ||
  mode === "zones" ||
  mode === "virus" ||
  mode === "heist" ||
  mode === "colossus" ||
  mode === "escort";

export const isSick = ({ sick }: Pick<Fighter, "sick">): boolean => sick;

/** Sains d'un côté, contaminés de l'autre : on ne se blesse pas entre soi */
export function mark(who: Fighter, sick: boolean): void {
  who.sick = sick;
  who.camp = sick ? 1 : 0;
}

export const createSand = ({ mode }: { mode: GameMode }, room: Room) =>
  mode === "hourglass" ? { ...homeOf(room), holder: null, idle: 0 } : null;

export const createAreas = (
  { mode }: { mode: GameMode },
  room: Room,
): Area[] =>
  mode === "zones"
    ? (room.areas ?? []).map(({ x, y, z }) => ({
        ...{ x, y, z, owner: null, taker: null, taken: 0 },
      }))
    : [];

function homeOf({ areas, spawn }: Room) {
  const { x, y, z } = areas?.[0] ?? spawn;
  return { x, y, z };
}

/** Remet tout à zéro, et tire au sort le premier contaminé */
export function resetQuests(world: World): void {
  const { sand, areas, tally, fighters, rules, room, rng, twists } = world;
  if (sand) {
    Object.assign(sand, { ...homeOf(room), holder: null, idle: 0 });
  }
  areas.forEach((area) =>
    Object.assign(area, { owner: null, taker: null, taken: 0 }),
  );
  tally[0] = tally[1] = 0;
  const virus = rules.mode === "virus";
  const spared = twists?.healthy ? 1 : 0;
  const first = virus
    ? spared + Math.floor(rng() * (fighters.length - spared))
    : -1;
  fighters.forEach((fighter, i) => {
    fighter.points = fighter.deeds = 0;
    if (virus) {
      mark(fighter, i === first);
    }
  });
}

/** À quelle vitesse il va, par rapport aux autres */
export const paceOf = (
  world: Pick<World, "sand" | "bags">,
  who: Fighter,
): number =>
  world.sand?.holder === who
    ? QUEST.burden
    : loaded(world, who)
      ? HEIST.burden
      : isSick(who)
        ? QUEST.haste
        : who.giant
          ? GIANT.pace
          : 1;

export function stepQuests(world: World, dt: number, emit: Emit): void {
  if (world.sand) {
    carry(world, world.sand, dt, emit);
  }
  world.areas.forEach((_, at) => hold(world, at, dt, emit));
  if (world.rules.mode === "virus") {
    spread(world, dt, emit);
  }
}

const gapTo = (
  { body }: Fighter,
  { x, z }: { readonly x: number; readonly z: number },
) => Math.hypot(body.x - x, body.z - z);

function carry(world: World, sand: Sand, dt: number, emit: Emit): void {
  const { fighters, room } = world;
  const { holder } = sand;
  if (holder?.alive) {
    const { x, y, z } = holder.body;
    Object.assign(sand, { x, y, z });
    holder.points += dt;
    return;
  }
  if (holder) {
    sand.holder = null;
    sand.idle = 0;
    emit({ type: "lose", who: holder });
    rest(world, sand, emit);
  }
  const next = fighters.find(
    (f) =>
      f.alive &&
      gapTo(f, sand) < QUEST.reach &&
      Math.abs(f.body.y - sand.y) < QUEST.tall,
  );
  if (next) {
    sand.holder = next;
    emit({ type: "take", who: next });
    return;
  }
  const home = homeOf(room);
  sand.idle += dt;
  if (
    sand.idle > QUEST.lost &&
    Math.hypot(sand.x - home.x, sand.z - home.z) > 0.1
  ) {
    Object.assign(sand, { ...home, idle: 0 });
    emit({ type: "home" });
  }
}

/** Là où n'importe qui peut le reprendre ; tombé dans le vide, il rentre */
function rest({ nav, room }: World, sand: Sand, emit: Emit): void {
  const { x, y, z } = sand;
  const cell = y < (room.abyss ?? -Infinity) ? -1 : nav.near(x, y, z);
  if (cell < 0) {
    Object.assign(sand, homeOf(room));
    emit({ type: "home" });
  } else {
    Object.assign(sand, {
      ...{ x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) },
    });
  }
}

export const inside = (who: Fighter, area: Area): boolean =>
  who.alive &&
  gapTo(who, area) < QUEST.radius &&
  Math.abs(who.body.y - area.y) < QUEST.tall;

function hold(world: World, at: number, dt: number, emit: Emit): void {
  const { fighters, tally } = world;
  const area = world.areas[at]!;
  if (area.owner !== null) {
    tally[area.owner] += dt;
  }
  const crowd: [number, number] = [0, 0];
  for (const who of fighters) {
    if (who.camp !== null && inside(who, area)) {
      crowd[who.camp]++;
    }
  }
  if (crowd[0] > 0 && crowd[1] > 0) {
    return;
  }
  const camp = crowd[0] > 0 ? 0 : crowd[1] > 0 ? 1 : null;
  if (camp === null || camp === area.owner) {
    area.taken = Math.max(0, area.taken - dt / QUEST.capture);
    return;
  }
  if (camp !== area.taker) {
    area.taker = camp;
    area.taken = 0;
  }
  // (à deux, une fois et demie plus vite ; ensuite, la foule n'aide plus)
  area.taken += (dt / QUEST.capture) * (crowd[camp] > 1 ? 1.5 : 1);
  if (area.taken >= 1) {
    Object.assign(area, { owner: camp, taker: null, taken: 0 });
    for (const who of fighters) {
      who.deeds += who.camp === camp && inside(who, area) ? 1 : 0;
    }
    emit({ type: "claim", at, camp });
  }
}

function spread(world: World, dt: number, emit: Emit): void {
  const { fighters } = world;
  for (const who of fighters) {
    who.points += isSick(who) ? 0 : dt;
  }
  if (!spreads(world)) {
    return;
  }
  for (const by of fighters) {
    for (const who of fighters) {
      if (catches(by, who)) {
        infect(who, by, emit);
      }
    }
  }
}

/** Assez près pour lui passer le virus ; `far` : ce qu'on accorde en plus (m) */
const catches = (by: Fighter, who: Fighter, far = 0): boolean =>
  isSick(by) &&
  !isSick(who) &&
  [by, who].every(({ alive, safe }) => alive && safe <= 0) &&
  gapTo(who, by.body) < QUEST.touch + far &&
  Math.abs(who.body.y - by.body.y) < QUEST.tall + far;

function infect(who: Fighter, by: Fighter, emit: Emit): void {
  mark(who, true);
  who.safe = QUEST.brood;
  by.deeds++;
  emit({ type: "infect", who, by });
}

const spreads = ({ rules, match }: World): boolean =>
  rules.mode === "virus" && !!match && match.played >= QUEST.grace;

/** Chez un invité contaminé : qui il touche, à annoncer à l'hôte */
export const touched = (world: World): Fighter | undefined =>
  spreads(world)
    ? world.fighters.find((who) => catches(world.me, who))
    : undefined;

/** Un invité annonce ce qu'il a touché chez lui ; l'hôte a vu bouger tout le monde depuis */
export function claimTouch(
  world: World,
  by: Fighter,
  at: unknown,
  emit: Emit,
): void {
  const who = typeof at === "number" ? world.fighters[at] : undefined;
  if (who && !world.match?.over && spreads(world) && catches(by, who, SLACK)) {
    infect(who, by, emit);
  }
}

/** Le retard d'une bonne liaison, à la course (m) */
const SLACK = 2;
