import type { Block } from "../sim/room";
import {
  type Blueprint,
  type House,
  type Rect,
  STOREY,
  type Thing,
  type Where,
  flightRect,
} from "./blueprint";
import { type Carried, carriedTo, doubled, dropped, parted } from "./carried";
import { conflictOf } from "./conflicts";
import {
  type Contents,
  type Hanging,
  bearerOf,
  joined,
  mixed,
  moved,
  round,
  sift,
} from "./contents";
import { atop } from "./earth";
import {
  MOST_HOUSES,
  houseOf,
  houseRect,
  houseSpace,
  houseVolume,
  housed,
  stepIn,
} from "./house-list";
import { Lattice, houseHome, inside } from "./lattice";
import { objectOf } from "./objects";
import { isUpper } from "./relief";
import { MOST_THINGS } from "./settle-thing";
import type { Box } from "./shapes";
import { landing } from "./stairs";
import {
  type Stamp,
  type Volume,
  fits,
  isTaken,
  turned,
  volumesOf,
} from "./stamp";
import { overlaps, placed, solidsOf } from "./thing-box";
import { ridersOf } from "./things";

/**
 * Pourquoi un bâtiment ne tient pas là ; `ground` : ni à l'étage, ni sans terrain ;
 * `uneven` : le sol n'est pas plat ; `most` : trop
 */
export type HouseRefusal =
  "outside" | "occupied" | "ground" | "uneven" | "most";

/** Jusqu'où il se décale pour trouver une place libre (cases) */
const REACH = 2;
/** Les décalages essayés, du plus petit au plus grand */
const AROUND = Array.from({ length: (2 * REACH + 1) ** 2 }, (_, k) => [
  (k % (2 * REACH + 1)) - REACH,
  Math.floor(k / (2 * REACH + 1)) - REACH,
]).sort(([a, b], [c, d]) => Math.hypot(a!, b!) - Math.hypot(c!, d!)) as [
  number,
  number,
][];

/**
 * Où ce bâtiment se pose : son milieu sous le doigt, ou à deux cases au plus s'il y a une
 * place libre ; au premier sur un plateau d'un étage. S'il ne tient nulle part, il reste
 * sous le doigt, avec la raison. `own` : son rang, quand il est déjà dans la carte.
 */
export function settleHouse(
  lattice: Lattice,
  id: string,
  at: Where,
  turn: 0 | 1 | 2 | 3,
  own?: number,
): { readonly house: House; readonly refused: HouseRefusal | null } {
  const { plan, relief } = lattice;
  const { w, d } = houseRect({ id, x: 0, z: 0, ...(turn ? { turn } : {}) });
  /** Au premier s'il n'est que sur un plateau d'un étage */
  const put = (x: number, z: number): House => ({
    ...{ id, x, z },
    ...(turn ? { turn } : {}),
    ...(!relief.flat && relief.range(x, z, x + w, z + d)[0] === STOREY
      ? { level: 1 }
      : {}),
  });
  const [x, z] = [Math.round(at.x - w / 2), Math.round(at.z - d / 2)];
  const others = (plan.houses ?? []).filter((_, k) => k !== own);
  const refuse = (refused: HouseRefusal) => ({ house: put(x, z), refused });
  const { level } = atop(lattice, at);
  const bare = isUpper(relief, Math.floor(at.x), Math.floor(at.z));
  if (!plan.ground || (level !== 0 && (level !== 1 || !bare))) {
    return refuse("ground");
  }
  // (ses meubles comptent dans la carte)
  const { length: more } = own === undefined ? houseOf(id)!.things : [];
  if (
    others.length >= MOST_HOUSES ||
    (plan.things?.length ?? 0) + more > MOST_THINGS
  ) {
    return refuse("most");
  }
  const taken = [...volumesOf({ ...plan, houses: others }), ...stairsOf(plan)];
  const isOn = (one: House) => fits(plan, houseVolume(one));
  const isEven = (one: House) =>
    conflictOf({ ...plan, halls: [], flights: [], houses: [one] }) === null;
  for (const [dx, dz] of AROUND) {
    const house = put(x + dx, z + dz);
    if (isOn(house) && isEven(house) && !isTaken(taken, houseSpace(house))) {
      return { house, refused: null };
    }
  }
  const last = put(x, z);
  return refuse(!isOn(last) ? "outside" : isEven(last) ? "occupied" : "uneven");
}

/** Les escaliers de la carte, et les cases où l'on y entre et en sort */
const stairsOf = ({ flights = [] }: Blueprint): Volume[] =>
  flights.flatMap((flight) => {
    const { level = 0 } = flight;
    return [
      { ...flightRect(flight), level, tall: 2 },
      { ...landing(flight, false), level },
      { ...landing(flight, true), level: level + 1 },
    ];
  });

/** Pose ce bâtiment, avec ses meubles et ce qui est dessus */
export function addHouse(plan: Blueprint, house: House): Blueprint {
  const { things } = housed(house);
  return received(plan, house, { spawns: [], arms: [], things });
}

