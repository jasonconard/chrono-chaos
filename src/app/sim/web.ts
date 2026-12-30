import type { Block } from "./room";
import { UP, type Vec as Point } from "./surface";
import type { Guard } from "./ways";

/**
 * Où Veuve Filandre peut marcher : le sol, les façades et les plafonds. Des points tous les
 * mètres sur les faces des blocs, reliés entre voisins : rien à tracer à la main.
 */
export const WEB = {
  /** Entre deux points (m), et le plus loin où deux points se touchent */
  ...{ cell: 1, link: 1.55 },
  /** La place qu'il lui faut, debout sur sa surface : hauteur, demi-largeur (m) */
  ...{ tall: 1.95, wide: 0.4 },
  /** Ses doigts passent au-dessus de ce qui dépasse aussi peu (m) */
  skim: 0.3,
  /** Au sol, un mètre lui coûte autant : elle préfère les murs */
  low: 2.2,
} as const;

/** Un point d'une surface ; `n` : vers où elle regarde */
export interface Hold extends Point {
  readonly n: Point;
}

type Face = readonly [axis: 0 | 1 | 2, way: 1 | -1];
const FACES: readonly Face[] = [
  ...([
    [1, 1],
    [1, -1],
  ] as const),
  ...([
    [0, 1],
    [0, -1],
    [2, 1],
    [2, -1],
  ] as const),
];
/** Taille d'un casier pour retrouver les voisins (m) */
const BIN = 2;

export class Web {
  readonly holds: readonly Hold[];
  private readonly next: readonly (readonly number[])[];
  private readonly bins = new Map<number, number[]>();
  private readonly solids: ReadonlyMap<number, readonly Block[]>;
  private readonly cost: Float64Array;
  private readonly from: Int32Array;
  private readonly heap: number[] = [];
  private readonly rank: Float64Array;

  constructor(
    blocks: readonly Block[],
    /** Les passages qu'un talisman ferme */
    private readonly wards: readonly Guard[] = [],
  ) {
    const real = blocks.filter(({ edge, sweep }) => !edge && !sweep);
    this.solids = shelve(real);
    const holds: Hold[] = [];
    const taken = new Set<string>();
    for (const block of real) {
      this.cover(block, holds, taken);
    }
    // (on ne garde que ce qui tient ensemble : la plus grande toile)
    const next = this.tie(holds);
    const kept = largest(next);
    const rank = new Map(kept.map((old, i) => [old, i]));
    this.holds = kept.map((old) => holds[old]!);
    this.next = kept.map((old) => next[old]!.map((one) => rank.get(one)!));
    this.bins.clear();
    this.holds.forEach((hold, i) => this.stow(hold, i));
    this.cost = new Float64Array(this.holds.length);
    this.rank = new Float64Array(this.holds.length);
    this.from = new Int32Array(this.holds.length);
  }

  /** Les points à moins de `far` de là */
  near({ x, y, z }: Point, far: number): readonly number[] {
    const found: number[] = [];
    const span = Math.ceil(far / BIN);
    const [i, j, k] = [x, y, z].map((v) => Math.floor(v / BIN)) as Triple;
    for (let a = i - span; a <= i + span; a++) {
      for (let b = j - span; b <= j + span; b++) {
        for (let c = k - span; c <= k + span; c++) {
          for (const at of this.bins.get(key(a, b, c)) ?? []) {
            const hold = this.holds[at]!;
            if (Math.hypot(hold.x - x, hold.y - y, hold.z - z) <= far) {
              found.push(at);
            }
          }
        }
      }
    }
    return found;
  }

  /** Le point le plus proche ; -1 s'il n'y en a pas à moins de 4 m */
  closest(at: Point): number {
    let [best, least] = [-1, Infinity];
    for (const far of [1.5, 4]) {
      for (const one of this.near(at, far)) {
        const { x, y, z } = this.holds[one]!;
        const gap = Math.hypot(x - at.x, y - at.y, z - at.z);
        if (gap < least) {
          [best, least] = [one, gap];
        }
      }
      if (best >= 0) {
        break;
      }
    }
    return best;
  }

  /** Vers où regarde la surface où se trouve ce point ; entre deux, à un coin : `before` */
  upAt(at: Point, before: Point = UP): Point {
    let [best, least] = [before, Infinity];
    for (const one of this.near(at, 1.1)) {
      const hold = this.holds[one]!;
      const { n } = hold;
      const off =
        (at.x - hold.x) * n.x + (at.y - hold.y) * n.y + (at.z - hold.z) * n.z;
      const gap = gapOf(hold, at);
      if (Math.abs(off) < 0.1 && gap < least) {
        [best, least] = [n, gap];
      }
    }
    return best;
  }

  /** De quoi y planter ses six doigts : la surface continue tout autour */
  broad(hold: Hold): boolean {
    let around = 0;
    for (const one of this.near(hold, 1.5)) {
      const { n } = this.holds[one]!;
      around +=
        n.x === hold.n.x && n.y === hold.n.y && n.z === hold.n.z ? 1 : 0;
    }
    return around >= 7;
  }

