import type { House, Side, Thing } from "./blueprint";
import { round, storey } from "./contents";
import { dressOf } from "./dresses";
import { housed, stepIn } from "./house-list";
import { pansIn } from "./house-walls";
import type { Lattice } from "./lattice";
import { objectOf } from "./objects";
import { blockedBy, footless, inWall, refilled } from "./obstacles";
import { type Settled, type Settling, liftOf, settleOwn } from "./settle-thing";
import { SHAPES } from "./shapes";
import { degrees, placed, sideOf } from "./thing-box";
import { moveThing, ridersOf } from "./things";

/** Jusqu'où l'on cherche une place, et de combien en combien (m) */
const [REACH, STEP] = [3, 0.25] as const;
/** Un meuble à moins de cela du mur derrière lui y est adossé (m) */
const AGAINST = 0.25;
/** Ce qu'il faut de mur dans le dos d'un meuble (m) */
const BEHIND = [0.5, 0.9] as const;
/** Un objet qui n'a plus rien sous lui passe sur un meuble qui n'est pas plus loin (m) */
const NEAR = 1;
/** Autour d'une place, la plus proche d'abord (m) */
export const AROUND: readonly (readonly [dx: number, dz: number])[] =
  Array.from({ length: (2 * (REACH / STEP) + 1) ** 2 }, (_, k) => {
    const side = 2 * (REACH / STEP) + 1;
    return [
      (k % side) * STEP - REACH,
      Math.floor(k / side) * STEP - REACH,
    ] as const;
  })
    .filter(([dx, dz]) => Math.hypot(dx, dz) <= REACH)
    .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

/** Un meuble à reposer, et ce qu'il porte */
interface Pile {
  /** Son rang, puis celui de tout ce qui est dessus */
  readonly ranks: readonly number[];
  /** Là où il serait si rien ne bougeait que le sol */
  readonly root: Thing;
  /** De quel côté est le mur auquel il s'adosse */
  readonly wall: Side | null;
  readonly lift: number;
  /** Il était entre ses murs, et non sur le trottoir : il y reste */
  readonly indoors: boolean;
}

/** Ce qui se trie du plus encombrant au plus petit */
const spread = ({ root }: Pile): number => {
  const [x0, , z0, x1, , z1] = objectOf(root.piece)?.box ?? [0, 0, 0, 0, 0, 0];
  return (x1 - x0) * (z1 - z0);
};
const isFull = ({ root }: Pile): boolean => !!SHAPES[root.piece];

/**
 * Repose les meubles d'un bâtiment dans les salles qui le remplacent. Chacun garde sa place
 * si elle est libre ; adossé ou accroché, il suit son mur ; sinon il glisse au plus près.
 * `null` : il n'a plus de place, avec ce qui était dessus. `after` a déjà les autres objets.
 */
export function refurnish(
  before: Lattice,
  after: Lattice,
  house: House,
  /** Leurs rangs dans la carte d'avant */
  ranks: readonly number[],
): ReadonlyMap<number, Thing | null> {
  const things = before.plan.things ?? [];
  const own = new Set(ranks);
  const made = new Map<number, Thing | null>();
  /** Ce qui est déjà en place */
  let now = after.plan.things ?? [];
  const lattice = () => refilled(after, now);
  const keep = ({ ranks: [first, ...riders] }: Pile, to: Thing | null) => {
    const pile = [first!, ...riders];
    if (!to) {
      pile.forEach((k) => made.set(k, null));
      return;
    }
    const moved = moveThing(
      { ...after.plan, things: pile.map((k) => things[k]!) },
      ...([0, to] as const),
    ).things!;
    pile.forEach((k, n) => made.set(k, moved[n]!));
    now = [...now, ...moved];
  };

  const riders = new Map(
    ranks.map((k) => [
      k,
      ridersOf(before.plan, k).filter((one) => own.has(one)),
    ]),
  );
  const carried = new Set([...riders.values()].flat());
  const piles = ranks
    .filter((k) => !carried.has(k))
    .map((k): Pile => {
      const thing = things[k]!;
      const root = grounded(house, thing);
      // (ce qui était sur le toit se pose à même la terrasse)
      const same = (root.level ?? 0) === (thing.level ?? 0);
      return {
        ...{ ranks: [k, ...riders.get(k)!], root },
        ...{
          wall: wallOf(house, thing),
          indoors: same && within(house, thing),
        },
        lift: same ? liftOf(before, thing) : 0,
      };
    });
  // D'abord ce qui ne bouge pas ; puis les meubles, et enfin ce qui se traverse
  const [still, rest] = split(
    piles,
    (one) => isFull(one) && !one.wall && stands(one) && isFree(after, one),
  );
  still.forEach((one) => keep(one, one.root));
  const [full, thin] = split(rest, isFull);
  for (const one of [full, thin].flatMap((list) =>
    [...list].sort((a, b) => spread(b) - spread(a)),
  )) {
    keep(one, spotFor(lattice(), one));
  }
  return made;
}

function split<T>(
  list: readonly T[],
  first: (one: T) => boolean,
): readonly [T[], T[]] {
  return [list.filter(first), list.filter((one) => !first(one))];
}

/** Il a les pieds par terre, ou sur un meuble */
const stands = ({ root }: Pile): boolean => {
  const hold = objectOf(root.piece)?.hold;
  return hold === "floor" || hold === "top";
};

