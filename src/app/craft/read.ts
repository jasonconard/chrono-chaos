import type { PropKind } from "../sim/props";
import {
  BRINKS,
  type Blueprint,
  type Cut,
  ERAS,
  FIELD,
  type Fence,
  type Flight,
  type Gadget,
  type GadgetKind,
  HIGHS,
  HORIZONS,
  type Hall,
  type House,
  type Joint,
  LEVELS,
  EYES,
  MACHINES,
  MOST_WORKS,
  type Mood,
  type Mound,
  POINTS,
  type Pool,
  QUESTS,
  type Quest,
  RIMS,
  type Rim,
  type Part,
  type Ramp,
  type Place,
  type Rect,
  SIDES,
  SWITCHES,
  type Side,
  type Sign,
  type Thing,
  type Top,
  type Wall,
  type Wire,
  flightRect,
} from "./blueprint";
import { hasSign } from "./sheets";
import { MOST_LAND, conflictOf } from "./conflicts";
import { NEAR, TALL } from "./contents";
import { DRESSES, FINISHES } from "./dresses";
import { unpacked } from "./mask";
import { PIECES } from "./pieces";
import { cleanText, isPlacard } from "./placards";
import { SMASH_TIMES, isMarked } from "./quests";
import { MOST_HOUSES, houseOf, houseVolume } from "./house-list";
import { type Volume, fits, isTaken } from "./stamp";
import { SMALLEST } from "./tune";
import { isSent, isUnique } from "./gadget-kinds";
import { soundWires } from "./wires";
import { thingFrom } from "./breakables";
import { extraIn, thinned } from "./extras";
import { MOST_THINGS } from "./settle-thing";

/** Le plus long nom d'une carte, et le plus de chaque chose qu'elle contient */
export const LONGEST_MAP_NAME = 24;
const MOST = {
  ...{
    halls: 200,
    houses: MOST_HOUSES,
    flights: 60,
    things: MOST_THINGS,
    signs: 200,
  },
  ...{ spawns: 60, arms: 60, kits: 60 },
} as const;

const JOINTS: readonly Joint[] = [
  ...(["wall", "none", "door", "swing", "arch", "window", "glass"] as const),
  ...(["curtain", "rail", "bars", "parapet", "battlement"] as const),
];
const TOPS: readonly Top[] = ["gable", "terrace", "flat", "open"];
const PARTS: readonly Part[] = ["walls", "floor", "ceiling", "facade"];
const KINDS: Readonly<Record<PropKind, true>> = {
  ...{ screen: true, neon: true, plant: true, bottle: true, lamp: true },
  ...{ vase: true, frame: true, bauble: true, jug: true, melon: true },
  ...{ mug: true, carafe: true },
};

/** Cette carte est abîmée, ou vient d'une version qu'on ne connaît pas */
class Unreadable extends Error {}
const refuse = (): never => {
  throw new Unreadable();
};

type Raw = Readonly<Record<string, unknown>>;
const objectOf = (value: unknown): Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Raw)
    : refuse();
const number = (value: unknown, low: number, high: number): number =>
  typeof value === "number" && value >= low && value <= high ? value : refuse();
const whole = (value: unknown, low: number, high: number): number =>
  Number.isInteger(value) ? number(value, low, high) : refuse();
const oneOf = <T>(known: readonly T[], value: unknown): T =>
  known.includes(value as T) ? (value as T) : refuse();
const has = (known: object, id: unknown): id is string =>
  typeof id === "string" && Object.hasOwn(known, id);

function listOf<T>(
  value: unknown,
  most: number,
  read: (one: Raw) => T | null,
): T[] {
  return Array.isArray(value) && value.length <= most
    ? value.flatMap((one) => read(objectOf(one)) ?? [])
    : refuse();
}

/** Pas deux de la même sorte */
const apart = <T>(list: readonly T[], sort: (one: T) => unknown) =>
  new Set(list.map(sort)).size === list.length ? list : refuse();

