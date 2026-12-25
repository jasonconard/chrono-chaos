import type { Block } from "../sim/room";
import type { PropSpot } from "../sim/props";
import {
  type Blueprint,
  type House,
  type Rect,
  type Thing,
  type Where,
  flightRect,
} from "./blueprint";
import { bearerOf, joined, mixed, moved, round, sift } from "./contents";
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

/** Pourquoi un bâtiment ne tient pas là ; `ground` : ni à l'étage, ni sans terrain ; `most` : trop */
export type HouseRefusal = "outside" | "occupied" | "ground" | "most";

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
 * place libre. S'il ne tient nulle part, il reste sous le doigt, avec la raison. `own` :
 * son rang, quand il est déjà dans la carte.
 */
export function settleHouse(
  { plan }: Lattice,
  id: string,
  at: Where,
  turn: 0 | 1 | 2 | 3,
  own?: number,
): { readonly house: House; readonly refused: HouseRefusal | null } {
  const put = (x: number, z: number): House => ({
    ...{ id, x, z },
    ...(turn ? { turn } : {}),
  });
  const { w, d } = houseRect(put(0, 0));
  const [x, z] = [Math.round(at.x - w / 2), Math.round(at.z - d / 2)];
  const others = (plan.houses ?? []).filter((_, k) => k !== own);
  const refuse = (refused: HouseRefusal) => ({ house: put(x, z), refused });
  if (!plan.ground || at.level !== 0) {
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
  for (const [dx, dz] of AROUND) {
    const house = put(x + dx, z + dz);
    if (isOn(house) && !isTaken(taken, houseSpace(house))) {
      return { house, refused: null };
    }
  }
  return refuse(isOn(put(x, z)) ? "occupied" : "outside");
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

/** Pose ce bâtiment, avec ses meubles et ses choses à casser */
export function addHouse(plan: Blueprint, house: House): Blueprint {
  const { things, props } = housed(house);
  return received(plan, house, { spawns: [], arms: [], things, props });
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
  const { things, props, signs, ...stamp } = lifted(plan, at).stamp;
  const { w, d, halls } = stamp;
  return received(
    plan,
    to,
    brought(
      { ...{ things, props, signs }, ...{ w, d, halls, spawns: [], arms: [] } },
      plan.houses![at]!,
      to,
    ),
  );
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
  const hangs = (sign: Parameters<typeof bearerOf>[1], up: number) =>
    bearerOf(lattice, sign, up) === houseHome(at);
  const { x, z, w, d } = rect;
  return {
    stamp: {
      ...moved(sift(plan, mine, hangs), (i, j) => [i - x, j - z], -level),
      ...{ halls: [], w, d },
    },
    rest: {
      ...plan,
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
function brought(stamp: Stamp, from: House, to: House) {
  let now = stamp;
  for (let k = from.turn ?? 0; k % 4 !== (to.turn ?? 0); k++) {
    now = turned(now);
  }
  return moved(now, (x, z) => [x + to.x, z + to.z], to.level ?? 0);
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
  const { things = [], props = [] } = plan;
  const under = (level: number, spot: Pick<Where, "x" | "z">) =>
    level === base && covers(rect, spot);
  if (
    !things.some((one) => under(one.level ?? 0, one)) &&
    !props.some((one) => covers(rect, one))
  ) {
    return plan;
  }
  const solids = [...blocks.map(boxOf), ...furniture.flatMap(solidsOf)];
  const isFree = (box: Box) => !solids.some((one) => overlaps(one, box));
  const raised = <T extends Thing | PropSpot>(one: T): T => {
    const up = stepIn(house, base, one.x, one.z) ?? 0;
    return up ? { ...one, y: round((one.y ?? 0) + up) } : one;
  };
  const [gone, broken] = [new Set<number>(), new Set<number>()];
  const ready = things.map((one, k) => {
    if (!under(one.level ?? 0, one)) {
      return one;
    }
    const next = raised(one);
    const { box } = objectOf(one.piece) ?? {};
    if (box && !isFree(placed(box, next))) {
      const riders = ridersOf(plan, k);
      [k, ...riders.things].forEach((at) => gone.add(at));
      riders.props.forEach((at) => broken.add(at));
    }
    return next;
  });
  const left = props.map((one, k) => {
    if (!covers(rect, one)) {
      return one;
    }
    const next = raised(one);
    const [a, b, c] = next.size.map((size) => size / 2) as [
      number,
      number,
      number,
    ];
    const { x, y, z } = next;
    if (!isFree([x - a, y - b, z - c, x + a, y + b, z + c])) {
      broken.add(k);
    }
    return next;
  });
  return {
    ...plan,
    ...(plan.things && { things: ready.filter((_, k) => !gone.has(k)) }),
    ...(plan.props && { props: left.filter((_, k) => !broken.has(k)) }),
  };
}
