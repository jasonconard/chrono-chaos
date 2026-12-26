import { Floor } from "./auto";
import {
  type Blueprint,
  type Cut,
  HALF,
  type Hall,
  type House,
  POINTS,
  type Pick,
  type Place,
  type PointKind,
  SIDES,
  type Side,
  type Sign,
  type Thing,
  type Wall,
  type Where,
  isOpening,
} from "./blueprint";
import { bearerOf, round, sift, storey } from "./contents";
import { moveGadget, removeGadget, troubleOf } from "./gadgets";
import { type HouseId, houseOf, houseRect, houseSpace } from "./house-list";
import { HOUSE_PLANS } from "./house-plans";
import { GROUND, Lattice, houseHome, inside, sizeOf, walled } from "./lattice";
import { objectOf } from "./objects";
import { blockedBy, refilled } from "./obstacles";
import { pointsOf, standing } from "./points";
import { AROUND, refurnish } from "./refurnish";
import { MOST_THINGS } from "./settle-thing";
import { type Refusal, type Stamp, place, turned } from "./stamp";
import { stands } from "./stairs";
import { placed } from "./thing-box";

/** Un bâtiment démonté : les mêmes murs, mais des salles, des escaliers et des objets */
export interface Dismantled {
  readonly plan: Blueprint;
  /** Sa première salle */
  readonly picked: Pick;
  /** Les objets qui n'ont trouvé aucune place */
  readonly lost: number;
  /** Ce qui change à l'œil, en quelques phrases */
  readonly changes: readonly string[];
}

/** `most` : la carte aurait trop de salles, d'escaliers, d'enseignes ou d'objets */
export type DismantleRefusal = Refusal | "most";

/** Ce que read.ts accepte encore */
const MOST = { halls: 200, flights: 60, signs: 200, things: MOST_THINGS };
/** Un mur contre le bord de l'emprise en dépasse d'autant (m) */
const EDGE = HALF + 0.02;
/** Une enseigne est à plat sur le mur, à cette distance de sa ligne (m) */
const FLAT = 0.21;
/** Un mécanisme qui a perdu son mur en cherche un jusque-là (m) */
const BESIDE = 1.5;

/** Remplace le bâtiment de rang `at` par des salles qui lui ressemblent, meubles compris */
export function dismantle(
  plan: Blueprint,
  at: number,
): Dismantled | { readonly refused: DismantleRefusal } {
  const house = plan.houses![at]!;
  const { signs = [] } = plan;
  const before = new Lattice(plan);
  const mine = ownsOf(house);
  const hangs = (sign: Sign, up: number) =>
    bearerOf(before, sign, up) === houseHome(at);
  const bare: Blueprint = {
    ...plan,
    ...sift(
      plan,
      (spot) => !mine(spot),
      (sign, up) => !hangs(sign, up),
    ),
    houses: plan.houses!.filter((_, k) => k !== at),
  };
  const outcome = place(bare, stampOf(house, new Lattice(bare)), {
    ...{ x: house.x, z: house.z, level: house.level ?? 0 },
  });
  if ("refused" in outcome) {
    return outcome;
  }
  const { plan: built, picked } = outcome;
  const lattice = new Lattice(built);
  const moved = refurnished(before, lattice, house, mine);
  const pointed = pointsIn(before, moved.plan, house, mine);
  const hung = signs
    .filter((one) => !built.signs?.includes(one))
    .map((one) => againOn(lattice, one));
  const wired = worksIn(before, {
    ...pointed.plan,
    ...(hung.some(Boolean)
      ? { signs: [...(built.signs ?? []), ...hung.flatMap((one) => one ?? [])] }
      : {}),
  });
  const next = wired.plan;
  const full = (Object.keys(MOST) as (keyof typeof MOST)[]).some(
    (list) => (next[list]?.length ?? 0) > MOST[list],
  );
  return full
    ? { refused: "most" }
    : {
        ...{ plan: next, picked },
        changes: HOUSE_PLANS[house.id as HouseId].changes,
        lost:
          moved.lost +
          pointed.lost +
          hung.filter((one) => !one).length +
          wired.lost,
      };
}

/** Une carte changée, et ce qui n'y a plus de place */
interface Cleared {
  readonly plan: Blueprint;
  readonly lost: number;
}

const whereOf = ({ x, z, level = 0 }: Place): Where => ({ x, z, level });

