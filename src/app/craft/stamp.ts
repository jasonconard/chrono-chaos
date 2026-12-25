import {
  type Blueprint,
  FIELD,
  type Hall,
  LEVELS,
  type Pick,
  SIDES,
  type Side,
  type Sign,
  type Where,
  flightRect,
} from "./blueprint";
import {
  type Loose,
  joined,
  levelled,
  mixed,
  moved,
  sift,
  sorted,
} from "./contents";
import { dressOf } from "./dresses";
import { type Built, Lattice, crosses, each, inside, sizeOf } from "./lattice";
import { fallen, holds, openRoofs, stands } from "./stairs";

/** Des salles et leur contenu, décollés : coin nord-ouest en 0, 0, étage le plus bas à 0 */
export interface Stamp extends Omit<Blueprint, "version" | "name" | "ground"> {
  readonly w: number;
  readonly d: number;
  /**
   * Ce que la carte perd avec elles (l'escalier qui y montait, une arme sur la terrasse
   * d'à côté), resté à sa place dans la carte : les reposer le rend, s'il tient encore.
   */
  readonly orphans?: Loose;
}

export type Refusal = "outside" | "occupied" | "stairs";
export type Outcome =
  | { readonly plan: Blueprint; readonly picked: Pick }
  | { readonly refused: Refusal };

/** Un quart de tour dans le sens des aiguilles, vu du dessus */
const NEXT = { n: "e", e: "s", s: "w", w: "n" } as const;
const WAY: Readonly<Record<Side, readonly [x: number, z: number]>> = {
  ...{ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] },
};
/** Une enseigne tient à un mur qui n'est pas plus loin derrière elle (m) */
const NEAR = 0.5;

/** La salle où est ce point, sa terrasse comprise */
function homeOf(lattice: Lattice, { x, z, level }: Where): number | null {
  const cell = lattice.cell(level, Math.floor(x), Math.floor(z));
  const hall = cell && lattice.halls[cell.hall];
  if (!hall?.roof) {
    return hall ? cell.hall : null;
  }
  return lattice.halls.findIndex(
    (one) =>
      one.x === hall.x &&
      one.z === hall.z &&
      one.level + one.tall === hall.level,
  );
}

const outdoors = (hall: Built) => !!hall.roof || !!dressOf(hall).outside;

/** La salle d'une enseigne : celle où on la lit ; dehors, celle du mur qui la porte */
function bearerOf(
  lattice: Lattice,
  { x, z, to }: Sign,
  level: number,
): number | null {
  const cell = lattice.cell(level, Math.floor(x), Math.floor(z));
  const hall = cell && lattice.halls[cell.hall];
  if (hall && !outdoors(hall)) {
    return cell.hall;
  }
  const [dx, dz] = WAY[to];
  const wall = { x: x - dx * NEAR, z: z - dz * NEAR };
  // (une façade monte plus haut que le toit : on regarde aussi l'étage du dessous)
  return (
    homeOf(lattice, { ...wall, level }) ??
    homeOf(lattice, { ...wall, level: level - 1 }) ??
    homeOf(lattice, { x, z, level })
  );
}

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
  const mine = (spot: Where) => homeOf(before, spot) === at;
  const hangs = (sign: Sign, up: number) => bearerOf(before, sign, up) === at;
  const [flights, others] = split(plan.flights, (flight) => {
    let all = true;
    each(flightRect(flight), (i, j) => {
      all &&= mine({ x: i, z: j, level: flight.level ?? 0 });
    });
    return all;
  });
  const bare: Blueprint = {
    ...plan,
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
  const { things, signs, props, ...more } = moved(
    stamp,
    (x, z) => [d - z, x],
    0,
  );
  return {
    ...{ ...stamp, ...more, w: d, d: w },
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
    props: props?.map(({ size: [a, b, c], turn = 0, ...prop }) => ({
      ...{ ...prop, size: [c, b, a] as const, turn: turn - Math.PI / 2 },
    })),
  };
}

/** Pose des salles, ou un escalier, dans la carte */
export function place(plan: Blueprint, stamp: Stamp, at: Where): Outcome {
  const { x, z, level } = at;
  const halls = stamp.halls.map((one) => shifted(one, x, z, level));
  const flights = stamp.flights?.map((one) => shifted(one, x, z, level)) ?? [];
  const field = plan.ground ?? { x: 0, z: 0, w: FIELD, d: FIELD };
  const blocks = [
    ...halls,
    ...flights.map((one) => ({
      ...{ ...flightRect(one), level: one.level, tall: 2 },
    })),
  ];
  if (
    blocks.some(
      ({ level = 0, tall = 1, ...rect }) =>
        !inside(rect, field) ||
        level < LEVELS.low ||
        level + tall - 1 > LEVELS.high,
    )
  ) {
    return { refused: "outside" };
  }
  if (halls.some((one) => isTaken(plan.halls, one))) {
    return { refused: "occupied" };
  }
  let next: Blueprint = {
    ...plan,
    ...mixed(
      plan,
      moved(stamp, (i, j) => [i + x, j + z], level),
    ),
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

/** Une de ces salles occupe déjà une des cases de celle-ci */
export const isTaken = (
  halls: readonly Hall[],
  { level = 0, tall = 1, ...rect }: Hall,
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
  const [old, now] = [new Lattice(before), new Lattice(after)];
  return fallen(old, now).length > 0
    ? { refused: "stairs" }
    : { plan: { ...after, ...sorted(old, now)[0] }, picked };
}