/** Ce qui peut manquer : absent, il ne s'écrit pas */
function some<K extends string, T>(
  from: Raw,
  key: K,
  read: (value: unknown) => T | undefined,
): { [key in K]?: T } {
  const value = from[key] === undefined ? undefined : read(from[key]);
  return (value === undefined ? {} : { [key]: value }) as { [key in K]?: T };
}

const readLevel = (value: unknown) => whole(value, LEVELS.low, LEVELS.high);
const readSide = (value: unknown): Side => oneOf(SIDES, value);
const readRect = ({ x, z, w, d }: Raw): Rect => ({
  ...{ x: whole(x, 0, FIELD), z: whole(z, 0, FIELD) },
  ...{ w: whole(w, SMALLEST, FIELD), d: whole(d, SMALLEST, FIELD) },
});

/** Un réglage d'ambiance inconnu s'en va, sans refuser la carte */
const MOODS = {
  hour: ["day", "dusk", "night"],
  weather: ["clear", "rain", "sand"],
  gravity: ["low", "normal"],
  horizon: HORIZONS,
  ...{ tune: [...ERAS, "none"], air: [...ERAS, "none"], arms: ERAS },
} as const satisfies { [K in keyof Mood]-?: readonly Mood[K][] };

function readMood(value: unknown): Mood | undefined {
  const from = (value ?? {}) as Raw;
  const known = Object.entries(MOODS).filter(([key, all]) =>
    (all as readonly unknown[]).includes(from[key]),
  );
  return known.length > 0
    ? Object.fromEntries(known.map(([key]) => [key, from[key]]))
    : undefined;
}

/** Un défi inconnu s'en va ; un temps qu'on ne propose pas redevient celui d'office */
function readQuest(value: unknown): Quest | undefined {
  const { kind: named, time: asked } = (value ?? {}) as Raw;
  const kind = QUESTS.find((one) => one === named);
  const time = SMASH_TIMES.find((one) => one === asked);
  return (
    kind && { kind, ...(kind === "smash" && time !== undefined && { time }) }
  );
}

/** Une place libre, en mètres ; `out` : de combien elle peut dépasser du terrain */
const readPlace = (from: Raw, out = 0): Place => ({
  x: number(from["x"], -out, FIELD + out),
  z: number(from["z"], -out, FIELD + out),
  ...some(from, "level", readLevel),
});

const readWall = (value: unknown): Wall =>
  typeof value === "string"
    ? oneOf(JOINTS, value)
    : listOf(value, FIELD, (cut): Cut => ({
        ...{ at: whole(cut["at"], 0, FIELD), kind: oneOf(JOINTS, cut["kind"]) },
        ...some(cut, "long", (long) => whole(long, 1, FIELD)),
      }));

const readWalls = (value: unknown): NonNullable<Hall["walls"]> => {
  const from = objectOf(value);
  return Object.assign(
    {},
    ...SIDES.map((side) => some(from, side, readWall)),
  ) as NonNullable<Hall["walls"]>;
};

/** Les finitions inconnues s'en vont ; sans aucune, il ne reste que l'habillage */
function readFinish(value: unknown): Hall["finish"] {
  const from = objectOf(value);
  const known = PARTS.filter((part) => has(FINISHES[part], from[part]));
  return known.length > 0
    ? Object.fromEntries(known.map((part) => [part, from[part]]))
    : undefined;
}

function readHall(from: Raw): Hall {
  const hall: Hall = {
    ...readRect(from),
    ...some(from, "level", readLevel),
    ...some(from, "tall", (tall) => oneOf([1, 2] as const, tall)),
    dress: has(DRESSES, from["dress"]) ? from["dress"] : "saloon",
    ...some(from, "finish", readFinish),
    ...some(from, "walls", readWalls),
    ...some(from, "upper", readWalls),
    ...some(from, "top", (top) => oneOf(TOPS, top)),
    ...some(from, "rim", (rim) => oneOf(BRINKS, rim)),
    ...some(from, "front", readSide),
  };
  return fits({}, hall) ? hall : refuse();
}