/** Le plancher d'un bâtiment est plus haut que celui d'une salle ; son toit devient un étage */
function grounded(house: House, thing: Thing): Thing {
  const { x, z, y = 0, level = 0 } = thing;
  const hold = objectOf(thing.piece)?.hold;
  const up = storey(level, y);
  if (up > level && (hold === "floor" || hold === "top")) {
    return { ...thing, level: up, y: undefined };
  }
  const low = round(y - (stepIn(house, level, x, z) ?? 0));
  return { ...thing, y: low || undefined };
}

/** Entre les murs du bâtiment, à cet étage */
function within(house: House, { x, z, level = 0 }: Thing): boolean {
  const { blocks, walls } = housed(house);
  const own = walls
    .filter((one) => one.level === level - (house.level ?? 0))
    .map(({ block }) => blocks[block]!);
  return ([0, 2] as const).every((k) => {
    const v = k === 0 ? x : z;
    return (
      own.some(({ min }) => min[k] < v) && own.some(({ max }) => max[k] > v)
    );
  });
}

/** Dans une salle, et non dehors, sous un porche ou sur un toit */
function isIndoors(lattice: Lattice, { x, z, level = 0 }: Thing): boolean {
  const cell = lattice.cell(level, Math.floor(x), Math.floor(z));
  const hall = cell && lattice.halls[cell.hall];
  return !!hall && !hall.roof && !dressOf(hall).outside;
}

/** Le mur du bâtiment auquel ce meuble s'adosse */
function wallOf(house: House, thing: Thing): Side | null {
  const spec = objectOf(thing.piece);
  if (spec?.hold !== "floor" || !spec.leans || !SHAPES[spec.id]) {
    return null;
  }
  const { x, z, level = 0, turn = 0 } = thing;
  const back = sideOf(spec.back ?? "n", turn);
  const [x0, , z0, x1, , z1] = placed(spec.box, thing);
  const edge = { n: z0, s: z1, w: x0, e: x1 }[back];
  const reach = Math.max(x1 - x0, z1 - z0);
  const near = pansIn(house, { x, z, level }, reach, BEHIND).some(
    ({ side, face }) => side === back && Math.abs(face - edge) < AGAINST,
  );
  return near ? back : null;
}

/** Il peut rester là où il est */
function isFree(lattice: Lattice, { root, indoors }: Pile): boolean {
  if (isIndoors(lattice, root) !== indoors) {
    return false;
  }
  const { box, hold } = objectOf(root.piece)!;
  const { y = 0, level = 0 } = root;
  if (hold === "top" && y > 0) {
    return false;
  }
  if (SHAPES[root.piece]) {
    return blockedBy(lattice, root, new Set()) === null;
  }
  const around = placed(box, root);
  const why = blockedBy(lattice, root, new Set(), [around]);
  return (
    footless(lattice, root) === null &&
    // (dans un comptoir, on ne le verrait plus)
    (why === null || why === "door") &&
    !inWall(lattice, around, level)
  );
}

/** Sa place dans les nouvelles salles, la plus proche de l'ancienne ; nul s'il n'y en a pas */
function spotFor(lattice: Lattice, pile: Pile): Thing | null {
  const { root, wall, lift, indoors } = pile;
  const { piece, x, z, level = 0, y = 0, turn = 0, scale } = root;
  const { hold, box } = objectOf(piece)!;
  const at = (
    [dx, dz]: readonly [number, number],
    options: Partial<Settling> = {},
  ): Pick<Settled, "thing" | "snap"> & { readonly refused: boolean } => {
    const settled = settleOwn(
      ...([lattice, -1, piece, { x: x + dx, z: z + dz, level }] as const),
      { ...{ magnet: false, turn, lift, scale }, ...options },
    );
    const { snap, refused } = settled;
    const thing = tidy(settled.thing, root);
    const strays = isIndoors(lattice, thing) !== indoors;
    return { thing, snap, refused: !!refused || strays };
  };
  const hung = hold === "wall" || hold === "corner";
  if (wall || hung) {
    let other: Thing | null = null;
    for (const way of AROUND) {
      const { thing, snap, refused } = at(way, { magnet: true, turn: null });
      if (refused || snap === "grid" || snap === null) {
        continue;
      }
      // (le même mur, plutôt qu'un autre un peu plus près)
      if (backOf(thing) === backOf(root)) {
        return thing;
      }
      other ??= thing;
    }
    if (other || hung) {
      return other;
    }
  }
  if (hold === "ceiling") {
    const spot = AROUND.map((way) => at(way)).find(
      ({ thing, refused }) =>
        !refused && !inWall(lattice, placed(box, thing), level),
    );
    return spot?.thing ?? null;
  }
  if (isFree(lattice, pile)) {
    return root;
  }
  if (hold === "top" && y > 0) {
    // (ce qui le portait était dans les murs : un autre meuble, tout près)
    for (const way of AROUND) {
      const { thing, snap, refused } = at(way, { magnet: true, lift: 0 });
      if (Math.hypot(...way) < NEAR && snap === "top" && !refused) {
        return thing;
      }
    }
  }
  for (const way of AROUND) {
    const { thing, refused } = at(way);
    if (!refused && isFree(lattice, { ...pile, root: thing })) {
      return thing;
    }
  }
  return null;
}

const backOf = ({ piece, turn = 0 }: Thing): Side =>
  sideOf(objectOf(piece)?.back ?? "n", turn);

/** L'aimant tourne par quarts de tour : un meuble un peu de travers le reste */
function tidy(thing: Thing, { turn = 0, circuit }: Thing): Thing {
  const off = degrees((thing.turn ?? 0) - turn);
  return {
    ...thing,
    ...(off <= 45 || off >= 315 ? { turn: turn || undefined } : {}),
    ...(circuit === undefined ? {} : { circuit }),
  };
}
