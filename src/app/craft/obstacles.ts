import {
  type Blueprint,
  CLEAR,
  type Flight,
  HALF,
  OPENINGS,
  MERLON,
  RAIL,
  type Rect,
  STOREY,
  type Thing,
  flightRect,
  isDoorway,
  isLow,
} from "./blueprint";
import { postsOf } from "./build-room";
import { houseRect } from "./house-list";
import { type Axis, GROUND, type Lattice, crosses, each } from "./lattice";
import { objectOf } from "./objects";
import { groundUnder } from "./earth";
import type { Box } from "./shapes";
import { doorsIn, hits, houseOver, onSteps, stairsIn } from "./house-walls";
import { landing, stands } from "./stairs";
import { overlaps, placed, solidsOf } from "./thing-box";

/**
 * Pourquoi un objet ne tient pas là ; `uneven` : le sol est trop penché, ou au bord d'une
 * falaise ; `full` : la carte n'en garde pas davantage ; `crowd` : elle a assez de figurants ou de voitures
 */
export type ThingRefusal =
  | "outside"
  | "uneven"
  | "wall"
  | "taken"
  | "door"
  | "stairs"
  | "full"
  | "crowd";

/** Libre devant une porte ou une arche, de chaque côté (m) */
export const DOORWAY = 0.9;
const POST = 0.1;
/** Un bord posé juste sur une ligne ne touche pas la case d'après (m) */
const TINY = 0.002;
/** Un coin d'objet se cherche un sol un peu en dedans (m) */
const EDGE = 0.05;

interface Solid {
  readonly at: number;
  readonly boxes: readonly Box[];
}

/** Ce qui ne change pas tant que la carte est la même */
interface Ready {
  /** La grille calculée, dont celle-ci reprend l'appareil */
  readonly root: Lattice;
  readonly solids: readonly Solid[];
  readonly posts: readonly Box[];
}
const known = new WeakMap<Lattice, Ready>();

const solidsIn = (things: readonly Thing[]): Solid[] =>
  things.flatMap((thing, at) => {
    const boxes = solidsOf(thing);
    return boxes.length > 0 ? [{ at, boxes }] : [];
  });

function readyOf(lattice: Lattice): Ready {
  let ready = known.get(lattice);
  if (!ready) {
    ready = {
      root: lattice,
      solids: solidsIn(lattice.plan.things ?? []),
      posts: postsOf(lattice).map(({ x, y, z }): Box => [
        ...([x - POST, y, z - POST] as const),
        ...([x + POST, y + CLEAR, z + POST] as const),
      ]),
    };
    known.set(lattice, ready);
  }
  return ready;
}

/** La même carte avec d'autres objets */
export const refilled = (lattice: Lattice, things: readonly Thing[]): Lattice =>
  refitted(lattice, { ...lattice.plan, things });

/**
 * Cette carte a les mêmes salles (`sameShell`, dans retouch.ts) : l'appareil ne dépend pas
 * du reste, on ne le refait donc pas (8 ms sur une grande carte).
 */
export function refitted(lattice: Lattice, plan: Blueprint): Lattice {
  const { root, posts } = readyOf(lattice);
  const next = Object.create(root, { plan: { value: plan } }) as Lattice;
  known.set(next, { root, posts, solids: solidsIn(plan.things ?? []) });
  return next;
}

/** Les cases que couvre une boîte */
function cellsOf([x0, , z0, x1, , z1]: Box): Rect {
  const [x, z] = [Math.floor(x0 + TINY), Math.floor(z0 + TINY)];
  return {
    ...{ x, z },
    w: Math.ceil(x1 - TINY) - x,
    d: Math.ceil(z1 - TINY) - z,
  };
}

const covers = ([x0, , z0, x1, , z1]: Box, { x, z, w, d }: Rect): boolean =>
  x0 < x + w - TINY && x < x1 - TINY && z0 < z + d - TINY && z < z1 - TINY;

