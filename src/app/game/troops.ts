import { CASTS, CastId } from "../sim/cast";
import { drawCast } from "../sim/fighter";
import { MAP_IDS, type MapId } from "../sim/maps";
import { createRng } from "../sim/rng";

/** Ceux parmi qui les bots sont tirés */
export interface Troop {
  readonly id: string;
  readonly name: string;
  /** Des personnages du jeu, ou le numéro de ceux qu'on a créés */
  readonly members: readonly string[];
}

const ready = <Id extends string>(
  id: Id,
  name: string,
  ...members: CastId[]
) => ({ id, name, members });

/** Une troupe conseillée par carte, qui porte son nom, puis des thèmes */
const ADVISED: Readonly<Record<MapId, Troop>> = {
  town: ready(
    ...(["town", "Gâchettes de l’Ouest"] as const),
    ...(["cowboy", "barnabe", "ada", "itzel", "rascasse"] as const),
    ...(["alba", "ophelia", "otto", "margot", "piquant"] as const),
  ),
  castle: ready(
    ...(["castle", "Cour de Froidecuisse"] as const),
    ...(["gontran", "melisande", "sigrun", "malo", "goro"] as const),
    ...(["rosa", "anselme", "monica", "margot"] as const),
  ),
  tower: ready(
    ...(["tower", "Heures sup"] as const),
    ...(["bruno", "victoria", "kevin", "katya", "lenny"] as const),
    ...(["nyx", "roxy", "johnny", "gaston", "toner"] as const),
  ),
  alley: ready(
    ...(["alley", "Nuit de Bourbon"] as const),
    ...(["vinnie", "dahlia", "marlow", "donato", "lucienne"] as const),
    ...(["eddie", "otto", "ada", "gaston", "ramier"] as const),
  ),
  planet: ready(
    ...(["planet", "Équipage perdu"] as const),
    ...(["vrac", "grabuge", "broutille", "xzirr", "comete"] as const),
    ...(["rouille", "brutus", "juno", "nyx", "planton"] as const),
  ),
  manor: ready(
    ...(["manor", "Veillée funèbre"] as const),
    ...(["suaire", "compost", "canape", "rogaton"] as const),
    ...(["demesure", "girolle", "monica", "anselme"] as const),
    ...(["ophelia", "otto", "sunny", "frisson"] as const),
  ),
  karaoke: ready(
    ...(["karaoke", "Dernier métro"] as const),
    ...(["jun", "reiko", "wasabi", "ponpon"] as const),
    ...(["kenji", "mika", "ronfle"] as const),
    ...(["goro", "nyx", "toner", "lenny", "frisson"] as const),
  ),
};

export const READY: readonly Troop[] = [
  ...MAP_IDS.map((id) => ADVISED[id]),
  ready(
    ...(["antique", "Mondes antiques"] as const),
    ...(["nefret", "tibere", "dorian", "itzel", "grok"] as const),
    ...(["sigrun", "goro"] as const),
  ),
  ready(
    ...(["contes", "Contes et légendes"] as const),
    ...(["rosa", "noel", "melisande", "anselme", "gontran"] as const),
    ...(["monica", "malo"] as const),
  ),
  ready(
    ...(["piste", "Piste de danse"] as const),
    ...(["johnny", "roxy", "sunny", "dahlia", "eddie"] as const),
    ...(["hana", "lenny", "reiko"] as const),
  ),
  ready(
    ...(["futur", "Machines et étoiles"] as const),
    ...(["brutus", "xzirr", "comete", "juno", "nyx"] as const),
    ...(["rouille", "kevin"] as const),
  ),
  ready(
    ...(["bassecour", "Basse-cour et Cie"] as const),
    ...(["barbotin", "cabriole", "thermidor"] as const),
    ...(["piquant", "ramier", "cagouille"] as const),
    ...(["hortense", "coprin", "xzirr"] as const),
  ),
  ready(
    ...(["robots", "Pièces et main-d’œuvre"] as const),
    ...(["brutus", "firmin", "toner", "soupape", "planton"] as const),
    ...(["ophelia", "juno", "broutille"] as const),
  ),
  ready(
    ...(["yokai", "Défilé des yōkai"] as const),
    ...(["personne", "pepin", "glouglou"] as const),
    ...(["etirette", "rancune", "filandre"] as const),
    ...(["jun", "reiko"] as const),
  ),
];