/** Le met à cette place, dans ce sens ; tout ce qu'il contient le suit */
export function moveHouse(plan: Blueprint, at: number, to: House): Blueprint {
  const { stamp, rest } = lifted(plan, at);
  const next = received(rest, to, brought(stamp, plan.houses![at]!, to));
  // (il garde son rang)
  const houses = plan.houses!.map((one, k) => (k === at ? to : one));
  return { ...next, houses };
}

/** Un autre, avec les mêmes meubles aux mêmes places ; les points de jeu ne se copient pas */
export function copyHouse(plan: Blueprint, at: number, to: House): Blueprint {
  const from = plan.houses![at]!;
  const { x, z } = houseRect(from);
  const { things, signs, ...stamp } = lifted(plan, at).stamp;
  const { w, d, halls, gadgets, away } = stamp;
  const twin = doubled(
    plan,
    {
      ...{ things, signs, gadgets, away },
      ...{ w, d, halls, spawns: [], arms: [] },
    },
    { x, z, level: from.level ?? 0 },
  );
  return received(plan, to, brought(twin, from, to));
}

/** Le retire, avec tout ce qu'il contient */
export const removeHouse = (plan: Blueprint, at: number): Blueprint =>
  lifted(plan, at).rest;

/** Ce qu'il contient, compté depuis son coin, et la carte sans lui */
function lifted(
  plan: Blueprint,
  at: number,
): { readonly stamp: Stamp; readonly rest: Blueprint } {
  const house = plan.houses![at]!;
  const { level, tall, ...rect } = houseSpace(house);
  const lattice = new Lattice(plan);
  // (ce qui est sur son toit est à lui)
  const mine = (spot: Where) =>
    spot.level >= level && spot.level < level + tall && covers(rect, spot);
  const hangs = (sign: Hanging, up: number) =>
    bearerOf(lattice, sign, up) === houseHome(at);
  const works = parted(plan, { mine, hangs });
  const { x, z, w, d } = rect;
  return {
    stamp: {
      ...moved(sift(plan, mine, hangs), (i, j) => [i - x, j - z], -level),
      ...carriedTo(works.own, (i, j) => [i - x, j - z], -level),
      ...{ halls: [], w, d },
    },
    rest: {
      ...{ ...plan, ...works.rest },
      ...sift(
        plan,
        (spot) => !mine(spot),
        (sign, up) => !hangs(sign, up),
      ),
      houses: plan.houses!.filter((_, k) => k !== at),
    },
  };
}

const covers = (rect: Rect, { x, z }: Pick<Where, "x" | "z">): boolean =>
  inside({ x: Math.floor(x), z: Math.floor(z), w: 1, d: 1 }, rect);

/** Ce contenu, tourné et posé comme son bâtiment */
function brought(
  stamp: Stamp,
  from: House,
  to: House,
): Contents & Carried & Pick<Blueprint, "wires"> {
  let now = stamp;
  for (let k = from.turn ?? 0; k % 4 !== (to.turn ?? 0); k++) {
    now = turned(now);
  }
  const way = (x: number, z: number) => [x + to.x, z + to.z] as const;
  return {
    ...moved(now, way, to.level ?? 0),
    ...carriedTo(now, way, to.level ?? 0),
    wires: now.wires,
  };
}

/** La carte avec ce bâtiment et ce contenu ; ce qui était là lui laisse la place */
function received(
  plan: Blueprint,
  house: House,
  contents: ReturnType<typeof brought>,
): Blueprint {
  const cleared = makeRoom(plan, house, contents.things ?? []);
  return {
    ...cleared,
    ...mixed(cleared, contents),
    ...dropped(cleared, contents),
    houses: joined(plan.houses, [house]),
  };
}

const boxOf = ({ min, max }: Block): Box => [...min, ...max];

/**
 * Le terrain où se pose ce bâtiment : ce qui serait dans un mur ou dans un de ses meubles
 * s'en va, avec ce qui est dessus ; le reste monte sur le plancher.
 */
function makeRoom(
  plan: Blueprint,
  house: House,
  furniture: readonly Thing[],
): Blueprint {
  const { rect, blocks } = housed(house);
  const base = house.level ?? 0;
  const { things = [] } = plan;
  const under = (level: number, spot: Pick<Where, "x" | "z">) =>
    level === base && covers(rect, spot);
  if (!things.some((one) => under(one.level ?? 0, one))) {
    return plan;
  }
  const solids = [...blocks.map(boxOf), ...furniture.flatMap(solidsOf)];
  const isFree = (box: Box) => !solids.some((one) => overlaps(one, box));
  const raised = (one: Thing): Thing => {
    const up = stepIn(house, base, one.x, one.z) ?? 0;
    return up ? { ...one, y: round((one.y ?? 0) + up) } : one;
  };
  const gone = new Set<number>();
  const ready = things.map((one, k) => {
    if (!under(one.level ?? 0, one)) {
      return one;
    }
    const next = raised(one);
    const { box } = objectOf(one.piece) ?? {};
    if (box && !isFree(placed(box, next))) {
      [k, ...ridersOf(plan, k)].forEach((at) => gone.add(at));
    }
    return next;
  });
  return {
    ...plan,
    things: ready.filter((_, k) => !gone.has(k)),
  };
}