/** Ce qui est dans ce bâtiment, ou sur son toit */
function ownsOf(house: House): (spot: Where) => boolean {
  const { level, tall, ...rect } = houseSpace(house);
  return ({ x, z, level: up }) =>
    up >= level &&
    up < level + tall &&
    inside({ x: Math.floor(x), z: Math.floor(z), w: 1, d: 1 }, rect);
}

/** Ses salles, tournées comme lui */
function stampOf(house: House, lattice: Lattice): Stamp {
  const { id, turn = 0 } = house;
  const { w, d } = houseOf(id)!;
  const { halls, flights, signs, things } = HOUSE_PLANS[id as HouseId];
  let stamp: Stamp = {
    ...{ w, d, halls, flights, signs, things },
    ...{ spawns: [], arms: [] },
  };
  for (let k = 0; k < turn; k++) {
    stamp = turned(stamp);
  }
  return {
    ...stamp,
    halls: stamp.halls.map((hall) => shut(hall, house, lattice)),
  };
}

/** Contre une salle déjà là, un mur plein : elle garde les siens tels quels */
function shut(hall: Hall, house: House, lattice: Lattice): Hall {
  const level = (hall.level ?? 0) + (house.level ?? 0);
  const walls = Object.fromEntries(
    SIDES.flatMap((side): [Side, Wall][] => {
      const wall = hall.walls?.[side];
      if (wall === undefined) {
        return [];
      }
      const across = side === "n" || side === "s";
      const [x, z] = [house.x + hall.x, house.z + hall.z];
      const faces = (k: number) => {
        const [i, j] = across
          ? [x + k, side === "n" ? z - 1 : z + hall.d]
          : [side === "w" ? x - 1 : x + hall.w, z + k];
        const cell = lattice.cell(level, i, j);
        return !!cell && cell.hall !== GROUND;
      };
      return [[side, clear(wall, across ? hall.w : hall.d, faces)]];
    }),
  );
  return { ...hall, walls };
}

/** Ce côté, sans ce qui s'ouvrirait devant ces cases */
function clear(wall: Wall, long: number, faces: (k: number) => boolean): Wall {
  if (!Array.from({ length: long }, (_, k) => faces(k)).some(Boolean)) {
    return wall;
  }
  const cuts = typeof wall === "string" ? [{ at: 0, kind: wall, long }] : wall;
  return cuts.flatMap((cut): Cut[] => {
    const cells = Array.from({ length: sizeOf(cut) }, (_, k) => cut.at + k);
    const free = cells.filter((k) => !faces(k));
    return isOpening(cut.kind)
      ? free.length === cells.length
        ? [cut]
        : []
      : free.map((k) => ({ at: k, kind: cut.kind, long: 1 }));
  });
}

/** Les meubles dans les nouvelles salles, et ce qu'un nouveau mur toucherait à côté */
function refurnished(
  before: Lattice,
  after: Lattice,
  house: House,
  mine: (spot: Where) => boolean,
): Cleared {
  const { things = [] } = before.plan;
  const { things: now = [] } = after.plan;
  const [old, empty] = [refilled(before, []), refilled(after, [])];
  const { x, z, w, d } = houseRect(house);
  const near = (thing: Thing): boolean => {
    const { box } = objectOf(thing.piece) ?? {};
    const [x0, , z0, x1, , z1] = box ? placed(box, thing) : [0, 0, 0, 0, 0, 0];
    return (
      x0 < x + w + EDGE &&
      x1 > x - EDGE &&
      z0 < z + d + EDGE &&
      z1 > z - EDGE &&
      !!blockedBy(empty, thing, new Set()) &&
      !blockedBy(old, thing, new Set())
    );
  };
  const loose = things.flatMap((one, k) =>
    mine(whereOf(one)) || near(one) ? [k] : [],
  );
  const own = new Set(loose.map((k) => things[k]!));
  const others = now.filter((one) => !own.has(one));
  const spots = refurnish(before, refilled(after, others), house, loose);
  const kept = things.flatMap((one, k) => {
    const spot = spots.get(k);
    return spot === null ? [] : [spot ?? one];
  });
  const more = others.filter((one) => !things.includes(one));
  return {
    plan: { ...after.plan, things: [...kept, ...more] },
    lost: things.length - kept.length,
  };
}