/** Un bord inconnu s'en va : ce côté retrouve sa clôture */
function readEdges(value: unknown): Blueprint["edges"] {
  const from = objectOf(value);
  const known = SIDES.filter((side) => RIMS.includes(from[side] as Rim));
  return known.length > 0
    ? Object.fromEntries(known.map((side) => [side, from[side]]))
    : undefined;
}

/** Un morceau de terrain : une case suffit */
const readPatch = ({ x, z, w, d }: Raw): Rect => ({
  ...{ x: whole(x, 0, FIELD), z: whole(z, 0, FIELD) },
  ...{ w: whole(w, 1, FIELD), d: whole(d, 1, FIELD) },
});
const readMound = (from: Raw): Mound => ({
  ...readPatch(from),
  high: oneOf(HIGHS, from["high"]),
});
const readRamp = (from: Raw): Ramp => ({
  ...readPatch(from),
  to: readSide(from["to"]),
});
const readPool = (from: Raw): Pool => ({
  ...readPatch(from),
  ...some(from, "deep", (deep) => oneOf([true] as const, deep)),
});
const readFence = ({ x, z, along, long }: Raw): Fence => ({
  ...{ x: whole(x, 0, FIELD), z: whole(z, 0, FIELD) },
  along: oneOf(["x", "z"] as const, along),
  long: whole(long, 1, FIELD),
});

/** Un masque de cases (mask.ts) ; abîmé ou vide, il s'en va */
const readMask =
  (size: number, most: number) =>
  (value: unknown): string | undefined =>
    typeof value === "string" &&
    unpacked(value, size, most).some((cell) => cell > 0)
      ? value
      : undefined;

/** Le terrain, sans vérifier qu'il laisse leur place aux salles */
function readLand(from: Raw, { w, d }: Rect): Partial<Blueprint> {
  return {
    ...some(from, "mounds", (all) => listOf(all, MOST_LAND.mound, readMound)),
    ...some(from, "ramps", (all) => listOf(all, MOST_LAND.ramp, readRamp)),
    ...some(from, "soft", readMask(w * d, 1)),
    ...some(from, "pools", (all) => listOf(all, MOST_LAND.pool, readPool)),
    ...some(from, "paint", readMask(w * d, ERAS.length)),
    ...some(from, "grass", readMask(w * d, 1)),
    ...some(from, "fences", (all) => listOf(all, MOST_LAND.fence, readFence)),
  };
}

/** Remis à plat s'il traverse une salle ; refusé si un bâtiment y perd son plateau */
function settled(plan: Blueprint): Blueprint {
  if (conflictOf(plan) === null) {
    return plan;
  }
  const flat: Blueprint = { ...plan };
  for (const part of ["mounds", "ramps", "soft", "pools"] as const) {
    delete (flat as { -readonly [K in keyof Blueprint]: Blueprint[K] })[part];
  }
  return conflictOf(flat) === null ? flat : refuse();
}

/** Un bâtiment qu'on ne connaît pas s'en va */
function readHouse(from: Raw): House | null {
  const spec = typeof from["id"] === "string" ? houseOf(from["id"]) : undefined;
  return spec
    ? {
        ...{ id: spec.id, x: whole(from["x"], 0, FIELD) },
        z: whole(from["z"], 0, FIELD),
        // (au sol, ou sur un plateau d'un étage)
        ...some(from, "level", (level) => whole(level, 0, 1)),
        ...some(from, "turn", (turn) => oneOf([1, 2, 3] as const, turn)),
      }
    : null;
}

function readFlight(from: Raw): Flight {
  const flight: Flight = {
    x: whole(from["x"], 0, FIELD),
    z: whole(from["z"], 0, FIELD),
    ...some(from, "level", readLevel),
    to: readSide(from["to"]),
  };
  const { level } = flight;
  return fits({}, { ...flightRect(flight), level, tall: 2 })
    ? flight
    : refuse();
}

