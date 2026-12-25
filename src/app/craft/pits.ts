import type { Floor } from "./auto";
import type { Blueprint, Place, Ramp, Rect } from "./blueprint";
import { brushed } from "./brush";
import { earthIn } from "./earth";
import { placeAt } from "./points";
import type { Relief } from "./relief";
import { putLand, settleRamp } from "./sculpt";

/** Un creux d'où l'on ne ressort pas */
export interface Pit {
  /** Vers son milieu */
  readonly at: Place;
  /** Les cases de son fond */
  readonly cells: ReadonlySet<number>;
}

/** Un bot ne monte pas plus haut d'un pas (m) */
const STRIDE = 0.55;
/** Combien de cases d'un sol on essaie, pour savoir si l'on en revient */
const TASTED = 8;
/** Plus petit, un replat mène à la fosse qui est dessous (cases) */
const SMALL = 4;
/** Une rampe est large de cela, si le bord le permet (cases) */
const WIDE = 3;
const WAYS = [
  ...([
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const),
];
type Way = (typeof WAYS)[number];

/** Une case du terrain : on y marche, on y glisse, ou l'on n'y va pas */
type Kind = "firm" | "steep" | null;

/** Le terrain en morceaux d'un seul tenant, et ce qui les relie */
class Terrain {
  private readonly rect: Rect;
  private readonly relief: Relief;
  private readonly kinds: readonly Kind[];
  /** Les morceaux où l'on marche d'un pas à l'autre */
  readonly lands: readonly ReadonlySet<number>[];
  /** Ceux d'où l'on va partout, et d'où l'on revient */
  readonly sound: ReadonlySet<number>;

  constructor(private readonly floor: Floor) {
    const { plan, lattice } = floor;
    const { w, d } = (this.rect = plan.ground!);
    const relief = (this.relief = lattice.relief);
    const earth = earthIn(plan);
    this.kinds = Array.from({ length: w * d }, (_, at) => {
      const [i, j] = this.cell(at);
      return earth(i, j) === null
        ? null
        : !relief.hostile(i, j)
          ? "firm"
          : relief.steep(i, j)
            ? "steep"
            : null;
    });
    this.lands = this.pieces();
    this.sound = new Set(
      this.lands.filter((one) => this.isSound(one)).flatMap((one) => [...one]),
    );
  }

  cell(at: number): readonly [i: number, j: number] {
    const { x, z, w } = this.rect;
    return [x + (at % w), z + Math.floor(at / w)];
  }

  /** La voisine de ce côté ; nulle si l'on n'y va pas */
  next(at: number, [dx, dz]: Way): number | null {
    const { w, d } = this.rect;
    const [i, j] = [(at % w) + dx, Math.floor(at / w) + dz];
    const to = j * w + i;
    const inside = i >= 0 && j >= 0 && i < w && j < d;
    return inside && this.kinds[to] ? to : null;
  }

  /** De combien on monte en passant de ce côté : le plus haut des deux bouts (m) */
  rise(at: number, way: Way): number {
    const [dx, dz] = way;
    const [a, b] = this.edge(at, way);
    const [c, e] = this.edge(this.next(at, way)!, [-dx, -dz] as const as Way);
    return Math.max(c! - a!, e! - b!);
  }

  /** Où l'on arrive depuis ces cases en marchant, en glissant et en tombant */
  falls(from: Iterable<number>): ReadonlySet<number> {
    const found = new Set(from);
    for (const at of found) {
      for (const way of WAYS) {
        const to = this.next(at, way);
        if (to !== null && !found.has(to) && this.drops(at, way, to)) {
          found.add(to);
        }
      }
    }
    return found;
  }

  private drops(at: number, way: Way, to: number): boolean {
    if (this.rise(at, way) > STRIDE) {
      return false;
    }
    /** Le milieu de ce côté, par rapport à celui de la case : ce qui est raide se descend */
    const beside = (cell: number, [dx, dz]: Way) => {
      const [i, j] = this.cell(cell);
      const [a, b] = this.edge(cell, [dx, dz] as Way);
      return (a! + b!) / 2 - this.relief.heightAt(i + 0.5, j + 0.5);
    };
    const back = [-way[0], -way[1]] as const as Way;
    return (
      (this.kinds[at] === "firm" || beside(at, way) <= 0) &&
      (this.kinds[to] === "firm" || beside(to, back) >= 0)
    );
  }

  /** Les deux bouts de ce côté de la case (m) */
  private edge(at: number, [dx, dz]: Way): readonly [number, number] {
    const [nw, ne, sw, se] = this.relief.cornersOf(...this.cell(at));
    return dx > 0 ? [ne, se] : dx < 0 ? [nw, sw] : dz > 0 ? [sw, se] : [nw, ne];
  }

  private pieces(): readonly ReadonlySet<number>[] {
    const seen = new Set<number>();
    const found: ReadonlySet<number>[] = [];
    this.kinds.forEach((kind, first) => {
      if (kind !== "firm" || seen.has(first)) {
        return;
      }
      const land = new Set([first]);
      for (const at of land) {
        for (const way of WAYS) {
          const to = this.next(at, way);
          if (
            to !== null &&
            this.kinds[to] === "firm" &&
            Math.abs(this.rise(at, way)) <= STRIDE
          ) {
            land.add(to);
          }
        }
      }
      land.forEach((at) => seen.add(at));
      found.push(land);
    });
    return found;
  }

  /** On va de là partout, et on y revient : quelques places suffisent à le savoir */
  private isSound(land: ReadonlySet<number>): boolean {
    const { floor } = this;
    const spots = [...land].flatMap((at) => {
      const [i, j] = this.cell(at);
      const level = floor.lattice.cell(0, i, j) ? 0 : 1;
      return floor.at({ x: i + 0.75, z: j + 0.75, level }) ?? [];
    });
    const count = Math.min(TASTED, spots.length);
    return Array.from({ length: count }, (_, k) =>
      Math.floor(((k + 0.5) * spots.length) / count),
    ).some((k) => floor.sound(spots[k]!));
  }
}

const known = new WeakMap<Floor, Terrain>();
function terrainOf(floor: Floor): Terrain {
  const found = known.get(floor) ?? new Terrain(floor);
  known.set(floor, found);
  return found;
}

/** Les creux où l'on tombe et d'où l'on ne ressort pas */
export function pitsOf(floor: Floor): readonly Pit[] {
  if (floor.lattice.relief.flat || !floor.plan.ground) {
    return [];
  }
  const terrain = terrainOf(floor);
  const { lands, sound } = terrain;
  const under = terrain.falls(sound);
  const holes = lands.flatMap((cells) => {
    const [first] = cells;
    if (sound.has(first!) || !under.has(first!)) {
      return [];
    }
    // (d'une terrasse, on redescend)
    const falls = terrain.falls(cells);
    return [...falls].some((at) => sound.has(at)) ? [] : [{ cells, falls }];
  });
  // (un replat au milieu d'une pente n'est pas une fosse de plus)
  return holes
    .filter(
      ({ cells, falls }) =>
        cells.size >= SMALL ||
        !holes.some((one) => one.cells !== cells && meets(one.cells, falls)),
    )
    .map(({ cells }) => ({ at: heartOf(terrain, cells), cells }));
}

const meets = (a: ReadonlySet<number>, b: ReadonlySet<number>): boolean =>
  [...a].some((at) => b.has(at));

/** La case de ce sol la plus proche de son milieu */
function heartOf(terrain: Terrain, cells: ReadonlySet<number>): Place {
  const all = [...cells].map((at) => terrain.cell(at));
  const middle = [0, 1].map(
    (k) => all.reduce((sum, one) => sum + one[k]!, 0) / all.length,
  );
  const far = (one: readonly number[]) =>
    Math.hypot(one[0]! - middle[0]!, one[1]! - middle[1]!);
  const [x, z] = all.reduce((a, b) => (far(b) < far(a) ? b : a));
  return placeAt({ x: x + 0.5, z: z + 0.5, level: 0 });
}

/** Un bout droit de son bord, vu du fond : par où l'on sortirait */
interface Side {
  readonly way: Way;
  /** Ses cases du fond, à la suite */
  readonly cells: readonly number[];
  /** Au-dessus, on va partout */
  readonly open: boolean;
}

/** Tous ses bords, sauf ceux d'une salle, de l'eau et du terrain */
function sidesOf(terrain: Terrain, pit: Pit): readonly Side[] {
  return WAYS.flatMap((way): Side[] => {
    const along: Way = way[0] === 0 ? [1, 0] : [0, 1];
    const isEdge = (at: number | null): at is number => {
      const to =
        at !== null && pit.cells.has(at) ? terrain.next(at, way) : null;
      return to !== null && !pit.cells.has(to) && terrain.rise(at!, way) > 0;
    };
    const back = [-along[0], -along[1]] as const as Way;
    return [...pit.cells]
      .filter((at) => isEdge(at) && !isEdge(terrain.next(at, back)))
      .map((first) => {
        const cells = [first];
        for (
          let at = terrain.next(first, along);
          isEdge(at);
          at = terrain.next(at, along)
        ) {
          cells.push(at);
        }
        const above = terrain.next(cells[cells.length >> 1]!, way)!;
        return { way, cells, open: terrain.sound.has(above) };
      });
  });
}

/** Un essai, et ce qu'il vaut */
interface Try {
  readonly worth: number;
  readonly plan: () => Blueprint;
}
const best = (all: readonly Try[]): readonly (() => Blueprint)[] =>
  [...all].sort((a, b) => b.worth - a.worth).map(({ plan }) => plan);

/** Combien d'objets sont là */
const cluttered = ({ things = [] }: Blueprint, { x, z, w, d }: Rect): number =>
  things.filter(
    (one) => one.x > x && one.x < x + w && one.z > z && one.z < z + d,
  ).length;

/** Les cartes avec une rampe qui en sort : dans la fosse d'abord, sinon taillée dans son bord */
export function rampsOut(floor: Floor, pit: Pit): readonly (() => Blueprint)[] {
  const { plan } = floor;
  const terrain = terrainOf(floor);
  const tried = new Map<string, Try>();
  for (const { way, cells, open } of sidesOf(terrain, pit)) {
    const wide = Math.min(WIDE, cells.length);
    // (au milieu de ce bord, puis à ses deux bouts)
    const last = cells.length - wide;
    for (const k of new Set([last >> 1, 0, last])) {
      const [i, j] = terrain.cell(cells[k]!);
      for (const outer of [false, true]) {
        const ramp = settleRamp(plan, rampAt(i, j, way, wide, outer));
        const { x, z, w, d } = ramp.ramp;
        if (ramp.refusal) {
          continue;
        }
        const long = way[0] === 0 ? d : w;
        const worth =
          (open ? 4 : 0) +
          Math.min(long, 6) / 3 +
          (outer ? 0 : 1) +
          (k === last >> 1 ? 0.5 : 0) -
          2 * cluttered(plan, ramp.ramp);
        tried.set([x, z, w, d].join(), {
          ...{ worth, plan: () => putLand(plan, "ramp", ramp.ramp) },
        });
      }
    }
  }
  return best([...tried.values()]);
}

/** Deux cases de rampe à ce bord, dedans ou dehors : `settleRamp` lui donne sa longueur */
function rampAt(
  i: number,
  j: number,
  [dx, dz]: Way,
  wide: number,
  outer: boolean,
): Ramp {
  // (la première case de la rampe, et la dernière)
  const [from, to] = outer ? [1, 2] : [-1, 0];
  const [a, b] = [from, to].map((k) => [i + k * dx, j + k * dz] as const);
  return {
    x: Math.min(a![0], b![0]),
    z: Math.min(a![1], b![1]),
    w: dx === 0 ? wide : 2,
    d: dz === 0 ? wide : 2,
    to: dx > 0 ? "e" : dx < 0 ? "w" : dz > 0 ? "s" : "n",
  };
}

/** Les cartes où l'un de ses bords est adouci, le plus large d'abord */
export function slopesOut(
  floor: Floor,
  pit: Pit,
): readonly (() => Blueprint)[] {
  const terrain = terrainOf(floor);
  return best(
    sidesOf(terrain, pit).map(({ way: [dx, dz], cells, open }): Try => {
      const [i, j] = terrain.cell(cells[cells.length >> 1]!);
      const spot = (k: number) => ({
        ...{ x: i + 0.5 + k * dx, z: j + 0.5 + k * dz },
      });
      const { x, z } = spot(0.5);
      const around = { x: x - 4, z: z - 4, w: 8, d: 8 };
      return {
        worth:
          (open ? 8 : 0) +
          Math.min(cells.length, 8) -
          cluttered(floor.plan, around),
        plan: () => brushed(floor.plan, "soft", spot(-1.5), spot(2.5), 3, 1),
      };
    }),
  );
}
