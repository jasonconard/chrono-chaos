import { HALF, type Rect, STOREY, flightRect } from "./blueprint";
import { postsOf } from "./build-room";
import type { Axis, Built, Lattice } from "./lattice";
import type { Box } from "./shapes";
import { landing } from "./stairs";
import { solidsOf } from "./thing-box";

/** Le pas de la grille (m) */
const STEP = 0.25;
/** Ce qui arrête quelqu'un debout, entre ces deux hauteurs (m) */
const BODY = [0.1, 1.9] as const;
/** On entre dans une salle à cette distance de son bord (m) */
const ENTRY = 1;
/** De quoi passer de chaque côté : 1,5 m de large ; au plus juste, là où c'est étroit (m) */
const WIDTHS = [0.75, 0.4] as const;

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Par où l'on entre dans cette salle : portes, passages ouverts et escaliers */
export function entriesOf(
  lattice: Lattice,
  { x, z, w, d }: Rect,
  level: number,
): Spot[] {
  const found: Spot[] = [];
  for (const axis of ["x", "z"] as readonly Axis[]) {
    const long = axis === "x" ? w : d;
    const kindAt = (line: number, k: number) =>
      axis === "x"
        ? lattice.edge(level, "x", x + k, line)
        : lattice.edge(level, "z", line, z + k);
    const lines = axis === "x" ? [z, z + d] : [x, x + w];
    lines.forEach((line, end) => {
      const off = line + (end === 0 ? ENTRY : -ENTRY);
      let from = 0;
      for (let k = 0; k < long; k++) {
        const { kind, part } = kindAt(line, k);
        const next = k + 1 < long ? kindAt(line, k + 1) : null;
        const open = kind === "door" || kind === "arch" || kind === "none";
        const more = open && next?.kind === kind && next.part !== 0;
        const wide = kind === "none" && next?.kind === "none";
        if (open && !more && !wide) {
          const start = kind === "none" ? from : k - (part === 1 ? 1 : 0);
          const middle = (start + k + 1) / 2;
          found.push(
            axis === "x"
              ? { x: x + middle, z: off }
              : { x: off, z: z + middle },
          );
        }
        if (!wide) {
          from = k + 1;
        }
      }
    });
  }
  for (const flight of lattice.plan.flights ?? []) {
    const { level: low = 0 } = flight;
    if (low === level || low === level - 1) {
      const rect = landing(flight, low !== level);
      found.push({ x: rect.x + rect.w / 2, z: rect.z + rect.d / 2 });
    }
  }
  return found.filter(
    (one) => one.x > x && one.x < x + w && one.z > z && one.z < z + d,
  );
}

/** Où tient un rond de ce rayon, et ce qu'il relie */
class Layer {
  private readonly w: number;
  private readonly d: number;
  private free: Uint8Array;
  private readonly ends: readonly number[];
  /** À quel ensemble appartient chaque entrée, au départ */
  private readonly groups: readonly number[];

  constructor(
    private readonly rect: Rect,
    private readonly wide: number,
    solids: readonly Box[],
    entries: readonly Spot[],
  ) {
    this.w = rect.w / STEP;
    this.d = rect.d / STEP;
    this.free = this.without(new Uint8Array(this.w * this.d).fill(1), solids);
    this.ends = entries.flatMap((one) => this.near(one));
    this.groups = this.linked(this.free);
  }

  /** Ce qui était relié le reste, avec ces solides en plus */
  keeps(solids: readonly Box[]): boolean {
    const groups = this.linked(this.without(this.free, solids));
    const names = new Map<number, number>();
    return groups.every((group, k) => {
      const before = this.groups[k]!;
      const known = names.get(before);
      names.set(before, known ?? group);
      return group > 0 && (known ?? group) === group;
    });
  }

  add(solids: readonly Box[]): void {
    this.free = this.without(this.free, solids);
  }

  private without(from: Uint8Array, solids: readonly Box[]): Uint8Array {
    const { w, d, wide, rect } = this;
    const free = from.slice();
    const at = (v: number, most: number) =>
      Math.max(0, Math.min(most, Math.floor(v / STEP)));
    for (const [x0, , z0, x1, , z1] of solids) {
      const [i0, i1] = [
        at(x0 - wide - rect.x, w - 1),
        at(x1 + wide - rect.x, w - 1),
      ];
      const [j0, j1] = [
        at(z0 - wide - rect.z, d - 1),
        at(z1 + wide - rect.z, d - 1),
      ];
      for (let j = j0; j <= j1; j++) {
        const z = rect.z + (j + 0.5) * STEP;
        for (let i = i0; i <= i1; i++) {
          const x = rect.x + (i + 0.5) * STEP;
          const far = Math.hypot(
            Math.max(x0 - x, 0, x - x1),
            Math.max(z0 - z, 0, z - z1),
          );
          if (far < wide) {
            free[j * w + i] = 0;
          }
        }
      }
    }
    return free;
  }