function readThing(from: Raw): Thing | null {
  const id = String(from["piece"]);
  const piece = extraIn(id)
    ? id
    : PIECES.find((one) => one === (RENAMED[id] ?? id));
  return piece === undefined
    ? null
    : {
        ...{ piece, ...readPlace(from) },
        ...some(from, "y", (y) => number(y, -TALL, TALL)),
        ...some(from, "turn", (turn) => number(turn, -1e6, 1e6)),
        ...some(from, "scale", (scale) => number(scale, 0.05, TALL)),
        ...some(from, "circuit", (id) => oneOf([0, 1, 2, 3] as const, id)),
        ...(isPlacard({ piece }) &&
          some(from, "text", (text) => cleanText(text) || undefined)),
      };
}

function readSign(from: Raw): Sign | null {
  const { image, y, to, wide, high } = from;
  return typeof image === "string" && hasSign(image)
    ? {
        // (accrochée au mur, elle peut dépasser un peu du terrain)
        ...{ image, ...readPlace(from, NEAR), to: readSide(to) },
        y: number(y, -TALL, TALL),
        ...{ wide: number(wide, 0.05, TALL), high: number(high, 0.05, TALL) },
      }
    : null;
}

const GADGETS: readonly GadgetKind[] = [...SWITCHES, ...MACHINES, ...EYES];
/** Un numéro de mécanisme : il ne sert qu'une fois, et un jour il y en a de grands */
const readId = (value: unknown) => whole(value, 0, 1e9);

/** Le défi et ses marques : elles ne servent à rien sans lui */
function readTry(from: Raw): Pick<Blueprint, "quest" | "marks"> {
  const { quest } = some(from, "quest", readQuest);
  return quest
    ? {
        quest,
        ...(isMarked(quest.kind) &&
          some(from, "marks", (all) =>
            listOf(all, POINTS.mark.most, (one) => readPlace(one)),
          )),
      }
    : {};
}

/** Un mécanisme d'une sorte inconnue s'en va, et ses fils avec */
function readGadget(from: Raw): Gadget | null {
  const kind = GADGETS.find((one) => one === from["kind"]);
  if (!kind) {
    return null;
  }
  const spot = (one: Raw) => ({
    ...readPlace(one),
    ...some(one, "to", readSide),
  });
  return {
    ...{ id: readId(from["id"]), kind, ...spot(from) },
    // (sans arrivée, il ne mènerait nulle part)
    ...(isSent(kind) ? { end: spot(objectOf(from["end"])) } : {}),
  };
}

const readWire = ({ from, to, lamps }: Raw): Wire | null =>
  to !== undefined
    ? { from: readId(from), to: readId(to) }
    : lamps === 1 || lamps === 2 || lamps === 3
      ? { from: readId(from), lamps }
      : null;

/** Ses mécanismes et leurs fils ; un fil dont il manque un bout s'en va */
function readWorks(
  from: Raw,
  things: readonly Thing[] | undefined,
): Pick<Blueprint, "gadgets" | "wires"> {
  const { gadgets } = some(from, "gadgets", (all) =>
    apart(listOf(all, MOST_WORKS.gadgets, readGadget), ({ id }) => id).filter(
      // (une seule tourelle, un seul lustre et un seul plafond piégé : les premiers)
      ({ kind }, at, read) =>
        !isUnique(kind) || read.findIndex((one) => one.kind === kind) === at,
    ),
  );
  const { wires } = some(from, "wires", (all) =>
    listOf(all, MOST_WORKS.wires, readWire),
  );
  return {
    ...(gadgets && { gadgets }),
    ...(wires && { wires: soundWires({ gadgets, things, wires }) }),
  };
}

/** Un meuble qui a changé de nom */
const RENAMED: Readonly<Record<string, string>> = {
  pasteques: "etal-primeurs",
};

