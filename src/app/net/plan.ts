import { LONGEST_MAP_NAME } from "../craft/read";
import { Creation, readCreation } from "../game/creations";
import { fitSet } from "../game/loadout";
import {
  MAX_BOTS,
  MatchRules,
  onlineRules,
  readRules,
} from "../game/match-rules";
import { type Wish, readWish } from "../game/wish";
import { drawTroop, fitTroop, troopView } from "../game/troops";
import { DEFAULT_SET, WeaponSet, readSet } from "../sim/armory";
import { EVERYONE } from "../sim/cast";
import { Camp, CastId, drawCast } from "../sim/fighter";
import { PRIZES } from "../game/ligue";
import { BODIES } from "../sim/look";
import { type FeatId, knownFeat } from "../sim/feats";
import { type Handicap, carried, readHandicap } from "../sim/handicap";
import { TROOP, troopsOf } from "../sim/horde";
import { HORDE_MAPS, MapId, drawMap, knownMap } from "../sim/maps";
import type { Persona } from "../sim/world";
import { cleanName } from "./code";
import { SEATS } from "./config";
import { isStamp } from "./map-mail";
import type { Plan } from "./play";

/** Un personnage créé, tel qu'il voyage : son portrait part à part (net/face-mail.ts) */
export type Made = Omit<Creation, "portrait">;

/** Le personnage d'un joueur, et son handicap */
export interface Choice {
  /** Nul : au hasard. Pour un personnage créé, celui dont il a le corps */
  readonly cast: CastId | null;
  readonly made: Made | null;
  /** Absent : aucun */
  readonly handicap?: Handicap;
}

export interface Player extends Choice {
  readonly name: string;
  /** Dans les modes à deux camps ; les autres l'ignorent */
  readonly camp: Camp;
  /** Un succès, montré sous son nom ; absent : aucun */
  readonly title?: FeatId;
}

/** Un joueur du salon */
export interface Seated extends Player {
  /** Sur l'écran de choix */
  readonly busy: boolean;
  /** Dans la partie en cours ; sinon au salon, il attend la suivante */
  readonly playing: boolean;
  /** Ce qu'il aimerait jouer ensuite ; absent : rien de particulier */
  readonly wish?: Wish;
}

export const wished = (wish: Wish | null): { readonly wish?: Wish } =>
  wish ? { wish } : {};

export const titled = (title: FeatId | null): { readonly title?: FeatId } =>
  title ? { title } : {};

/** Le camp demandé ; à défaut, le premier : tous ensemble */
export const readCamp = (value: unknown): Camp => (value === 1 ? 1 : 0);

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
export const readChoice = (
  cast: unknown,
  made: unknown,
  handicap?: unknown,
): Choice => ({
  ...choiceOf(knownCast(cast), readMade(made)),
  ...carried(readHandicap(handicap)),
});

function readMade(value: unknown): Made | null {
  const made = readCreation(value);
  return made && /^[a-z0-9]{1,24}$/.test(made.id)
    ? madeOf({ ...made, name: cleanName(made.name, "Sans nom") })
    : null;
}

const knownCast = (value: unknown): CastId | null =>
  EVERYONE.find((cast) => cast === value) ?? null;

/** La liste reçue de l'hôte, si elle est utilisable */
export function readLobby(value: unknown): readonly Seated[] | null {
  if (!Array.isArray(value) || !value.length || value.length > SEATS) {
    return null;
  }
  return value.map((player: Partial<Seated> | null, i) => ({
    name: cleanName(player?.name, `Joueur ${i + 1}`),
    ...readChoice(player?.cast, player?.made, player?.handicap),
    camp: readCamp(player?.camp),
    busy: player?.busy === true,
    playing: player?.playing === true,
    ...titled(knownFeat(player?.title)),
    ...wished(readWish(player?.wish?.map, player?.wish?.mode)),
  }));
}

/** Une carte créée, telle que le salon la nomme : elle voyage à part (net/map-mail.ts) */
export interface Crafted {
  readonly stamp: number;
  readonly name: string;
  readonly by: string;
}

/** Ce que l'hôte a choisi ; carte nulle : au hasard, troupe nulle : la conseillée */
export interface Setup {
  readonly set: WeaponSet;
  /** Sous une carte créée : l'officielle dont elle prend les armes et la troupe */
  readonly map: MapId | null;
  readonly craft: Crafted | null;
  readonly rules: MatchRules;
  readonly troop: string | null;
  /** Ses personnages créés, s'ils sont dans la troupe */
  readonly creations: readonly Made[];
}

/** La partie que l'hôte prépare, telle que le salon la montre */
export interface Table {
  /** Nulle : au hasard */
  readonly map: MapId | null;
  /** Celle où l'on joue, à la place de `map` */
  readonly craft: Crafted | null;
  readonly set: WeaponSet;
  readonly rules: MatchRules;
  /** Le nom de la troupe des bots, et quelques visages */
  readonly troop: string;
  readonly faces: readonly CastId[];
}