/** Les points de jeu du bâtiment : à leur place, ou à côté si un mur ou un meuble y est */
function pointsIn(
  before: Lattice,
  plan: Blueprint,
  house: House,
  mine: (spot: Where) => boolean,
): Cleared {
  const old = before.plan;
  const { x, z, w, d } = houseRect(house);
  /** Le mur d'une salle peut être plus près d'un point resté dehors */
  const near = (one: Place) =>
    one.x > x - 1 && one.x < x + w + 1 && one.z > z - 1 && one.z < z + d + 1;
  if (
    !(Object.keys(POINTS) as PointKind[]).some((kind) =>
      pointsOf(old, kind).some(near),
    )
  ) {
    return { plan, lost: 0 };
  }
  const floor = new Floor(plan);
  const { lattice } = floor;
  const stood = standing(old, before);
  const free = (at: Where) => floor.stands(at) && floor.reaches(at);
  const spotFor = (place: Place): Place | null => {
    const at = whereOf(place);
    if (!near(place) || free(at) || (!mine(at) && !stood(at))) {
      return place;
    }
    const spot = AROUND.map(([dx, dz]) => ({
      ...{ ...at, x: round(at.x + dx), z: round(at.z + dz) },
    })).find(free);
    return spot
      ? { ...place, x: spot.x, z: spot.z }
      : stands(lattice, at.level, Math.floor(at.x), Math.floor(at.z))
        ? place
        : null;
  };
  let lost = 0;
  const lists = (Object.keys(POINTS) as PointKind[]).flatMap((kind) => {
    const { list } = POINTS[kind];
    const all = pointsOf(old, kind);
    if (!all.some(near)) {
      return [];
    }
    const next = all.flatMap((one) => spotFor(one) ?? []);
    lost += all.length - next.length;
    return [[list, next] as const];
  });
  return { plan: { ...plan, ...Object.fromEntries(lists) }, lost };
}

/** Cette enseigne sur le mur qui remplace le sien ; nul s'il n'y en a plus */
function againOn(lattice: Lattice, sign: Sign): Sign | null {
  const { x, z, y, level = 0, to, wide } = sign;
  const across = to === "n" || to === "s";
  const way = to === "n" || to === "w" ? -1 : 1;
  const [along, deep] = across ? [x, z] : [z, x];
  const wall = deep - way * FLAT;
  const up = storey(level, y);
  const [from, end] = [along - wide / 2, along + wide / 2].map(Math.floor);
  const line = [Math.floor(wall), Math.ceil(wall)]
    .sort((a, b) => Math.abs(a - wall) - Math.abs(b - wall))
    .find((row) =>
      Array.from({ length: end! - from! + 1 }, (_, k) => from! + k).every((k) =>
        walled(
          (across
            ? lattice.edge(up, "x", k, row)
            : lattice.edge(up, "z", row, k)
          ).kind,
        ),
      ),
    );
  return line === undefined
    ? null
    : { ...sign, [across ? "z" : "x"]: round(line + way * FLAT) };
}

/** La première place qui convient, de la plus proche à la plus lointaine */
function nearest<T>(tried: (dx: number, dz: number) => T | null): T | null {
  for (const [dx, dz] of AROUND) {
    const made = Math.hypot(dx, dz) <= BESIDE ? tried(dx, dz) : null;
    if (made) {
      return made;
    }
  }
  return null;
}

/** Les mécanismes que ce changement gêne : remis à côté, ou retirés avec leurs fils */
function worksIn(before: Lattice, plan: Blueprint): Cleared {
  const old = before.plan;
  let [next, lost] = [plan, 0];
  for (const gadget of old.gadgets ?? []) {
    const at = next.gadgets!.indexOf(gadget);
    const lattice = new Lattice(next);
    const why = troubleOf(next, lattice, gadget);
    if (!why || why === troubleOf(old, before, gadget)) {
      continue;
    }
    const tip = why === "end" ? "end" : "start";
    const { x, z, level } = whereOf((tip === "end" && gadget.end) || gadget);
    const moved = nearest((dx, dz) => {
      const made = moveGadget(...([next, lattice, at, tip] as const), {
        ...{ x: x + dx, z: z + dz, level },
      });
      return "plan" in made ? made.plan : null;
    });
    if (moved) {
      next = moved;
    } else if (why !== "flight" && why !== "ride") {
      next = removeGadget(next, at);
      lost++;
    }
  }
  return { plan: next, lost };
}
