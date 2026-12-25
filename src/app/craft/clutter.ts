import { BODY } from "../sim/collide";
import { type Floor, PACE } from "./auto";
import {
  type Blueprint,
  type Joint,
  type Rect,
  STOREY,
  type Thing,
  flightRect,
  isDoorway,
} from "./blueprint";
import { POST, around, postsOf, settle, solidEnd } from "./build-room";
import { type Lattice, crosses, each } from "./lattice";
import { SHAPES } from "./shapes";
import { landing, stands } from "./stairs";

/** Un peu plus large que le corps, comme les chemins (sim/nav.ts) */
const ROUND = BODY.radius + 0.06;
/** La demi-épaisseur d'un mur, et la place qu'il faut à côté (m) */
const WALL = 0.175;
/** On regarde aussi ce qui bouche une porte de l'autre côté (cases) */
const OUTSIDE = 3;

/** Une place de la grille des chemins, où l'on tiendrait sans les meubles */
export interface Nook {
  readonly x: number;
  readonly z: number;
  readonly hall: number;
  /** On y arrive */
  readonly reached: boolean;
  /** Le rang des objets qui la bouchent */
  readonly under: readonly number[];
}

/** Une rangée de la grille : `i` va vers l'est, `j` vers le sud */
const ROW = 4096;
const WAYS = [1, -1, ROW, -ROW];

/** Les poteaux de chaque carte, cherchés une fois */
const known = new WeakMap<Lattice, readonly Rect[][]>();

/** Les poteaux de porche de cet étage */
function postsAt(lattice: Lattice, level: number): readonly Rect[] {
  let posts = known.get(lattice);
  if (!posts) {
    const found: Rect[][] = [];
    for (const { x, y, z } of postsOf(lattice)) {
      const at = Math.round(y / STOREY) - lattice.low;
      const side = 2 * POST;
      (found[at] ??= []).push({ x: x - POST, z: z - POST, w: side, d: side });
    }
    known.set(lattice, (posts = found));
  }
  return posts[level - lattice.low] ?? [];
}

/** Rien de l'appareil ne gêne un corps à cet endroit */
function clear(lattice: Lattice, level: number, x: number, z: number): boolean {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  // (le long d'un escalier, il y a une rampe)
  const along = lattice.plan.flights?.some(
    (one) =>
      (one.level ?? 0) === level &&
      near(flightRect(one), x, z) &&
      !near(landing(one, false), x, z, 0),
  );
  if (
    along ||
    !stands(lattice, level, i, j) ||
    postsAt(lattice, level).some((post) => near(post, x, z))
  ) {
    return false;
  }
  const [u, v] = [x - i, z - j];
  const beside = ROUND + WALL;
  const plain = (kind: Joint) => kind !== "none" && !isDoorway(kind);
  if (
    (v < beside && plain(lattice.edge(level, "x", i, j).kind)) ||
    (1 - v < beside && plain(lattice.edge(level, "x", i, j + 1).kind)) ||
    (u < beside && plain(lattice.edge(level, "z", i, j).kind)) ||
    (1 - u < beside && plain(lattice.edge(level, "z", i + 1, j).kind))
  ) {
    return false;
  }
  // (les coins : le bout d'un mur, le montant d'une porte)
  for (const [a, b] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const) {
    const gap = Math.hypot(
      Math.max(0, Math.abs(u - a) - WALL),
      Math.max(0, Math.abs(v - b) - WALL),
    );
    const post = around(lattice, level, i + a, j + b).some(
      ({ edge, start }) => solidEnd(edge, start) || plain(edge.kind),
    );
    if (gap < ROUND && post) {
      return false;
    }
  }
  return true;
}

/** Ce qu'un objet occupe quand il arrête un corps, et son dessus (m) ; nul s'il se traverse */
export function hullOf(
  thing: Thing,
  level = thing.level ?? 0,
): (Rect & { readonly top: number }) | null {
  const shape = SHAPES[thing.piece];
  if (!shape) {
    return null;
  }
  const floor = level * STOREY;
  // (un grand objet dépasse à l'étage du dessus)
  const boxes = (shape.hull ? [shape.hull] : shape.boxes)
    .map((box) => settle(box, thing))
    .filter(
      ([min, max]) => min[1] < floor + BODY.height && max[1] > floor + 0.01,
    );
  if (boxes.length === 0) {
    return null;
  }
  const low = (k: 0 | 2) => Math.min(...boxes.map(([min]) => min[k]));
  const high = (k: 0 | 1 | 2) => Math.max(...boxes.map(([, max]) => max[k]));
  const [x, z] = [low(0), low(2)];
  return { x, z, w: high(0) - x, d: high(2) - z, top: high(1) };
}

/** Les objets qui dépassent dans ce rectangle, à cet étage */
export const hullsIn = (
  { things = [] }: Blueprint,
  level: number,
  rect: Rect,
): { readonly at: number; readonly hull: Rect }[] =>
  things.flatMap((thing, at) => {
    const hull = hullOf(thing, level);
    return hull && crosses(hull, rect) ? [{ at, hull }] : [];
  });

/** Le sol d'un bout d'étage, place par place, et ce qui l'encombre */
export class Clutter {
  readonly nooks = new Map<number, Nook>();