  /** La place libre la plus proche de cette entrée ; rien si elle est déjà bouchée */
  private near({ x, z }: Spot): number[] {
    const { w, d, rect, free } = this;
    let [best, far] = [-1, 0.5];
    for (let k = 0; k < w * d; k++) {
      const i = rect.x + ((k % w) + 0.5) * STEP;
      const j = rect.z + (Math.floor(k / w) + 0.5) * STEP;
      const off = Math.hypot(i - x, j - z);
      if (free[k] && off < far) {
        [best, far] = [k, off];
      }
    }
    return best < 0 ? [] : [best];
  }

  /** Le numéro de l'ensemble de chaque entrée ; 0 si elle est bouchée */
  private linked(free: Uint8Array): number[] {
    const { w, d } = this;
    const group = new Int32Array(w * d);
    return this.ends.map((end, k) => {
      if (!free[end]) {
        return 0;
      }
      if (!group[end]) {
        const open = [end];
        group[end] = k + 1;
        for (let at = open.pop(); at !== undefined; at = open.pop()) {
          const i = at % w;
          for (const next of [
            i > 0 ? at - 1 : -1,
            i < w - 1 ? at + 1 : -1,
            at - w,
            at + w,
          ]) {
            if (next >= 0 && next < w * d && free[next] && !group[next]) {
              group[next] = k + 1;
              open.push(next);
            }
          }
        }
      }
      return group[end]!;
    });
  }
}

/** Le chemin d'une porte à l'autre dans une salle, qu'un meuble de plus ne doit pas couper */
export class Lanes {
  private readonly layers: readonly Layer[];
  private readonly base: number;

  constructor(
    lattice: Lattice,
    hall: Pick<Built, "x" | "z" | "w" | "d" | "level">,
    /** D'autres endroits qu'on doit pouvoir rejoindre */
    more: readonly Spot[] = [],
  ) {
    const { x, z, w, d, level } = hall;
    this.base = level * STOREY;
    const walls: Box[] = [];
    const wall = (x0: number, z0: number, x1: number, z1: number) =>
      walls.push([
        ...([x0 - HALF, 0, z0 - HALF] as const),
        ...([x1 + HALF, 1, z1 + HALF] as const),
      ]);
    for (let k = 0; k < w; k++) {
      for (const j of [z, z + d]) {
        if (lattice.edge(level, "x", x + k, j).kind !== "none") {
          wall(x + k, j, x + k + 1, j);
        }
      }
    }
    for (let k = 0; k < d; k++) {
      for (const i of [x, x + w]) {
        if (lattice.edge(level, "z", i, z + k).kind !== "none") {
          wall(i, z + k, i, z + k + 1);
        }
      }
    }
    const { flights = [], things = [] } = lattice.plan;
    const stairs = flights
      .filter(({ level: low = 0 }) => low === level || low === level - 1)
      .map((flight): Box => {
        const one = flightRect(flight);
        return [one.x, 0, one.z, one.x + one.w, 1, one.z + one.d];
      });
    const posts = postsOf(lattice)
      .filter(({ y }) => Math.abs(y - this.base) < 1)
      .map((one): Box => [one.x, 0, one.z, one.x, 1, one.z]);
    const solids = [
      ...[...walls, ...stairs, ...posts],
      ...this.low(things.flatMap(solidsOf)),
    ];
    const entries = [...entriesOf(lattice, hall, level), ...more];
    this.layers = WIDTHS.map((wide) => new Layer(hall, wide, solids, entries));
  }

  /** On passe encore partout avec ces solides en plus */
  keeps(boxes: readonly Box[]): boolean {
    const low = this.low(boxes);
    return low.length === 0 || this.layers.every((one) => one.keeps(low));
  }

  add(boxes: readonly Box[]): void {
    this.layers.forEach((one) => one.add(this.low(boxes)));
  }

  /** Ceux qui gênent quelqu'un debout à cet étage */
  private low(boxes: readonly Box[]): Box[] {
    const [feet, head] = BODY.map((y) => y + this.base) as [number, number];
    return boxes.filter((box) => box[1] < head && box[4] > feet);
  }
}
