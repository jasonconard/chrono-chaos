import { conceals } from "./doors";
import {
  BREEDS,
  type Breed,
  CAST,
  CASTS,
  type CastId,
  UNDEAD,
  type Undead,
  breedOf,
  yokaiOf,
} from "./cast";
import { Fighter, revive } from "./fighter";
import type { Level } from "./level";
import { undeadOf } from "./look";
import {
  type Perk,
  type PerkEvent,
  type Spit,
  bareOf,
  buffet,
  busy,
  createSpits,
  debutsAt,
  echoStunt,
  spur,
  stepSpits,
  stepStunt,
  stuntOf,
  trip,
} from "./perks";
import type { Room } from "./room";
import { isOut } from "./score";
import { lean } from "./widow";
import { Cause, Persona, World, WorldEvent, hurt } from "./world";
import type { Zone } from "./zones";

/** Le mode Horde : des morts-vivants par vagues, jusqu'à ce que le joueur cède */
export const HORDE = {
  /** Avant la première vague, puis entre deux (s) */
  first: 6,
  rest: 15,
  /** La taille de la première vague, ce que chacune ajoute, et la plus grosse */
  size: 6,
  more: 2,
  most: 40,
  /** Entre deux arrivées (s) */
  every: 0.9,
  /** Par joueur en plus : autant de monde en plus, et autant de hâte */
  each: 0.5,
  /** Le premier mutant : à cette vague */
  mutants: 3,
  /** Les parapluies : dès cette vague, un groupe de plus toutes les deux, coup sur coup (s) */
  trios: { from: 2, size: 3, most: 4, every: 0.3 },
  /** Le kappa et la femme au long cou : un de plus toutes les `each` vagues */
  kappas: { from: 3, each: 2, most: 4 },
  necks: { from: 5, each: 3, most: 3 },
  /** Dame Rancune : une à la fois, deux dès la vague 12, même à plusieurs joueurs */
  grudges: { from: 8, each: 4, most: 2 },
  /** Veuve Filandre : seule, une vague sur deux ; toujours, dès `both` */
  widows: { from: 9, both: 12 },
  health: {
    ...{ zombie: 100, mutant: 320, personne: 90, pepin: 45 },
    ...{ glouglou: 420, etirette: 170, rancune: 480, filandre: 520 },
  },
  /** En part de l'allure d'un contaminé ; un peu plus à chaque vague, jusqu'à `rush` */
  pace: {
    ...{ zombie: 0.5, mutant: 0.8, personne: 0.4, pepin: 0.5 },
    ...{ glouglou: 0.38, etirette: 0.46, rancune: 0.66, filandre: 0.7 },
  },
  /** Sans visage, il accourt */
  bare: 0.8,
  hurry: 0.02,
  rush: 1.2,
  /** Les griffes : leur portée (m), l'attente entre deux coups (s) */
  reach: 1.3,
  claw: 1.1,
  damage: {
    ...{ zombie: 12, mutant: 24, personne: 12, pepin: 8 },
    ...{ glouglou: 18, etirette: 10, rancune: 18, filandre: 16 },
  },
  points: {
    ...{ zombie: 10, mutant: 50, personne: 10, pepin: 15 },
    ...{ glouglou: 50, etirette: 40, rancune: 90, filandre: 100 },
    ...{ head: 5, wave: 25 },
  },
  /** Personne ne sort de terre aussi près du joueur (m) */
  shy: 7,
  /** Il sort de terre : autant de temps sans bouger (s) */
  rise: 1.2,
  /** Perdu loin du joueur depuis ce temps, il revient par ailleurs (s, m) */
  lost: 45,
  far: 14,
  /** Sans tête, le corps marche encore (s), à cette part de l'allure du joueur */
  grope: 1.3,
  stagger: 0.16,
} as const;

const FORCE: Readonly<Record<Level, number>> = {
  ...{ easy: 0.7, normal: 1, hard: 1.4 },
};

/** Par où la horde arrive, à partir de quelle vague, et ce qui l'annonce */
export interface HordeGate {
  readonly from: number;
  readonly line: string;
  readonly spots: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
  }[];
}

export type Due = Record<Breed, number>;

export const noOne = (): Due => ({
  ...{ zombie: 0, mutant: 0, personne: 0, pepin: 0 },
  ...{ glouglou: 0, etirette: 0, rancune: 0, filandre: 0 },
});

