import {
  type Blueprint,
  FIELD,
  type Hall,
  LEVELS,
  type Pick,
  type Rect,
  SIDES,
  type Where,
  flightRect,
} from "./blueprint";
import {
  type Carried,
  NEXT,
  carriedTo,
  dropped,
  numbered,
  ownerOf,
  parted,
} from "./carried";
import { conflictOf } from "./conflicts";
import {
  type Loose,
  joined,
  levelled,
  mixed,
  moved,
  sift,
  sorted,
} from "./contents";
import { houseSpace } from "./house-list";
import { Lattice, crosses, each, inside, sizeOf } from "./lattice";
import { fallen, holds, openRoofs, stands } from "./stairs";

/** Des salles et leur contenu, décollés : coin nord-ouest en 0, 0, étage le plus bas à 0 */
export interface Stamp
  extends
    Omit<Blueprint, "version" | "name" | "ground" | "edges" | "houses">,
    Carried {
  readonly w: number;
  readonly d: number;
  /**
   * Ce que la carte perd avec elles (l'escalier qui y montait, une arme sur la terrasse
   * d'à côté), resté à sa place dans la carte : les reposer le rend, s'il tient encore.
   */
  readonly orphans?: Loose;
}

/** `uneven` : le terrain n'est pas plat dessous, ou une fosse est trop près */
export type Refusal = "outside" | "occupied" | "stairs" | "uneven";
export type Outcome =
  | { readonly plan: Blueprint; readonly picked: Pick }
  | { readonly refused: Refusal };

/** Décolle une salle avec tout ce qu'elle contient, ou un escalier seul */
export function lift(
  plan: Blueprint,
  { kind, at }: Pick,
): { stamp: Stamp; rest: Blueprint; at: Where } {
  if (kind === "flight") {
    const flight = plan.flights![at]!;
    const { x, z, level = 0, to } = flight;
    const { w, d } = flightRect(flight);
    return {
      stamp: {
        ...{ halls: [], spawns: [], arms: [], w, d },
        flights: [{ x: 0, z: 0, to }],
      },
      rest: { ...plan, flights: plan.flights!.filter((one) => one !== flight) },
      at: { x, z, level },
    };
  }
  const before = new Lattice(plan);
  const { x, z, w, d, level } = before.halls[at]!;
  const owner = ownerOf(before, at);
  const { mine, hangs } = owner;
  const [flights, others] = split(plan.flights, (flight) => {
    let all = true;
    each(flightRect(flight), (i, j) => {
      all &&= mine({ x: i, z: j, level: flight.level ?? 0 });
    });
    return all;
  });
  const works = parted(plan, owner);
  const bare: Blueprint = {
    ...{ ...plan, ...works.rest },
    ...sift(
      plan,
      (spot) => !mine(spot),
      (sign, up) => !hangs(sign, up),
    ),
    halls: plan.halls.filter((_, k) => k !== at),
    flights: others,
  };
  const after = new Lattice(bare);
  const lost = fallen(before, after);
  const [kept, floating] = sorted(before, after);
  return {
    stamp: {
      ...moved(sift(plan, mine, hangs), (i, j) => [i - x, j - z], -level),
      ...carriedTo(works.own, (i, j) => [i - x, j - z], -level),
      halls: [{ ...plan.halls[at]!, x: 0, z: 0, ...levelled(0) }],
      flights: flights?.map((one) => shifted(one, -x, -z, -level)),
      ...{ w, d },
      orphans: { ...floating, flights: lost },
    },
    rest: {
      ...{ ...bare, ...kept },
      flights: others?.filter((one) => !lost.includes(one)),
    },
    at: { x, z, level },
  };
}

function split<T>(
  list: readonly T[] | undefined,
  first: (one: T) => boolean,
): [readonly T[] | undefined, readonly T[] | undefined] {
  return [list?.filter(first), list?.filter((one) => !first(one))];
}

const shifted = <T extends { x: number; z: number; level?: number }>(
  one: T,
  dx: number,
  dz: number,
  up: number,
): T => ({
  ...{ ...one, x: one.x + dx, z: one.z + dz },
  ...levelled((one.level ?? 0) + up),
});

/** Le même côté après un quart de tour ; l'est et l'ouest se lisent alors à l'envers */
function spun(walls: Hall["walls"], long: number): Hall["walls"] {
  return (
    walls &&
    Object.fromEntries(
      SIDES.filter((side) => walls[side] !== undefined).map((side) => {
        const wall = walls[side]!;
        const flips = side === "e" || side === "w";
        return [
          NEXT[side],
          flips && typeof wall !== "string"
            ? wall
                .map((cut) => ({ ...cut, at: long - cut.at - sizeOf(cut) }))
                .reverse()
            : wall,
        ];
      }),
    )
  );
}

/** Un quart de tour, dans le sens des aiguilles */
export function turned(stamp: Stamp): Stamp {
  const { w, d, halls, flights } = stamp;
  const { things, signs, ...more } = moved(stamp, (x, z) => [d - z, x], 0);
  return {
    ...{ ...stamp, ...more, w: d, d: w },
    ...carriedTo(stamp, (x, z) => [d - z, x], 0, true),
    halls: halls.map((hall) => ({
      ...{ ...hall, x: d - hall.z - hall.d, z: hall.x, w: hall.d, d: hall.w },
      walls: spun(hall.walls, hall.d),
      upper: spun(hall.upper, hall.d),
      front: hall.front && NEXT[hall.front],
    })),
    flights: flights?.map((flight) => ({
      ...flight,
      ...{ x: d - flight.z - flightRect(flight).d, z: flight.x },
      to: NEXT[flight.to],
    })),
    // (les objets comptent leurs degrés dans l'autre sens)
    things: things?.map((thing) => ({
      ...thing,
      turn: ((thing.turn ?? 0) + 270) % 360 || undefined,
    })),
    signs: signs?.map((sign) => ({ ...sign, to: NEXT[sign.to] })),
  };
}