/** Avant, ce qui se casse avait sa propre liste */
function readProp(from: Raw): Thing | null {
  const { kind, x, y, z, size } = from;
  if (!has(KINDS, kind)) {
    return null;
  }
  const [a, b, c] = Array.isArray(size) ? (size as unknown[]) : [];
  const long = (value: unknown) => number(value, 0.01, TALL);
  return thingFrom({
    kind: kind as PropKind,
    ...{ x: number(x, 0, FIELD), y: number(y, -TALL, TALL) },
    ...{ z: number(z, 0, FIELD), size: [long(a), long(b), long(c)] },
    ...some(from, "turn", (turn) => number(turn, -1e3, 1e3)),
  });
}

/** Ses objets, ceux qui se cassent compris ; pas plus de figurants qu'il n'en faut */
function thingsOf({ things, props }: Raw): readonly Thing[] | undefined {
  return things === undefined && props === undefined
    ? undefined
    : thinned([
        ...listOf(things ?? [], MOST.things, readThing),
        ...listOf(props ?? [], MOST.things, readProp),
      ]).slice(0, MOST.things);
}

/**
 * Une carte enregistrée ou reçue, vérifiée et recopiée ; nulle si elle est abîmée ou
 * trop grande. Ce qu'on ne connaît pas s'en va sans la refuser.
 */
export function readBlueprint(value: unknown): Blueprint | null {
  try {
    const from = objectOf(value);
    const { version, name, halls, spawns, arms } = from;
    const named =
      typeof name === "string" &&
      name.trim() !== "" &&
      name.length <= LONGEST_MAP_NAME;
    if (version !== 1 || !named) {
      return null;
    }
    const rooms = listOf(halls, MOST.halls, readHall);
    if (rooms.some((hall, k) => isTaken(rooms.slice(0, k), hall))) {
      return null;
    }
    const site = some(from, "ground", (ground) => {
      const rect = readRect(objectOf(ground));
      return fits({}, rect) ? rect : refuse();
    });
    const things = thingsOf(from);
    const built = some(from, "houses", (all) =>
      listOf(all, MOST.houses, readHouse),
    );
    // (un bâtiment tient sur le terrain, et sur rien d'autre)
    const taken: Volume[] = [...rooms];
    for (const volume of (built.houses ?? []).map(houseVolume)) {
      if (!site.ground || !fits(site, volume) || isTaken(taken, volume)) {
        return null;
      }
      taken.push(volume);
    }
    return settled({
      ...{ version, name },
      ...site,
      ...some(from, "edges", readEdges),
      ...(site.ground ? readLand(from, site.ground) : {}),
      halls: rooms,
      ...built,
      ...some(from, "flights", (all) => listOf(all, MOST.flights, readFlight)),
      ...(things && { things }),
      ...some(from, "signs", (all) => listOf(all, MOST.signs, readSign)),
      spawns: listOf(spawns, MOST.spawns, (one) => readPlace(one)),
      arms: listOf(arms, MOST.arms, (one) => ({
        ...readPlace(one),
        slot: oneOf([2, 3, 4, 5] as const, one["slot"]),
      })),
      ...some(from, "kits", (all) =>
        listOf(all, MOST.kits, (one) => ({
          ...readPlace(one),
          gives: oneOf(["health", "armor"] as const, one["gives"]),
        })),
      ),
      ...some(from, "areas", (all) =>
        apart(
          listOf(all, POINTS.area.most, (one) => ({
            ...readPlace(one),
            rank: oneOf([0, 1, 2] as const, one["rank"]),
          })),
          ({ rank }) => rank,
        ),
      ),
      ...some(from, "bases", (all) =>
        apart(
          listOf(all, POINTS.base.most, (one) => ({
            ...readPlace(one),
            camp: oneOf([0, 1] as const, one["camp"]),
          })),
          ({ camp }) => camp,
        ),
      ),
      ...some(from, "gates", (all) =>
        listOf(all, POINTS.gate.most, (one) => readPlace(one)),
      ),
      ...readTry(from),
      ...readWorks(from, things),
      ...some(from, "mood", readMood),
    });
  } catch (error) {
    if (error instanceof Unreadable) {
      return null;
    }
    throw error;
  }
}