export interface Siege {
  /** La vague en cours, ou la dernière finie ; 0 avant la première */
  wave: number;
  resting: boolean;
  /** Avant la prochaine vague, ou la prochaine arrivée (s) */
  wait: number;
  /** Ceux qui ne sont pas encore arrivés, par espèce */
  due: Due;
  /** Par où arrive le groupe de parapluies en cours (chez l'hôte) */
  gate: HordeGate | null;
  /** L'acide en vol */
  readonly spits: readonly Spit[];
}

export type HordeEvent =
  | PerkEvent
  /** Une vague commence, ou vient de finir ; `perks` : les atouts qui s'y ajoutent */
  | { type: "wave"; wave: number; line: string; perks: readonly Perk[] }
  | { type: "calm"; wave: number }
  /** Un coup de griffes porté, avant sa blessure */
  | { type: "claw"; by: Fighter; who: Fighter }
  /** La tête d'un mort-vivant saute */
  | { type: "behead"; who: Fighter; by: Fighter };

type Emit = (event: WorldEvent) => void;

/** Les corps de la horde, par espèce */
const bodiesOf = (kind: Undead): readonly CastId[] =>
  CASTS.filter((id) => UNDEAD[id] === kind);

/** Sur `count` corps à l'écran, combien sont des mutants */
export const mutantsIn = (count: number): number => Math.floor(count / 4);

/** Les cartes où la horde est faite de yōkai */
const HAUNTED = new Set<unknown>(["karaoke"]);

/** Les rares : un corps de plus chacun, sans plus de monde debout à la fois (`full`) */
const RARE = [
  ...(["glouglou", "etirette", "rancune", "rancune", "filandre"] as const),
] as const;
/** Tous les corps de la troupe la plus nombreuse */
export const TROOP = 12;

/** Un tiers de parapluies, un trio au moins si la place le permet ; la foule fait le reste */
function yokaiTroop(count: number): readonly Persona[] {
  const wide = count >= 6;
  const rare: readonly CastId[] = wide ? RARE : [];
  const total = wide ? Math.min(TROOP, count + rare.length) : count;
  const third = Math.floor(count / 3);
  const small = wide ? Math.max(HORDE.trios.size, third) : third;
  const crowd = total - small - rare.length;
  return Array.from({ length: total }, (_, i) => {
    const cast =
      i < crowd
        ? "personne"
        : i < crowd + small
          ? "pepin"
          : rare.at(i - total)!;
    return { name: CAST[cast].name, cast };
  });
}

/** Autant de monde debout que la carte en supporte, quels que soient les corps prêts */
function full({ fighters }: World): boolean {
  let [standing, bodies] = [0, 0];
  for (const who of fighters) {
    const rare = RARE.some((one) => one === who.cast);
    standing += who.feral && who.alive ? 1 : 0;
    bodies += who.feral && !rare ? 1 : 0;
  }
  return standing >= bodies;
}

/**
 * Les corps de la horde ; les mutants à la fin. Les morts-vivants parmi `own`, des
 * personnages créés, passent d'abord : une seule fois, sur la moitié des places au plus
 */
export function troopsOf(
  count: number,
  own: readonly Persona[] = [],
  /** La carte : chacune a sa horde */
  where: unknown = null,
): readonly Persona[] {
  if (HAUNTED.has(where)) {
    return yokaiTroop(count);
  }
  const troop = (undead: Undead, places: number): Persona[] => {
    const guests = own
      .filter(({ made }) => made && undeadOf(made.look) === undead)
      .slice(0, Math.floor(places / 2));
    const bodies = bodiesOf(undead);
    return Array.from({ length: places }, (_, i) => {
      const cast = bodies[(i - guests.length) % bodies.length]!;
      return { ...(guests[i] ?? { name: CAST[cast].name, cast }), undead };
    });
  };
  const mutants = mutantsIn(count);
  return [...troop("zombie", count - mutants), ...troop("mutant", mutants)];
}

/** Combien une vague en compte */
const sizeOf = (wave: number): number =>
  Math.min(HORDE.most, HORDE.size + HORDE.more * (wave - 1));

const mutantsOf = (wave: number): number =>
  wave < HORDE.mutants ? 0 : Math.floor((wave - 1) / 2);

/** Une carte sans arrivées à elle : ses départs en tiennent lieu */
export const arrivals = ({ hordes, spawns }: Room): readonly HordeGate[] =>
  hordes ?? [{ from: 1, line: "Ils arrivent", spots: spawns }];

export const createSiege = (mode: string): Siege | null =>
  mode === "horde"
    ? {
        ...{ wave: 0, resting: true, wait: HORDE.first },
        ...{ due: noOne(), gate: null, spits: createSpits() },
      }
    : null;