  constructor(
    private readonly floor: Floor,
    private readonly level: number,
    rect: Rect,
  ) {
    const { lattice, origin, plan } = floor;
    const hulls = hullsIn(plan, level, grown(rect, ROUND));
    const from = (low: number, first: number) =>
      Math.ceil((low - first) / PACE - 1e-6);
    const [i0, j0] = [from(rect.x, origin.x), from(rect.z, origin.z)];
    for (let i = i0; origin.x + i * PACE < rect.x + rect.w; i++) {
      for (let j = j0; origin.z + j * PACE < rect.z + rect.d; j++) {
        const [x, z] = [origin.x + i * PACE, origin.z + j * PACE];
        const reached = !!floor.at({ x, z, level });
        if (i < 0 || j < 0 || (!reached && !clear(lattice, level, x, z))) {
          continue;
        }
        const { hall } = lattice.cell(level, Math.floor(x), Math.floor(z))!;
        const under = reached
          ? []
          : hulls.filter(({ hull }) => near(hull, x, z)).map(({ at }) => at);
        this.nooks.set(i * ROW + j, { x, z, hall, reached, under });
      }
    }
  }

  /** Le sol d'une salle, et ce qu'il y a devant ses portes */
  static of(floor: Floor, hall: number): Clutter {
    const { level, ...rect } = floor.lattice.halls[hall]!;
    return new Clutter(floor, level, grown(rect, OUTSIDE));
  }

  /** Le rang d'une place dans `nooks` */
  key({ x, z }: { readonly x: number; readonly z: number }): number {
    const { origin } = this.floor;
    const [i, j] = [x - origin.x, z - origin.z].map((v) =>
      Math.round(v / PACE),
    );
    return i! * ROW + j!;
  }

  /** Les objets à retirer pour aller au plus grand coin où l'on n'arrive pas ; nul : sans issue */
  blockers(hall: number): readonly number[] | null {
    const goals = this.pocket(hall);
    if (goals.size === 0) {
      return null;
    }
    // Le chemin qui traverse le moins d'objets, depuis là où l'on marche
    const cost = new Map<number, number>();
    const taken = new Map<number, ReadonlySet<number>>();
    const queues: number[][] = [[]];
    const offer = (key: number, through: ReadonlySet<number>) => {
      const count = through.size;
      if (count < (cost.get(key) ?? Infinity)) {
        cost.set(key, count);
        taken.set(key, through);
        (queues[count] ??= []).push(key);
      }
    };
    for (const [key, through] of this.doorsteps()) {
      offer(key, new Set([...this.nooks.get(key)!.under, ...through]));
    }
    for (let count = 0; count < queues.length; count++) {
      const queue = queues[count] ?? [];
      for (let n = 0; n < queue.length; n++) {
        const key = queue[n]!;
        if (cost.get(key) !== count) {
          continue;
        }
        const through = taken.get(key)!;
        if (goals.has(key)) {
          return [...through];
        }
        for (const way of WAYS) {
          const next = this.nooks.get(key + way);
          if (next) {
            const more = next.under.filter((at) => !through.has(at));
            offer(
              key + way,
              more.length > 0 ? new Set([...through, ...more]) : through,
            );
          }
        }
      }
    }
    return null;
  }

  /** Le plus grand morceau de cette salle d'un seul tenant, sans meuble, où l'on n'arrive pas */
  pocket(hall: number): ReadonlySet<number> {
    const left = new Set<number>();
    const covered = new Set<number>();
    this.nooks.forEach((nook, key) => {
      if (nook.hall === hall && !nook.reached) {
        (nook.under.length > 0 ? covered : left).add(key);
      }
    });
    let best = new Set<number>();
    for (const first of left) {
      const piece = new Set([first]);
      for (const key of piece) {
        for (const way of WAYS) {
          if (left.delete(key + way)) {
            piece.add(key + way);
          }
        }
      }
      left.delete(first);
      best = piece.size > best.size ? piece : best;
    }
    // (bourrée de meubles : tout ce qui est dessous)
    return best.size > 0 ? best : covered;
  }

  /**
   * Là où l'on marche déjà, et le bout des escaliers dont on atteint l'autre bout, avec
   * les objets posés sur leurs marches
   */
  private *doorsteps(): Generator<[key: number, through: readonly number[]]> {
    const { floor, level } = this;
    const { plan } = floor;
    const ends = (plan.flights ?? []).flatMap((flight) => {
      const low = flight.level ?? 0;
      const up = level - low;
      if (up !== 0 && up !== 1) {
        return [];
      }
      const other = landing(flight, up === 0);
      let walked = false;
      each(other, (i, j) => {
        const spot = { x: i + 0.75, z: j + 0.75, level: low + 1 - up };
        walked ||= !!floor.at(spot);
      });
      const steps = flightRect(flight);
      const on = [low, low + 1].flatMap((at) => hullsIn(plan, at, steps));
      return walked
        ? [
            {
              end: landing(flight, up === 1),
              steps,
              on: on.map(({ at }) => at),
            },
          ]
        : [];
    });
    for (const [key, { x, z, reached }] of this.nooks) {
      const lands = ends.find(
        ({ end, steps }) => near(end, x, z, 0) && near(steps, x, z, 1),
      );
      if (reached || lands) {
        yield [key, reached ? [] : lands!.on];
      }
    }
  }
}

const grown = ({ x, z, w, d }: Rect, by: number): Rect => ({
  ...{ x: x - by, z: z - by, w: w + 2 * by, d: d + 2 * by },
});

/** À moins de `round` de ce rectangle */
const near = (
  { x, z, w, d }: Rect,
  px: number,
  pz: number,
  round: number = ROUND,
): boolean =>
  Math.hypot(
    px - Math.min(x + w, Math.max(x, px)),
    pz - Math.min(z + d, Math.max(z, pz)),
  ) <= round;