/** Le choix « Toutes époques » */
export const ANYONE = "toutes";
export const MOST_MEMBERS = 12;
export const MOST_TROOPS = 10;
export const LONGEST_TROOP = 18;
const KEY = "fps-troops";

/** Celle qui jouera ; `chosen` nul : la conseillée. Nulle : tout le monde. */
export function fitTroop(
  chosen: string | null,
  map: MapId | null,
  own: readonly Troop[] = loadTroops(),
): Troop | null {
  return chosen === ANYONE
    ? null
    : ([...own, ...READY].find(({ id }) => id === chosen) ??
        (map && ADVISED[map]));
}

/** De quoi la montrer dans les menus */
export function troopView(
  chosen: string | null,
  map: MapId | null,
): Pick<Troop, "name" | "members"> & { readonly about: string } {
  const troop = fitTroop(chosen, map);
  if (!troop) {
    return chosen === ANYONE
      ? { name: "Toutes époques", about: "Au hasard", members: [] }
      : { name: "Celle de la carte", about: "Conseillée", members: [] };
  }
  const { id, name, members } = troop;
  const advised = map !== null && id === ADVISED[map].id;
  return { name, members, about: advised ? "Conseillée" : sizeOf(troop) };
}

export const sizeOf = ({ members: { length } }: Pick<Troop, "members">) =>
  `${length} personnage${length > 1 ? "s" : ""}`;

/**
 * Tire des bots tous différents, sans ceux qu'on écarte ; trop petite, la troupe est
 * complétée par d'autres personnages
 */
export function drawTroop<Made extends { readonly id: string }>(
  troop: Troop | null,
  count: number,
  seed: number,
  without: readonly CastId[],
  creations: readonly Made[],
): (CastId | Made)[] {
  const rng = createRng(seed);
  const left = (troop?.members ?? []).flatMap((id) => {
    const cast = CASTS.find((one) => one === id);
    return cast
      ? without.includes(cast)
        ? []
        : cast
      : (creations.find((one) => one.id === id) ?? []);
  });
  const drawn = Array.from(
    { length: Math.min(count, left.length) },
    () => left.splice(Math.floor(rng() * left.length), 1)[0]!,
  );
  const known = drawn.filter((one) => typeof one === "string");
  const more = drawCast(seed, count - drawn.length, [...without, ...known]);
  return [...drawn, ...more];
}

export function loadTroops(): readonly Troop[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved)
      ? saved.flatMap((one) => readTroop(one) ?? []).slice(0, MOST_TROOPS)
      : [];
  } catch {
    return [];
  }
}

function readTroop(value: unknown): Troop | null {
  const { id, name, members } = (value ?? {}) as Partial<Troop>;
  if (typeof id !== "string" || !id || !Array.isArray(members)) {
    return null;
  }
  const known = new Set(
    (members as unknown[]).filter((one) => typeof one === "string"),
  );
  return known.size
    ? {
        id,
        name:
          (typeof name === "string" && name.trim().slice(0, LONGEST_TROOP)) ||
          "Ma troupe",
        members: [...known].slice(0, MOST_MEMBERS),
      }
    : null;
}

/** Ajoute, ou remplace à sa place ; faux si la liste est pleine ou le stockage interdit */
export function putTroop(troop: Troop): boolean {
  const list = [...loadTroops()];
  const at = list.findIndex(({ id }) => id === troop.id);
  if (at < 0 && list.length >= MOST_TROOPS) {
    return false;
  }
  list.splice(at < 0 ? list.length : at, 1, troop);
  return save(list);
}

export const dropTroop = (id: string): boolean =>
  save(loadTroops().filter((one) => one.id !== id));

function save(list: readonly Troop[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