/** La horde ne vient pas partout : ailleurs, on va là où elle est */
const arenaOf = (
  { mode }: MatchRules,
  map: MapId | null,
  craft: Crafted | null,
): MapId | null =>
  mode !== "horde" || craft || (map && HORDE_MAPS.includes(map))
    ? map
    : HORDE_MAPS[0]!;

export function tableOf({ craft, set, troop, ...setup }: Setup): Table {
  const rules = onlineRules(setup.rules);
  const map = arenaOf(rules, setup.map, craft);
  const { name, members } = troopView(troop, map);
  return {
    ...{ map, craft, set: fitSet(set, map), rules },
    ...{ troop: name, faces: facesOf(members) },
  };
}

/** La table reçue : ce qui est inconnu redevient ordinaire */
export function readTable(value: unknown): Table {
  const { map, craft, set, rules, troop, faces } = (value ??
    {}) as Partial<Table>;
  return {
    map: knownMap(map),
    craft: readCrafted(craft),
    set: readSet(set) ?? DEFAULT_SET,
    rules: onlineRules(readRules(rules)),
    troop: cleanTroop(troop),
    faces: Array.isArray(faces) ? facesOf(faces) : [],
  };
}

function readCrafted(value: unknown): Crafted | null {
  const { stamp, name, by } = (value ?? {}) as Record<keyof Crafted, unknown>;
  const title = typeof name === "string" ? name.trim() : "";
  return isStamp(stamp)
    ? {
        stamp,
        name: title.slice(0, LONGEST_MAP_NAME).trim() || "Sans nom",
        by: cleanName(by, "Quelqu’un"),
      }
    : null;
}

const facesOf = (members: readonly unknown[]) =>
  members.flatMap((id) => knownCast(id) ?? []).slice(0, 4);

const cleanTroop = (name: unknown) =>
  (typeof name === "string" && name.trim().slice(0, 24)) || "Toutes époques";

/** Les places : les joueurs d'abord, puis des bots de la troupe pour finir à huit */
export function makePlan(
  players: readonly Player[],
  seed: number,
  { set, map, craft, rules, troop, creations }: Setup,
): Plan {
  const taken = players.flatMap(({ cast }) => cast ?? []);
  // (l'hôte ne sait pas ce que chacun a débloqué : le hasard s'en passe)
  const cast = drawCast(seed, players.length, [...taken, ...PRIZES]);
  // (deux joueurs peuvent choisir le même personnage, pas un bot)
  const humans = players.map(({ name, cast: own, made, handicap }) => ({
    ...personaOf(name, own ?? cast.shift()!, made),
    ...carried(handicap),
  }));
  const own = onlineRules(rules);
  const horde = own.mode === "horde";
  const where = arenaOf(own, map, craft) ?? drawMap(seed);
  const guests = creations.filter(({ id }) =>
    players.every((p) => p.made?.id !== id),
  );
  return {
    seed,
    set: fitSet(set, where),
    map: where,
    craft: craft?.stamp ?? null,
    humans,
    camps: players.map(({ camp }) => camp),
    rules: own,
    bots: horde
      ? troopsOf(
          own.bots,
          guests.map((one) =>
            personaOf(one.name, BODIES[one.look.body].cast, one),
          ),
          where,
        ).map(({ name, cast, made }) => (made ? { name, cast, made } : cast))
      : drawTroop(
          fitTroop(troop, where),
          SEATS - players.length,
          seed,
          humans.map(({ cast }) => cast),
          guests,
        ).map((one) =>
          typeof one === "string"
            ? one
            : personaOf(one.name, BODIES[one.look.body].cast, one),
        ),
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
  const { seed, humans, bots, craft, camps } = plan ?? {};
  const rules = onlineRules(readRules(plan?.rules));
  const horde = rules.mode === "horde";
  if (
    typeof seed !== "number" ||
    !Array.isArray(humans) ||
    !Array.isArray(bots) ||
    !Array.isArray(camps) ||
    camps.length !== humans.length ||
    humans.length > SEATS ||
    bots.length > (horde ? Math.max(MAX_BOTS, TROOP) : SEATS - humans.length) ||
    !set ||
    !map ||
    !(craft === null || isStamp(craft))
  ) {
    return null;
  }
  const people = humans.map((one: Partial<Persona> | null, i) => {
    const persona = readPersona(one, `Joueur ${i + 1}`);
    return persona && { ...persona, ...carried(readHandicap(one?.handicap)) };
  });
  const rivals = bots.map((one: unknown, i) =>
    typeof one === "string" ? knownCast(one) : readPersona(one, `Bot ${i + 1}`),
  );
  return people.every((one) => one !== null) &&
    rivals.every((one) => one !== null)
    ? {
        ...{ seed, set, map, craft, humans: people, bots: rivals },
        camps: camps.map(readCamp),
        rules,
      }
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