/** La horde attend sous terre, le joueur repart de zéro */
export function resetSiege(world: World): void {
  const { siege, fighters } = world;
  if (!siege) {
    return;
  }
  Object.assign(siege, createSiege("horde"));
  for (const who of fighters) {
    who.points = who.extra = 0;
    who.camp = who.feral ? 1 : 0;
    if (who.feral) {
      who.undead ??= yokaiOf(who) ? null : "zombie";
      who.stunt = stuntOf(who);
      who.alive = false;
      who.since = Infinity;
    }
  }
}

const awaited = ({ due }: Siege): number =>
  BREEDS.reduce((sum, breed) => sum + due[breed], 0);

/** Ceux de la vague encore debout, ou à venir */
export function remaining({
  siege,
  fighters,
}: Pick<World, "siege" | "fighters">): number {
  let count = siege ? awaited(siege) : 0;
  for (const who of fighters) {
    count += who.feral && who.alive ? 1 : 0;
  }
  return count;
}

/** Leur allure : chacun la sienne, et la horde se presse de vague en vague */
export function strideOf({ siege }: Pick<World, "siege">, who: Fighter) {
  if (who.since < HORDE.rise) {
    return 0;
  }
  const hurry = 1 + HORDE.hurry * ((siege?.wave ?? 1) - 1);
  const own = 0.92 + (who.id % 5) * 0.04;
  const usual = bareOf(who) ? HORDE.bare : HORDE.pace[breedOf(who)];
  const pace = usual * own;
  return spur(who, pace * Math.min(HORDE.rush, hurry));
}

/** Combien se défendent, tombés compris */
const crowd = ({ fighters }: Pick<World, "fighters">): number =>
  fighters.filter((f) => !f.feral).length;

/** Chez un invité : seulement ce qui se voit ; l'hôte raconte le reste */
export function echoSiege(world: World, dt: number, emit: Emit): void {
  const { siege, fighters } = world;
  if (!siege) {
    return;
  }
  siege.wait = Math.max(0, siege.wait - dt);
  stepSpits(world, dt, emit);
  for (const who of fighters) {
    echoStunt(who, dt);
    if (who.stunt?.perk === "web" && who.alive) {
      lean(world, who);
    }
  }
}

export function stepSiege(world: World, dt: number, emit: Emit): void {
  const { siege, fighters } = world;
  if (!siege) {
    return;
  }
  stepSpits(world, dt, emit);
  siege.wait -= dt;
  if (siege.resting) {
    if (siege.wait <= 0) {
      open(world, siege, emit);
    }
    return;
  }
  if (siege.wait <= 0) {
    arrive(world, siege, emit);
  }
  for (const who of fighters) {
    if (who.feral && who.alive) {
      stray(world, who);
      claw(world, who, dt, emit);
      const prey = who.since < HORDE.rise ? null : hunted(world, who.body);
      stepStunt(world, who, prey, dt, emit);
      if (prey) {
        const { x, z } = prey.body;
        const gap = Math.hypot(x - who.body.x, z - who.body.z);
        trip(world, who, gap, dt, emit);
      }
    }
  }
  if (remaining(world) === 0) {
    close(world, siege, emit);
  }
}

/** Par où vient cette vague */
export const lineOf = (room: Room, wave: number): string =>
  arrivals(room).find(({ from }) => from === wave)?.line ?? "Ils reviennent";

function open(world: World, siege: Siege, emit: Emit): void {
  const wave = ++siege.wave;
  siege.resting = false;
  siege.wait = 0;
  siege.gate = null;
  const more = 1 + HORDE.each * (crowd(world) - 1);
  const total = Math.round(sizeOf(wave) * more);
  siege.due = waveOf(world, wave, total, more);
  const perks = debutsAt(world, wave);
  emit({ type: "wave", wave, line: lineOf(world.room, wave), perks });
}