  /** De point en point, d'ici à là-bas ; faux si un talisman l'en empêche */
  path(start: number, end: number, out: number[]): boolean {
    out.length = 0;
    const { cost, from, holds, next, heap } = this;
    if (start < 0 || end < 0) {
      return false;
    }
    cost.fill(Infinity);
    from.fill(-1);
    heap.length = 0;
    cost[start] = 0;
    this.push(start, 0);
    while (heap.length > 0) {
      const at = this.pop();
      if (at === end) {
        for (let one = end; one >= 0; one = from[one]!) {
          out.push(one);
        }
        out.reverse();
        return true;
      }
      const here = holds[at]!;
      for (const to of next[at]!) {
        const there = holds[to]!;
        const low = here.n.y > 0.5 && there.n.y > 0.5 ? WEB.low : 1;
        const sum = cost[at]! + gapOf(here, there) * low;
        if (sum < cost[to]! && !this.barred(here, there)) {
          cost[to] = sum;
          from[to] = at;
          this.push(to, sum + gapOf(there, holds[end]!));
        }
      }
    }
    return false;
  }

  /** Un talisman brûle entre ces deux points */
  private barred(a: Point, b: Point): boolean {
    return this.wards.some(({ min, max, shut }) => {
      if (!shut()) {
        return false;
      }
      return [0, 0.25, 0.5, 0.75, 1].some((k) => {
        const at = [
          a.x + (b.x - a.x) * k,
          ...[a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k],
        ];
        return at.every((v, i) => v >= min[i]! - 0.05 && v <= max[i]! + 0.05);
      });
    });
  }

  /** Rien de solide sur ce segment, à `wide` près */
  open(a: Point, b: Point, wide = 0): boolean {
    const lo = [
      Math.min(a.x, b.x) - wide,
      ...[Math.min(a.y, b.y) - wide, Math.min(a.z, b.z) - wide],
    ] as Triple;
    const hi = [
      Math.max(a.x, b.x) + wide,
      ...[Math.max(a.y, b.y) + wide, Math.max(a.z, b.z) + wide],
    ] as Triple;
    return !this.within(lo, hi).some((block) => pierces(a, b, block, wide));
  }

  /** Les blocs qui touchent cette boîte */
  private within(lo: Triple, hi: Triple): readonly Block[] {
    const found = new Set<Block>();
    eachBin(lo, hi, (i, j, k) => {
      for (const block of this.solids.get(key(i, j, k)) ?? []) {
        const { min, max } = block;
        if ([0, 1, 2].every((n) => min[n]! < hi[n]! && max[n]! > lo[n]!)) {
          found.add(block);
        }
      }
    });
    return [...found];
  }

  /** Les faces d'un bloc, point par point, là où elle a la place de se tenir */
  private cover(block: Block, holds: Hold[], taken: Set<string>): void {
    const { min, max, rise, corners } = block;
    if (rise || corners) {
      return;
    }
    for (const [axis, way] of FACES) {
      const [u, v] = [0, 1, 2].filter((n) => n !== axis) as [number, number];
      if (max[u]! - min[u]! < 0.3 || max[v]! - min[v]! < 0.3) {
        continue;
      }
      const flat = way > 0 ? max[axis] : min[axis];
      for (const a of ticks(min[u]!, max[u]!)) {
        for (const b of ticks(min[v]!, max[v]!)) {
          const at = [0, 0, 0];
          at[axis] = flat + way * 0.02;
          at[u] = a;
          at[v] = b;
          const name = [axis, way, ...at.map((n) => n.toFixed(1))].join();
          if (!taken.has(name) && this.roomy(at as Triple, axis, way)) {
            taken.add(name);
            const n = [0, 0, 0];
            n[axis] = way;
            holds.push({
              ...{ x: at[0]!, y: at[1]!, z: at[2]! },
              n: { x: n[0]!, y: n[1]!, z: n[2]! },
            });
          }
        }
      }
    }
  }

  /** Elle tient debout là, perpendiculaire à la surface */
  private roomy(at: Triple, axis: number, way: number): boolean {
    const [lo, hi] = [[...at], [...at]] as [Triple, Triple];
    for (let n = 0; n < 3; n++) {
      if (n === axis) {
        const [a, b] = [at[n]! + way * WEB.skim, at[n]! + way * WEB.tall];
        [lo[n], hi[n]] = [Math.min(a, b), Math.max(a, b)];
      } else {
        lo[n]! -= WEB.wide;
        hi[n]! += WEB.wide;
      }
    }
    return this.within(lo, hi).length === 0;
  }

  /** Relie les voisins : sur la même face, ou d'une face à l'autre au coin */
  private tie(holds: readonly Hold[]): readonly (readonly number[])[] {
    holds.forEach((hold, i) => this.stow(hold, i));
    const next = holds.map((): number[] => []);
    holds.forEach((a, i) => {
      const [p, q, r] = [a.x, a.y, a.z].map((v) =>
        Math.floor(v / BIN),
      ) as Triple;
      for (let x = p - 1; x <= p + 1; x++) {
        for (let y = q - 1; y <= q + 1; y++) {
          for (let z = r - 1; z <= r + 1; z++) {
            for (const j of this.bins.get(key(x, y, z)) ?? []) {
              if (j > i && this.linked(a, holds[j]!)) {
                next[i]!.push(j);
                next[j]!.push(i);
              }
            }
          }
        }
      }
    });
    return next;
  }