/** Les marches, leur trémie, et les cases où l'on y entre et en sort */
function onStairs(lattice: Lattice, box: Box, level: number): boolean {
  const touches = (flight: Flight, top: boolean) =>
    covers(box, flightRect(flight)) || covers(box, landing(flight, top));
  return (lattice.plan.flights ?? []).some((flight) => {
    const from = flight.level ?? 0;
    return (
      (from === level && touches(flight, false)) ||
      (from === level - 1 && touches(flight, true))
    );
  });
}

/** Chaque raccord dont la bande, élargie de `margin`, passe sous cette boîte */
function someEdge(
  lattice: Lattice,
  [x0, , z0, x1, , z1]: Box,
  level: number,
  margin: number,
  test: (
    kind: ReturnType<Lattice["edge"]>["kind"],
    part: 0 | 1,
    band: readonly [from: number, to: number, line: number],
    range: readonly [number, number, number, number],
  ) => boolean,
): boolean {
  for (const axis of ["x", "z"] as readonly Axis[]) {
    const range =
      axis === "x" ? ([x0, x1, z0, z1] as const) : ([z0, z1, x0, x1] as const);
    const [a0, a1, b0, b1] = range;
    const wide = HALF + margin;
    for (let line = Math.ceil(b0 - wide); line <= b1 + wide; line++) {
      for (let k = Math.floor(a0 - HALF); k <= a1 + HALF; k++) {
        const { kind, part } =
          axis === "x"
            ? lattice.edge(level, "x", k, line)
            : lattice.edge(level, "z", line, k);
        if (kind !== "none" && test(kind, part, [k, k + 1, line], range)) {
          return true;
        }
      }
    }
  }
  return false;
}

/** Dans les 90 cm qu'on laisse libres devant une porte */
const atDoor = (lattice: Lattice, box: Box, level: number): boolean =>
  someEdge(
    ...([lattice, box, level, DOORWAY] as const),
    (kind, part, [from, , line], [a0, a1, b0, b1]) => {
      if (!isDoorway(kind) || part === 1) {
        return false;
      }
      const wide = HALF + DOORWAY;
      return (
        a0 < from + 2 - HALF - TINY &&
        a1 > from + HALF + TINY &&
        b0 < line + wide - TINY &&
        b1 > line - wide + TINY &&
        box[1] < level * STOREY + OPENINGS[kind].high
      );
    },
  );

/** Dans un mur, le montant d'une porte, une balustrade ou un poteau */
export const inWall = (lattice: Lattice, box: Box, level: number): boolean =>
  readyOf(lattice).posts.some((post) => overlaps(post, box)) ||
  someEdge(
    ...([lattice, box, level, 0] as const),
    (kind, part, [from, to, line], [a0, a1, b0, b1]) => {
      const post = isDoorway(kind);
      const low = post && part === 1 ? to - HALF : from - HALF;
      const high = post && part === 0 ? from + HALF : to + HALF;
      return (
        a0 < high - TINY &&
        a1 > low + TINY &&
        b0 < line + HALF - TINY &&
        b1 > line - HALF + TINY &&
        (!isLow(kind) ||
          box[1] < level * STOREY + (kind === "battlement" ? MERLON : RAIL))
      );
    },
  );

/** Ce qui se tient debout s'enfonce d'autant dans une pente : la moitié de lui, au plus (m) */
const SINK = { least: 0.25, most: 0.6 } as const;

/** Le terrain ne le porte pas : trop penché, coupé par un bord, ou sous une eau profonde */
export function tilted(
  lattice: Lattice,
  thing: Thing,
): "uneven" | "outside" | null {
  const { relief } = lattice;
  const { box } = objectOf(thing.piece) ?? {};
  const { x, z, level = 0 } = thing;
  const home = lattice.homeAt(level, Math.floor(x), Math.floor(z));
  if (relief.flat || !box || home !== GROUND) {
    return null;
  }
  const around = placed(box, thing);
  let [wet, steep] = [false, false];
  each(cellsOf(around), (i, j) => {
    steep ||= relief.steep(i, j);
    wet ||= relief.hostile(i, j) && !relief.steep(i, j);
  });
  if (wet) {
    return "outside";
  }
  const [low, high] = groundUnder(relief, around);
  const most = Math.min(
    SINK.most,
    Math.max(SINK.least, (around[4] - around[1]) / 2),
  );
  return steep || high - low > most ? "uneven" : null;
}