/** De quoi une vague est faite, selon les corps qu'il y a */
function waveOf(
  { fighters }: World,
  wave: number,
  total: number,
  more: number,
): Due {
  const has = (breed: Breed) =>
    fighters.some((f) => f.feral && breedOf(f) === breed);
  const due = noOne();
  if (has("personne")) {
    due.pepin = has("pepin") ? Math.round(triosOf(wave) * more) * 3 : 0;
    const { kappas, necks, grudges } = HORDE;
    due.glouglou = has("glouglou") ? Math.round(some(kappas, wave) * more) : 0;
    due.etirette = has("etirette") ? Math.round(some(necks, wave) * more) : 0;
    const { widows } = HORDE;
    const both = wave >= widows.both || !has("filandre");
    const hers = (wave - grudges.from) % 2 === 0;
    due.rancune = has("rancune") && (both || hers) ? some(grudges, wave) : 0;
    const hangs = wave >= widows.both || (wave >= widows.from && !hers);
    due.filandre = has("filandre") && hangs ? 1 : 0;
    const rare = due.glouglou + due.etirette + due.rancune + due.filandre;
    due.pepin = Math.min(due.pepin, Math.max(0, total - rare));
    due.personne = Math.max(0, total - due.pepin - rare);
  } else {
    due.mutant = has("mutant") ? Math.round(mutantsOf(wave) * more) : 0;
    due.zombie = total - due.mutant;
  }
  return due;
}

const some = (
  { from, each, most }: { from: number; each: number; most: number },
  wave: number,
): number =>
  wave < from ? 0 : Math.min(most, 1 + Math.floor((wave - from) / each));

const triosOf = (wave: number): number => {
  const { from, most } = HORDE.trios;
  return wave < from ? 0 : Math.min(most, 1 + Math.floor((wave - from) / 2));
};

/** La vague est finie : soins et armes reviennent, on souffle */
function close(world: World, siege: Siege, emit: Emit): void {
  siege.resting = true;
  siege.wait = HORDE.rest;
  for (const who of world.fighters) {
    who.points += who.feral ? 0 : HORDE.points.wave * siege.wave;
    if (!who.feral && isOut(world, who)) {
      // (ses amis ont tenu : une vie, et il revient)
      who.extra = who.deaths + 1 - world.rules.lives;
    }
  }
  restock(world);
  if (world.wards) {
    world.wards.due = true;
  }
  emit({ type: "calm", wave: siege.wave });
}

/** Soins et armes de nouveau à leur place */
export function restock({ kits, pickups }: World): void {
  kits.forEach((kit) => (kit.wait = 0));
  pickups.forEach((p) => (p.wait = p.loot ? p.wait : 0));
}

/** Le suivant sort, s'il reste un corps libre */
function arrive(world: World, siege: Siege, emit: Emit): void {
  const { fighters } = world;
  const { due } = siege;
  const { size, every } = HORDE.trios;
  if (full(world)) {
    return;
  }
  const free = (breed: Breed) =>
    fighters.find(
      (f) => f.feral && !f.alive && done(f) && breedOf(f) === breed,
    );
  const kind = order(world, siege).find((one) => due[one] > 0 && free(one));
  const who = kind && free(kind);
  if (!who) {
    return;
  }
  due[kind]--;
  const small = kind === "pepin";
  const gate = rise(world, who, small ? siege.gate : null);
  // (le reste du groupe suit, au même endroit)
  const more = small && due.pepin % size !== 0;
  siege.gate = more ? gate : small ? null : siege.gate;
  const usual = HORDE.every / (1 + HORDE.each * (crowd(world) - 1));
  siege.wait = more ? every : usual;
  emit({ type: "respawn", who });
}

/** Qui passe d'abord : un groupe commencé se finit, sinon c'est au hasard */
function order({ rng }: World, siege: Siege): readonly Breed[] {
  const { due, gate } = siege;
  if (gate) {
    return ["pepin", "personne"];
  }
  let left = rng() * awaited(siege);
  const first = BREEDS.find((breed) => (left -= due[breed]) < 0) ?? "zombie";
  return [first, ...BREEDS.filter((breed) => breed !== first)];
}

/** Son corps a disparu : il peut resservir */
const done = ({ since }: Fighter): boolean => since > 3.2;

/** Tout juste sorti de terre : sa santé, et son atout */
export function rouse(who: Fighter): void {
  who.safe = 0;
  who.health = HORDE.health[breedOf(who)];
  who.stunt = stuntOf(who);
}

/** `by` : l'endroit imposé, pour que les parapluies restent groupés */
function rise(
  world: World,
  who: Fighter,
  by: HordeGate | null = null,
): HordeGate {
  const { room, rng } = world;
  const wave = world.siege?.wave ?? 1;
  const known = arrivals(room).filter(({ from }) => from <= wave);
  const close = nearby(world, known);
  const gates = close.length ? close : known;
  // (la dernière entrée ouverte sert le plus)
  const gate =
    by ??
    (rng() < 0.5 ? gates.at(-1)! : gates[Math.floor(rng() * gates.length)]!);
  const spot = pick(world, who, gate);
  const { body } = hunted(world, spot) ?? { body: spot };
  const yaw = Math.atan2(spot.x - body.x, spot.z - body.z);
  revive(who, { ...spot, yaw });
  rouse(who);
  who.brain?.path.splice(0);
  return gate;
}

