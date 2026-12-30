import { BREEDS } from "./cast";
import type { Camp } from "./fighter";
import { mark } from "./quests";
import type { GameMode, World } from "./world";

/**
 * L'état du mode, joint à chaque état de la partie : l'hôte seul le calcule. Une liste de
 * nombres, propre à chaque mode ; vide quand les nouvelles (wire.ts) suffisent.
 */
export type WireState = readonly number[];

const round = (v: number) => Math.round(v * 100) / 100;

/** De quoi écrire, vérifier et relire l'état d'un mode */
interface Codec {
  pack(world: World): WireState;
  /** Combien de nombres on attend */
  length(world: World): number;
  apply(world: World, list: WireState): void;
}

const CLOCKS: Codec = {
  pack: ({ fighters }) => fighters.map(({ clock }) => clock),
  length: ({ fighters }) => fighters.length,
  apply: ({ fighters }, list) =>
    fighters.forEach((fighter, i) => (fighter.clock = Math.max(0, list[i]!))),
};

/** La vague, ceux qu'elle attend par espèce, puis les points et les vies rendues de chaque joueur */
const SIEGE: Codec = {
  pack: (world) => {
    const { wave, resting, wait, due } = world.siege!;
    return [
      ...[wave, resting ? 1 : 0, Math.max(0, wait)],
      ...BREEDS.map((breed) => due[breed]),
      ...people(world).flatMap(({ points, extra }) => [points, extra]),
    ];
  },
  length: (world) => 3 + BREEDS.length + people(world).length * 2,
  apply: (world, [wave, resting, wait, ...more]) => {
    const rest = more.slice(BREEDS.length);
    Object.assign(world.siege!, { wave, resting: resting === 1 });
    world.siege!.wait = wait!;
    BREEDS.forEach((breed, i) => (world.siege!.due[breed] = more[i]!));
    people(world).forEach((who, i) => {
      who.points = rest[i * 2]!;
      who.extra = rest[i * 2 + 1]!;
    });
  },
};

/** Le porteur (0 : personne) et l'endroit, puis les points de chacun */
const SAND: Codec = {
  pack: ({ sand, fighters }) => {
    const { holder, x, y, z } = sand!;
    const points = fighters.map((f) => f.points);
    return [holder ? holder.id + 1 : 0, x, y, z, ...points];
  },
  length: ({ fighters }) => 4 + fighters.length,
  apply: ({ sand, fighters }, [holder, x, y, z, ...points]) => {
    Object.assign(sand!, { holder: fighters[holder! - 1] ?? null, x, y, z });
    fighters.forEach((fighter, i) => (fighter.points = points[i]!));
  },
};

/** Un camp, ou personne, en un nombre */
const toCamp = (v: number | undefined): Camp | null =>
  v === 1 ? 0 : v === 2 ? 1 : null;
const ofCamp = (camp: Camp | null): number => (camp === null ? 0 : camp + 1);

/** Les deux scores, chaque zone, puis les prises de chacun */
const AREAS: Codec = {
  pack: ({ tally, areas, fighters }) => [
    ...tally,
    ...areas.flatMap(({ owner, taker, taken }) => [
      ...[ofCamp(owner), ofCamp(taker), taken],
    ]),
    ...fighters.map(({ deeds }) => deeds),
  ],
  length: ({ areas, fighters }) => 2 + areas.length * 3 + fighters.length,
  apply: ({ tally, areas, fighters }, [us, them, ...rest]) => {
    [tally[0], tally[1]] = [us!, them!];
    areas.forEach((area, i) => {
      const [owner, taker, taken] = rest.slice(i * 3);
      Object.assign(area, { owner: toCamp(owner), taker: toCamp(taker) });
      area.taken = taken!;
    });
    const from = areas.length * 3;
    fighters.forEach((fighter, i) => (fighter.deeds = rest[from + i]!));
  },
};

/** Pour chacun : contaminé ou non, son temps sain, et ses victimes */
const VIRUS: Codec = {
  pack: ({ fighters }) =>
    fighters.flatMap(({ sick, points, deeds }) => [
      ...[sick ? 1 : 0, points, deeds],
    ]),
  length: ({ fighters }) => fighters.length * 3,
  apply: ({ fighters }, list) =>
    fighters.forEach((fighter, i) => {
      mark(fighter, list[i * 3] === 1);
      fighter.points = list[i * 3 + 1]!;
      fighter.deeds = list[i * 3 + 2]!;
    }),
};

/** Les deux scores, les deux sacs, puis les prises de chacun */
const LOOT: Codec = {
  pack: ({ tally, bags, fighters }) => [
    ...tally,
    ...bags.flatMap(({ holder, out, x, y, z }) => [
      ...[holder ? holder.id + 1 : 0, out ? 1 : 0, x, y, z],
    ]),
    ...fighters.map(({ deeds }) => deeds),
  ],
  length: ({ bags, fighters }) => 2 + bags.length * 5 + fighters.length,
  apply: ({ tally, bags, fighters }, [us, them, ...rest]) => {
    [tally[0], tally[1]] = [us!, them!];
    bags.forEach((bag, i) => {
      const [holder, out, x, y, z] = rest.slice(i * 5);
      bag.holder = fighters[holder! - 1] ?? null;
      bag.out = out === 1;
      if (!bag.holder) {
        Object.assign(bag, { x, y, z });
      }
    });
    const from = bags.length * 5;
    fighters.forEach((fighter, i) => (fighter.deeds = rest[from + i]!));
  },
};

/** L'attente, puis les points ; qui règne vient avec sa couronne (wire-rivals.ts) */
const REIGN: Codec = {
  pack: ({ reign, fighters }) => [
    ...[reign!.wait, ...fighters.map(({ points }) => points)],
  ],
  length: ({ fighters }) => 1 + fighters.length,
  apply: ({ reign, fighters }, [wait, ...points]) => {
    reign!.wait = wait!;
    fighters.forEach((fighter, i) => (fighter.points = points[i]!));
  },
};

/** Les temps des deux camps ; les rôles et les manches sont des nouvelles */
const ROUNDS: Codec = {
  pack: ({ escort }) => {
    const { wait, left, held, spared } = escort!;
    // (jamais arrondi au-dessus : une seconde de trop changerait le score)
    const full = held.map((time) => Math.floor(time * 100 + 1e-4) / 100);
    return [wait, left, ...full, ...spared];
  },
  length: () => 6,
  apply: ({ escort }, [wait, left, ...rest]) => {
    const { held, spared } = escort!;
    Object.assign(escort!, { wait, left });
    [held[0], held[1], spared[0], spared[1]] = rest as [
      ...[number, number, number, number],
    ];
  },
};

const CODECS: Partial<Record<GameMode, Codec>> = {
  ...{ countdown: CLOCKS, horde: SIEGE },
  ...{ hourglass: SAND, zones: AREAS, virus: VIRUS },
  ...{ heist: LOOT, colossus: REIGN, escort: ROUNDS },
};

const people = ({ fighters }: World) => fighters.filter((f) => !f.feral);

const codecOf = ({ rules }: World) => CODECS[rules.mode];

export const packState = (world: World): WireState =>
  codecOf(world)?.pack(world).map(round) ?? [];

/** Prend l'état annoncé par l'hôte ; abîmé, il est ignoré */
export function applyState(world: World, value: unknown): void {
  const codec = codecOf(world);
  const good =
    codec &&
    Array.isArray(value) &&
    value.length === codec.length(world) &&
    value.every((v) => typeof v === "number" && Number.isFinite(v));
  if (good) {
    codec.apply(world, value as WireState);
  }
}