/** Tout ce qu'il ne faut pas toucher ; `skip` : l'objet lui-même, et ce qui le porte */
export function blockedBy(
  lattice: Lattice,
  thing: Thing,
  skip: ReadonlySet<number>,
  boxes = solidsOf(thing),
): Exclude<ThingRefusal, "full" | "uneven"> | null {
  const { level = 0 } = thing;
  let [outside, low] = [false, false];
  for (const box of boxes) {
    const { x, z, w, d } = cellsOf(box);
    for (let j = z; j < z + d; j++) {
      for (let i = x; i < x + w; i++) {
        // (dans un bâtiment, c'est son plancher qui compte)
        outside ||=
          lattice.houseAt(level, i, j) === null &&
          !lattice.cell(level, i, j)?.floor;
        for (let up = level; up * STOREY < box[4]; up++) {
          low ||= lattice.roofed(up, i, j) && box[4] > up * STOREY + CLEAR;
        }
      }
    }
  }
  const houses = (lattice.plan.houses ?? []).filter((one) =>
    boxes.some((box) => crosses(houseRect(one), cellsOf(box))),
  );
  outside ||=
    houses.length > 0 && boxes.some((box) => hangs(lattice, box, level));
  /** À chaque étage que l'objet traverse */
  const some = (test: (box: Box, up: number) => boolean) =>
    boxes.some((box) => {
      for (let up = level; up === level || up * STOREY < box[4]; up++) {
        if (test(box, up)) {
          return true;
        }
      }
      return false;
    });
  // (la trémie d'un escalier est un trou : on dit pourquoi)
  const steps = houses.flatMap((one) => stairsIn(one, DOORWAY));
  if (
    some((box, up) => onStairs(lattice, box, up)) ||
    boxes.some((box) => steps.some((one) => overlaps(one, box)))
  ) {
    return "stairs";
  }
  if (outside) {
    return "outside";
  }
  const isBarred = (box: Box, up: number) =>
    houses.some((one) =>
      doorsIn(one, up, DOORWAY).some((door) => overlaps(door, box)),
    );
  if (some((box, up) => atDoor(lattice, box, up) || isBarred(box, up))) {
    return "door";
  }
  if (
    some((box, up) => inWall(lattice, box, up)) ||
    houses.some((one) => hits(one, boxes))
  ) {
    return "wall";
  }
  const clash = readyOf(lattice).solids.some(
    ({ at, boxes: others }) =>
      !skip.has(at) &&
      others.some((other) => boxes.some((box) => overlaps(box, other))),
  );
  return low || clash ? "taken" : null;
}

/** Un coin de cette boîte n'a rien sous lui, dans un bâtiment */
const hangs = (
  lattice: Lattice,
  [x0, , z0, x1, , z1]: Box,
  level: number,
): boolean =>
  [x0 + EDGE, x1 - EDGE].some((x) =>
    [z0 + EDGE, z1 - EDGE].some((z) => lattice.stepAt(level, x, z) === null),
  );

/** Ce qui se traverse demande seulement un sol, ailleurs que sur les marches */
export function footless(
  lattice: Lattice,
  { x, z, level = 0 }: Thing,
): "outside" | "stairs" | null {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const house = houseOver(lattice, { x, z, level });
  if (house) {
    return onSteps(house, { x, z, level })
      ? "stairs"
      : lattice.stepAt(level, x, z) === null
        ? "outside"
        : null;
  }
  if (stands(lattice, level, i, j)) {
    return null;
  }
  const spot: Rect = { x: i, z: j, w: 1, d: 1 };
  const box: Box = [spot.x, 0, spot.z, i + 1, 1, j + 1];
  const flights = lattice.plan.flights ?? [];
  return flights.some(
    (one) =>
      ((one.level ?? 0) === level || (one.level ?? 0) === level - 1) &&
      covers(box, flightRect(one)),
  )
    ? "stairs"
    : "outside";
}