/** Pose des salles, ou un escalier, dans la carte */
export function place(plan: Blueprint, own: Stamp, at: Where): Outcome {
  const stamp = numbered(plan, own);
  const { x, z, level } = at;
  const halls = stamp.halls.map((one) => shifted(one, x, z, level));
  const flights = stamp.flights?.map((one) => shifted(one, x, z, level)) ?? [];
  const climbs = flights.map((one) => ({
    ...{ ...flightRect(one), level: one.level, tall: 2 },
  }));
  if (![...halls, ...climbs].every((one) => fits(plan, one))) {
    return { refused: "outside" };
  }
  const homes = (plan.houses ?? []).map(houseSpace);
  if (
    halls.some((one) => isTaken(volumesOf(plan), one)) ||
    climbs.some((one) => isTaken(homes, one))
  ) {
    return { refused: "occupied" };
  }
  if (sinks(plan, { halls, flights })) {
    return { refused: "uneven" };
  }
  let next: Blueprint = {
    ...plan,
    ...mixed(
      plan,
      moved(stamp, (i, j) => [i + x, j + z], level),
    ),
    ...dropped(plan, {
      ...carriedTo(stamp, (i, j) => [i + x, j + z], level),
      wires: stamp.wires,
    }),
    halls: [...plan.halls, ...halls],
    flights: joined(plan.flights, flights),
  };
  for (const flight of flights) {
    if (!holds(new Lattice(next), flight)) {
      next = { ...next, halls: openRoofs(next.halls, flight) };
    }
  }
  return settled(
    plan,
    stamp.orphans ? reunited(next, stamp.orphans) : next,
    halls.length > 0
      ? { kind: "hall", at: plan.halls.length }
      : { kind: "flight", at: plan.flights?.length ?? 0 },
  );
}

/** Le terrain n'est pas à la hauteur de ces salles ou de ces escaliers */
export const sinks = (
  { ground, mounds, ramps, soft, pools }: Blueprint,
  {
    halls,
    flights,
  }: Partial<Blueprint> & { readonly halls: Blueprint["halls"] },
): boolean =>
  conflictOf({
    ...{ version: 1, name: "", spawns: [], arms: [] },
    ...{ ground, mounds, ramps, soft, pools, halls, flights },
  }) !== null;

/** Un volume de la grille : une salle, ou un escalier et l'étage où il mène */
export interface Volume extends Rect {
  readonly level?: number;
  readonly tall?: number;
}

/** Tout y est dans le terrain, et entre la cave et le dernier étage */
export function fits(
  { ground }: { readonly ground?: Rect },
  { level = 0, tall = 1, ...rect }: Volume,
): boolean {
  return (
    inside(rect, ground ?? { x: 0, z: 0, w: FIELD, d: FIELD }) &&
    level >= LEVELS.low &&
    level + tall - 1 <= LEVELS.high
  );
}

/** Tout ce qui prend de la place dans la carte : ses salles et ses bâtiments, toit compris */
export const volumesOf = ({
  halls,
  houses = [],
}: Partial<Blueprint> & {
  readonly halls: Blueprint["halls"];
}): readonly Volume[] =>
  houses.length > 0 ? [...halls, ...houses.map(houseSpace)] : halls;

/** Un de ces volumes occupe déjà une des cases de celui-ci */
export const isTaken = (
  halls: readonly Volume[],
  { level = 0, tall = 1, ...rect }: Volume,
): boolean =>
  halls.some((one) => {
    const low = one.level ?? 0;
    return (
      crosses(one, rect) && low < level + tall && level < low + (one.tall ?? 1)
    );
  });

/** Rend à la carte ce qui était parti avec la salle, là où ça tient de nouveau */
function reunited(
  plan: Blueprint,
  { flights = [], ...contents }: Loose,
): Blueprint {
  let next = plan;
  for (const flight of flights) {
    const tried = { ...next, flights: joined(next.flights, [flight]) };
    if (fallen(new Lattice(next), new Lattice(tried)).length === 0) {
      next = tried;
    }
  }
  const lattice = new Lattice(next);
  const back = sift(
    contents,
    ({ x, z, level }) => stands(lattice, level, Math.floor(x), Math.floor(z)),
    () => true,
  );
  return { ...next, ...mixed(next, back) };
}

/** Termine un changement : refusé s'il bouche un escalier ; ce qui n'a plus de sol s'en va */
export function settled(
  before: Blueprint,
  after: Blueprint,
  picked: Pick,
): Outcome {
  // (une salle qu'on agrandit peut aller contre un plateau)
  const { halls } = after;
  const fresh = halls.filter((one) => !before.halls.includes(one));
  if (sinks(after, { halls: fresh })) {
    return { refused: "uneven" };
  }
  const [old, now] = [new Lattice(before), new Lattice(after)];
  return fallen(old, now).length > 0
    ? { refused: "stairs" }
    : { plan: { ...after, ...sorted(old, now)[0] }, picked };
}