/** Un étage de trop compte comme autant de marche (m par m) */
const CLIMB = 3;

/** Sur une grande carte, seulement les endroits d'où l'on arrive vite (Room.within) */
function nearby(
  { room: { within }, fighters }: World,
  gates: readonly HordeGate[],
): readonly HordeGate[] {
  if (!within) {
    return gates;
  }
  const prey = fighters.filter((f) => !f.feral && f.alive);
  return gates.flatMap((gate) => {
    const spots = gate.spots.filter(({ x, y, z }) => {
      const gaps = prey.map(
        ({ body }) =>
          Math.hypot(body.x - x, body.z - z) + CLIMB * Math.abs(body.y - y),
      );
      const gap = Math.min(...gaps);
      return gap > HORDE.shy && gap <= within;
    });
    return spots.length ? [{ ...gate, spots }] : [];
  });
}

/** Un endroit au hasard, libre et pas sous le nez du joueur ; sinon le plus loin */
function pick(world: World, who: Fighter, { spots }: HordeGate) {
  const { fighters, rng } = world;
  const room = (spot: (typeof spots)[number]) =>
    Math.min(
      ...fighters
        .filter((f) => f !== who && f.alive)
        .map(({ body, feral }) => {
          const gap = Math.hypot(body.x - spot.x, body.z - spot.z);
          return feral ? gap * HORDE.shy : gap;
        }),
    );
  const free = spots.filter((spot) => room(spot) > HORDE.shy);
  return free.length > 0
    ? free[Math.floor(rng() * free.length)]!
    : spots.reduce((a, b) => (room(b) > room(a) ? b : a));
}

/** Le joueur debout le plus proche de là */
function hunted(
  { fighters }: World,
  { x, z }: { readonly x: number; readonly z: number },
): Fighter | null {
  let best: Fighter | null = null;
  let least = Infinity;
  for (const who of fighters) {
    const gap = Math.hypot(who.body.x - x, who.body.z - z);
    if (!who.feral && who.alive && gap < least) {
      best = who;
      least = gap;
    }
  }
  return best;
}

/** Égaré : une vague ne doit pas attendre quelqu'un de coincé */
function stray(world: World, who: Fighter): void {
  const prey = hunted(world, who.body);
  if (!prey || who.since < HORDE.lost || who.hurtAge < HORDE.lost) {
    return;
  }
  const { x, z } = who.body;
  const { health } = who;
  if (Math.hypot(prey.body.x - x, prey.body.z - z) > HORDE.far) {
    rise(world, who);
    who.health = health;
  } else {
    who.since = HORDE.rise;
  }
}

function claw(world: World, by: Fighter, dt: number, emit: Emit): void {
  by.clawing = Math.max(0, by.clawing - dt);
  if (busy(by)) {
    return;
  }
  const who = hunted(world, by.body);
  if (!who || by.clawing > 0 || by.gag || by.since < HORDE.rise) {
    return;
  }
  const { x, y, z } = by.body;
  const near = Math.hypot(who.body.x - x, who.body.z - z) < HORDE.reach;
  const kept = conceals(world.wards?.spots ?? [], by.body, who.body);
  if (!near || Math.abs(who.body.y - y) > 1.5 || who.safe > 0 || kept) {
    return;
  }
  by.clawing = HORDE.claw;
  emit({ type: "claw", by, who });
  const force = HORDE.damage[breedOf(by)] * FORCE[world.level];
  hurt(world, who, by, "torso", "R", force / by.strength, emit);
  buffet(world, by, who, emit);
}

/** Ce que rapporte un mort-vivant abattu */
export function bounty(
  { siege }: Pick<World, "siege">,
  who: Fighter,
  by: Fighter,
  zone: Zone,
): void {
  if (siege && who.feral && !by.feral) {
    const { points } = HORDE;
    by.points += points[breedOf(who)] + (zone === "head" ? points.head : 0);
  }
}

/** Un tir en pleine tête : elle se détache. Vaut dans tous les modes. */
export const severs = (
  { undead }: Pick<Fighter, "undead">,
  zone: Zone,
  cause: Cause,
): boolean => undead !== null && zone === "head" && cause === null;

/** Sans tête, il avance encore un peu, au jugé */
export const groping = ({ alive, headless, since }: Fighter): boolean =>
  !alive && headless && since < HORDE.grope;
