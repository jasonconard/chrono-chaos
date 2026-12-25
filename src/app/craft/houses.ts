import {
  type Blueprint,
  type House,
  type Where,
  flightRect,
} from "./blueprint";
import { bearerOf, homeOf, mixed, moved, sift } from "./contents";
import { houseOf, houseRect, houseVolume } from "./house-list";
import { Lattice, crosses, houseHome } from "./lattice";
import { type Stamp, fits, isTaken, turned, volumesOf } from "./stamp";

export type HouseRefusal = "outside" | "occupied" | "ground" | "most";

/** Le plus de bâtiments sur une carte (read.ts) */
const MOST = 24;
/** Jusqu'où l'aimant cherche autour du doigt (cases) */
const REACH = 2;

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

/** `at` : le coin nord-ouest qu'on voudrait ; `own` : son rang, si on le déplace */
export function settleHouse(
  { plan }: Lattice,
  id: string,
  at: Where,
  turn: 0 | 1 | 2 | 3,
  own?: number,
): { readonly house: House; readonly refused: HouseRefusal | null } {
  const spin = turn ? { turn } : {};
  const { w, d } = houseRect({ id, x: 0, z: 0, ...spin });
  const { ground, houses = [], flights = [] } = plan;
  const put = (x: number, z: number): House => ({ id, x, z, ...spin });
  const wanted = put(Math.round(at.x), Math.round(at.z));
  if (!ground || at.level !== 0) {
    return { house: wanted, refused: "ground" };
  }
  if (own === undefined && houses.length >= MOST) {
    return { house: wanted, refused: "most" };
  }
  if (w > ground.w || d > ground.d) {
    return { house: wanted, refused: "outside" };
  }
  const x = clamp(wanted.x, ground.x, ground.x + ground.w - w);
  const z = clamp(wanted.z, ground.z, ground.z + ground.d - d);
  const taken = volumesOf({
    ...{ halls: plan.halls, houses: houses.filter((_, k) => k !== own) },
  });
  const free = (house: House): boolean =>
    fits(plan, houseVolume(house)) &&
    !isTaken(taken, houseVolume(house)) &&
    !flights.some((one) => crosses(flightRect(one), houseRect(house)));
  const wide = 2 * REACH + 1;
  const [best] = Array.from({ length: wide ** 2 }, (_, k) => [
    (k % wide) - REACH,
    Math.floor(k / wide) - REACH,
  ])
    .sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
    .map(([dx, dz]) => put(x + dx!, z + dz!))
    .filter(free);
  return { house: best ?? put(x, z), refused: best ? null : "occupied" };
}

/** Ce qui est dedans, décollé et dans le sens d'origine du bâtiment */
type Load = Omit<Stamp, "halls" | "flights">;

function loadOf(plan: Blueprint, at: number): Load {
  const lattice = new Lattice(plan);
  const house = plan.houses![at]!;
  const { x, z, w, d } = houseRect(house);
  const own = houseHome(at);
  const load = moved(
    sift(
      plan,
      (spot) => homeOf(lattice, spot) === own,
      (sign, level) => bearerOf(lattice, sign, level) === own,
    ),
    (i, j) => [i - x, j - z],
    0,
  );
  return spun({ ...load, w, d }, 4 - (house.turn ?? 0));
}

function spun(load: Load, turns: number): Load {
  let stamp: Stamp = { ...load, halls: [] };
  for (let k = 0; k < turns % 4; k++) {
    stamp = turned(stamp);
  }
  return stamp;
}

/** Pose le bâtiment et ce qu'il contient */
function landed(plan: Blueprint, house: House, load: Load): Blueprint {
  const { x, z, turn = 0 } = house;
  const back = moved(spun(load, turn), (i, j) => [i + x, j + z], 0);
  return {
    ...{ ...plan, ...mixed(plan, back) },
    houses: [...(plan.houses ?? []), house],
  };
}

export function addHouse(plan: Blueprint, house: House): Blueprint {
  const { things, signs, props, w, d } = houseOf(house.id)!;
  const load = { things, signs, props, spawns: [], arms: [], w, d };
  return landed(plan, house, load);
}

export function moveHouse(plan: Blueprint, at: number, to: House): Blueprint {
  const next = landed(removeHouse(plan, at), to, loadOf(plan, at));
  const houses = next.houses!.slice(0, -1);
  houses.splice(at, 0, to);
  return { ...next, houses };
}

export function copyHouse(plan: Blueprint, at: number, to: House): Blueprint {
  // (il n'y a qu'une zone A, et une base par camp)
  const load = { ...loadOf(plan, at), areas: undefined, bases: undefined };
  return landed(plan, to, load);
}

export function removeHouse(plan: Blueprint, at: number): Blueprint {
  const lattice = new Lattice(plan);
  const own = houseHome(at);
  return {
    ...plan,
    ...sift(
      plan,
      (spot) => homeOf(lattice, spot) !== own,
      (sign, level) => bearerOf(lattice, sign, level) !== own,
    ),
    houses: plan.houses!.filter((_, k) => k !== at),
  };
}