  private linked(a: Hold, b: Hold): boolean {
    if (
      gapOf(a, b) > WEB.link ||
      a.n.x * b.n.x + a.n.y * b.n.y + a.n.z * b.n.z < -0.5
    ) {
      return false;
    }
    // (son corps passe : on regarde à hauteur des hanches, au-dessus de l'arête)
    const lift = 0.75;
    const up = ({ x, y, z, n }: Hold) => ({
      ...{ x: x + n.x * lift, y: y + n.y * lift, z: z + n.z * lift },
    });
    return this.open(up(a), up(b), 0.12);
  }

  private stow({ x, y, z }: Point, i: number): void {
    const [a, b, c] = [x, y, z].map((v) => Math.floor(v / BIN)) as Triple;
    const name = key(a, b, c);
    const bin = this.bins.get(name);
    if (bin) {
      bin.push(i);
    } else {
      this.bins.set(name, [i]);
    }
  }

  private push(at: number, value: number): void {
    const { heap, rank } = this;
    rank[at] = value;
    let i = heap.push(at) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (rank[heap[up]!]! <= value) {
        break;
      }
      heap[i] = heap[up]!;
      i = up;
    }
    heap[i] = at;
  }

  private pop(): number {
    const { heap, rank } = this;
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length > 0) {
      let i = 0;
      for (;;) {
        let kid = i * 2 + 1;
        if (kid >= heap.length) {
          break;
        }
        if (
          kid + 1 < heap.length &&
          rank[heap[kid + 1]!]! < rank[heap[kid]!]!
        ) {
          kid++;
        }
        if (rank[heap[kid]!]! >= rank[last]!) {
          break;
        }
        heap[i] = heap[kid]!;
        i = kid;
      }
      heap[i] = last;
    }
    return top;
  }
}

type Triple = [number, number, number];

export const gapOf = (a: Point, b: Point): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Les graduations de la carte entre ces deux bords ; une petite face a la sienne */
function ticks(from: number, to: number): readonly number[] {
  const list: number[] = [];
  const first = Math.ceil((from + 0.2) / WEB.cell - 0.5) + 0.5;
  for (let k = first; k * WEB.cell <= to - 0.2; k++) {
    list.push(k * WEB.cell);
  }
  return list.length > 0 ? list : [(from + to) / 2];
}

const key = (i: number, j: number, k: number): number =>
  (i + 512) * 1048576 + (j + 512) * 1024 + k + 512;

function eachBin(
  lo: Triple,
  hi: Triple,
  visit: (i: number, j: number, k: number) => void,
): void {
  const f = (v: number) => Math.floor(v / BIN);
  for (let i = f(lo[0]); i <= f(hi[0]); i++) {
    for (let j = f(lo[1]); j <= f(hi[1]); j++) {
      for (let k = f(lo[2]); k <= f(hi[2]); k++) {
        visit(i, j, k);
      }
    }
  }
}

function shelve(blocks: readonly Block[]): ReadonlyMap<number, Block[]> {
  const shelves = new Map<number, Block[]>();
  for (const block of blocks) {
    eachBin([...block.min], [...block.max], (i, j, k) => {
      const name = key(i, j, k);
      const shelf = shelves.get(name);
      if (shelf) {
        shelf.push(block);
      } else {
        shelves.set(name, [block]);
      }
    });
  }
  return shelves;
}

/** Le segment entre dans ce bloc, épaissi de `wide` */
function pierces(a: Point, b: Point, { min, max }: Block, wide: number) {
  let [enter, leave] = [0, 1];
  const [from, to] = [
    [a.x, a.y, a.z],
    [b.x, b.y, b.z],
  ];
  for (let n = 0; n < 3; n++) {
    const [lo, hi] = [min[n]! - wide, max[n]! + wide];
    const way = to[n]! - from[n]!;
    if (Math.abs(way) < 1e-9) {
      if (from[n]! <= lo || from[n]! >= hi) {
        return false;
      }
      continue;
    }
    const [s, t] = [(lo - from[n]!) / way, (hi - from[n]!) / way];
    enter = Math.max(enter, Math.min(s, t));
    leave = Math.min(leave, Math.max(s, t));
  }
  return enter < leave;
}

/** Le plus grand groupe de points reliés entre eux, dans l'ordre */
function largest(next: readonly (readonly number[])[]): readonly number[] {
  const seen = new Uint8Array(next.length);
  let best: number[] = [];
  next.forEach((_, start) => {
    if (seen[start]) {
      return;
    }
    const group = [start];
    seen[start] = 1;
    for (let n = 0; n < group.length; n++) {
      for (const to of next[group[n]!]!) {
        if (!seen[to]) {
          seen[to] = 1;
          group.push(to);
        }
      }
    }
    best = group.length > best.length ? group : best;
  });
  return best.sort((a, b) => a - b);
}
