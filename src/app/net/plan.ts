import { Creation, readCreation } from "../game/creations";
import { fitSet } from "../game/loadout";
import { WeaponSet, readSet } from "../sim/armory";
import { CASTS, CastId, drawCast } from "../sim/fighter";
import { BODIES } from "../sim/look";
import { MapId, drawMap, knownMap } from "../sim/maps";
import type { Persona } from "../sim/world";
import { cleanName } from "./code";
import { SEATS } from "./config";
import type { Plan } from "./play";

/** Un personnage créé, tel qu'il voyage : son portrait part à part (net/face-mail.ts) */
export type Made = Omit<Creation, "portrait">;

/** Le personnage d'un joueur */
export interface Choice {
  /** Nul : au hasard. Pour un personnage créé, celui dont il a le corps */
  readonly cast: CastId | null;
  readonly made: Made | null;
}

export interface Player extends Choice {
  readonly name: string;
}

/** Un joueur du salon */
export interface Seated extends Player {
  /** Sur l'écran de choix */
  readonly busy: boolean;
}

export const madeOf = ({ id, name, voice, look }: Made): Made => ({
  ...{ id, name, voice, look },
});

export const choiceOf = (
  cast: CastId | null,
  made: Made | null | undefined,
): Choice =>
  made
    ? { cast: BODIES[made.look.body].cast, made: madeOf(made) }
    : { cast, made: null };

/** Un choix reçu : ce qui est inconnu devient « au hasard » */
export const readChoice = (cast: unknown, made: unknown): Choice =>
  choiceOf(knownCast(cast), readMade(made));

function readMade(value: unknown): Made | null {
  const made = readCreation(value);
  return made && /^[a-z0-9]{1,24}$/.test(made.id)
    ? madeOf({ ...made, name: cleanName(made.name, "Sans nom") })
    : null;
}

const knownCast = (value: unknown): CastId | null =>
  CASTS.find((cast) => cast === value) ?? null;

/** La liste reçue de l'hôte, si elle est utilisable */
export function readLobby(value: unknown): readonly Seated[] | null {
  if (!Array.isArray(value) || !value.length || value.length > SEATS) {
    return null;
  }
  return value.map((player: Partial<Seated> | null, i) => ({
    name: cleanName(player?.name, `Joueur ${i + 1}`),
    ...readChoice(player?.cast, player?.made),
    busy: player?.busy === true,
  }));
}

/**
 * Les places : les joueurs d'abord, puis des bots pour finir à huit, en commençant
 * par les personnages créés que l'hôte invite
 */
export function makePlan(
  players: readonly Player[],
  seed: number,
  set: WeaponSet,
  map: MapId | null,
  invited: readonly Made[] = [],
): Plan {
  const taken = players.flatMap(({ cast }) => cast ?? []);
  const cast = drawCast(seed, Math.max(SEATS, players.length), taken);
  // (deux joueurs peuvent choisir le même personnage, pas un bot)
  const humans = players.map(({ name, cast: own, made }) =>
    personaOf(name, own ?? cast.shift()!, made),
  );
  const free = SEATS - players.length;
  const guests = invited
    .filter(({ id }) => players.every(({ made }) => made?.id !== id))
    .slice(0, free)
    .map((made) => personaOf(made.name, BODIES[made.look.body].cast, made));
  const where = map ?? drawMap(seed);
  return {
    seed,
    set: fitSet(set, where),
    map: where,
    humans,
    bots: [...guests, ...cast.slice(0, free - guests.length)],
  };
}

const personaOf = (name: string, cast: CastId, made: Made | null): Persona => ({
  ...{ name, cast },
  made: made && { id: made.id, voice: made.voice, look: made.look },
});

/** Le plan reçu de l'hôte, s'il est utilisable */
export function readPlan(value: unknown): Plan | null {
  const plan = value as Partial<Plan> | null;
  const set = readSet(plan?.set);
  const map = knownMap(plan?.map);
  const { seed, humans, bots } = plan ?? {};
  if (
    typeof seed !== "number" ||
    !Array.isArray(humans) ||
    !Array.isArray(bots) ||
    humans.length + bots.length > SEATS ||
    !set ||
    !map
  ) {
    return null;
  }
  const people = humans.map((one, i) => readPersona(one, `Joueur ${i + 1}`));
  const rivals = bots.map((one: unknown, i) =>
    typeof one === "string" ? knownCast(one) : readPersona(one, `Bot ${i + 1}`),
  );
  return people.every((one) => one !== null) &&
    rivals.every((one) => one !== null)
    ? { seed, set, map, humans: people, bots: rivals }
    : null;
}

function readPersona(value: unknown, fallback: string): Persona | null {
  const { name, cast, made } = (value ?? {}) as Partial<Persona>;
  // (dans le plan, le nom est celui du combattant)
  const choice = readChoice(cast, made && { ...made, name: fallback });
  return (
    choice.cast &&
    personaOf(cleanName(name, fallback), choice.cast, choice.made)
  );
}
