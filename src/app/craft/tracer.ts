import type { Block } from "../sim/room";

/** Côté d'une case de la grille qui range les blocs (m) */
const CELL = 1.25;
const TINY = 1e-5;

/** Dans quel sens monte une rampe : 1 + l'axe (1 : x, 3 : z), négatif à l'envers */
const RISES = { "x+": 1, "x-": -1, "z+": 3, "z-": -3 } as const;
/** À la place : un terrain en pente, dont les coins sont dans `corners` */
const LAND = 2;

/**
 * Des rayons de lumière parmi les blocs d'une arène. Les mêmes blocs arrêtent les
 * balles : la lumière ne traverse donc jamais un mur, et il n'y a rien à préparer. Un
 * rayon parti de l'intérieur d'un bloc l'ignore : c'est un point de l'objet lui-même.
 */
export class Tracer {
  private readonly boxes: Float64Array;
  /** Pour une rampe, 1 + l'axe, négatif si elle monte à l'envers ; 0 : une boîte */
  private readonly ramps: Int8Array;
  private readonly corners: Float64Array;
  private readonly start: Int32Array;
  private readonly items: Int32Array;
  private readonly seen: Int32Array;
  private readonly low: readonly [number, number, number];
  private readonly size: readonly [number, number, number];
  private ray = 0;
  /**
   * La face que `cast` a touchée : 2 × l'axe, plus 1 si le rayon allait vers le
   * positif (il touche alors la face basse) ; la pente d'une rampe compte pour son dessus
   */
  side = 0;
  private face = 0;

  constructor(all: readonly Block[]) {
    const blocks = all.filter(({ open, edge }) => !open && !edge);
    const count = blocks.length;
    this.boxes = new Float64Array(6 * count);
    this.ramps = new Int8Array(count);
    this.seen = new Int32Array(count);
    this.corners = new Float64Array(4 * count);
    blocks.forEach(({ min, max, rise, corners }, i) => {
      this.boxes.set([...min, ...max], 6 * i);
      this.ramps[i] = corners ? LAND : rise ? RISES[rise] : 0;
      this.corners.set(corners ?? [], 4 * i);
    });
    const low = [0, 1, 2].map(
      (k) => Math.min(0, ...blocks.map(({ min }) => min[k]!)) - 0.01,
    );
    const size = [0, 1, 2].map((k) => {
      const top = Math.max(0, ...blocks.map(({ max }) => max[k]!)) + 0.01;
      return Math.max(1, Math.ceil((top - low[k]!) / CELL));
    });
    this.low = low as [number, number, number];
    this.size = size as [number, number, number];
    const cells = size[0]! * size[1]! * size[2]!;
    const visit = (put: (cell: number, block: number) => void) =>
      blocks.forEach(({ min, max }, i) => {
        const at = (v: number, k: number) =>
          Math.min(size[k]! - 1, Math.max(0, Math.floor((v - low[k]!) / CELL)));
        for (let c = at(min[2], 2); c <= at(max[2], 2); c++) {
          for (let b = at(min[1], 1); b <= at(max[1], 1); b++) {
            for (let a = at(min[0], 0); a <= at(max[0], 0); a++) {
              put((c * size[1]! + b) * size[0]! + a, i);
            }
          }
        }
      });
    this.start = new Int32Array(cells + 1);
    visit((cell) => this.start[cell + 1]!++);
    for (let i = 0; i < cells; i++) {
      this.start[i + 1]! += this.start[i]!;
    }
    const fill = this.start.slice();
    this.items = new Int32Array(this.start[cells]!);
    visit((cell, block) => (this.items[fill[cell]!++] = block));
  }

  /** Ce point est-il dans la matière ? */
  inside(x: number, y: number, z: number): boolean {
    const { low, size, start, items } = this;
    const a = Math.floor((x - low[0]) / CELL);
    const b = Math.floor((y - low[1]) / CELL);
    const c = Math.floor((z - low[2]) / CELL);
    if (
      a < 0 ||
      b < 0 ||
      c < 0 ||
      a >= size[0] ||
      b >= size[1] ||
      c >= size[2]
    ) {
      return false;
    }
    const cell = (c * size[1] + b) * size[0] + a;
    for (let i = start[cell]!; i < start[cell + 1]!; i++) {
      if (this.holds(items[i]!, x, y, z)) {
        return true;
      }
    }
    return false;
  }

  private holds(block: number, x: number, y: number, z: number): boolean {
    const { boxes, ramps } = this;
    const o = 6 * block;
    if (
      x <= boxes[o]! + TINY ||
      x >= boxes[o + 3]! - TINY ||
      y <= boxes[o + 1]! + TINY ||
      y >= boxes[o + 4]! - TINY ||
      z <= boxes[o + 2]! + TINY ||
      z >= boxes[o + 5]! - TINY
    ) {
      return false;
    }
    return ramps[block] === 0 || y < this.top(block, x, z) - TINY;
  }

  /** La hauteur d'une rampe, ou d'un terrain en pente, à cet endroit */
  private top(block: number, x: number, z: number): number {
    const { boxes, ramps } = this;
    const o = 6 * block;
    const way = ramps[block]!;
    if (way === LAND) {
      const q = 4 * block;
      const ne = this.corners[q + 1]!;
      const sw = this.corners[q + 2]!;
      const [u, v] = this.within(block, x, z);
      if (u + v <= 1) {
        const nw = this.corners[q]!;
        return nw + u * (ne - nw) + v * (sw - nw);
      }
      const se = this.corners[q + 3]!;
      return se + (1 - u) * (sw - se) + (1 - v) * (ne - se);
    }
    const k = Math.abs(way) - 1;
    const at = k === 0 ? x : z;
    const [from, to] = [boxes[o + k]!, boxes[o + 3 + k]!];
    const share = (at - from) / (to - from);
    const [low, high] = [boxes[o + 1]!, boxes[o + 4]!];
    return low + (high - low) * (way > 0 ? share : 1 - share);
  }

  /** Où tombe ce point dans un bloc vu de haut, de 0 à 1 */
  private within(block: number, x: number, z: number): [number, number] {
    const { boxes } = this;
    const o = 6 * block;
    const [x0, z0] = [boxes[o]!, boxes[o + 2]!];
    return [(x - x0) / (boxes[o + 3]! - x0), (z - z0) / (boxes[o + 5]! - z0)];
  }

  /** À quelle distance ce rayon touche un bloc ; infinie s'il va plus loin que `far` */
  cast(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    far: number,
  ): number {
    return this.trace(x, y, z, dx, dy, dz, far, false);
  }

  /** Quelque chose se trouve-t-il sur ce chemin ? (plus vite que `cast`) */
  blocked(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    far: number,
  ): boolean {
    return this.trace(x, y, z, dx, dy, dz, far, true) < Infinity;
  }

  private trace(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    far: number,
    any: boolean,
  ): number {
    const { low, size, start, items, seen } = this;
    const [wide, high] = size;
    const ray = ++this.ray;
    // L'entrée dans la grille
    let from = 0;
    let to = far;
    for (let k = 0; k < 3; k++) {
      const o = (k === 0 ? x : k === 1 ? y : z) - low[k]!;
      const d = k === 0 ? dx : k === 1 ? dy : dz;
      const span = size[k]! * CELL;
      if (Math.abs(d) < 1e-9) {
        if (o < 0 || o > span) {
          return Infinity;
        }
        continue;
      }
      const [a, b] =
        d > 0 ? [-o / d, (span - o) / d] : [(span - o) / d, -o / d];
      from = Math.max(from, a);
      to = Math.min(to, b);
    }
    // (écrit ainsi, un rayon mal formé s'arrête là)
    if (!(from <= to)) {
      return Infinity;
    }
    const cellAt = (o: number, d: number, k: number) =>
      Math.min(
        size[k]! - 1,
        Math.max(0, Math.floor((o + d * (from + 1e-7) - low[k]!) / CELL)),
      );
    let [a, b, c] = [cellAt(x, dx, 0), cellAt(y, dy, 1), cellAt(z, dz, 2)];
    const [sa, sb, sc] = [dx > 0 ? 1 : -1, dy > 0 ? 1 : -1, dz > 0 ? 1 : -1];
    const next = (
      o: number,
      d: number,
      k: number,
      cell: number,
      step: number,
    ) =>
      Math.abs(d) < 1e-9
        ? Infinity
        : (low[k]! + (cell + (step > 0 ? 1 : 0)) * CELL - o) / d;
    let ta = next(x, dx, 0, a, sa);
    let tb = next(y, dy, 1, b, sb);
    let tc = next(z, dz, 2, c, sc);
    const da = Math.abs(CELL / dx);
    const db = Math.abs(CELL / dy);
    const dc = Math.abs(CELL / dz);
    let best = Infinity;
    for (;;) {
      const cell = (c * high + b) * wide + a;
      for (let i = start[cell]!; i < start[cell + 1]!; i++) {
        const block = items[i]!;
        if (seen[block] !== ray) {
          seen[block] = ray;
          const t = this.hit(block, x, y, z, dx, dy, dz);
          if (t < best && t <= far) {
            best = t;
            this.side = this.face;
            if (any) {
              return t;
            }
          }
        }
      }
      const edge = Math.min(ta, tb, tc);
      if (best <= edge || edge > to) {
        return best;
      }
      if (ta === edge) {
        a += sa;
        ta += da;
        if (a < 0 || a >= size[0]) return best;
      } else if (tb === edge) {
        b += sb;
        tb += db;
        if (b < 0 || b >= size[1]) return best;
      } else {
        c += sc;
        tc += dc;
        if (c < 0 || c >= size[2]) return best;
      }
    }
  }

  /** Où ce rayon entre dans un bloc ; infini s'il le manque, ou s'il en part */
  private hit(
    block: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
  ): number {
    const { boxes, ramps } = this;
    const o = 6 * block;
    let near = -Infinity;
    let far = Infinity;
    for (let k = 0; k < 3; k++) {
      const p = k === 0 ? x : k === 1 ? y : z;
      const d = k === 0 ? dx : k === 1 ? dy : dz;
      const min = boxes[o + k]!;
      const max = boxes[o + 3 + k]!;
      if (Math.abs(d) < 1e-9) {
        if (p <= min || p >= max) {
          return Infinity;
        }
        continue;
      }
      const t0 = (min - p) / d;
      const t1 = (max - p) / d;
      const enter = Math.min(t0, t1);
      if (enter > near) {
        near = enter;
        this.face = 2 * k + (d > 0 ? 1 : 0);
      }
      far = Math.min(far, Math.max(t0, t1));
    }
    if (near >= far - 1e-7 || far <= TINY) {
      return Infinity;
    }
    if (ramps[block] === 0) {
      return near < -TINY ? Infinity : Math.max(near, 0);
    }
    return this.slope(block, x, y, z, dx, dy, dz, near, far);
  }

  /** La même chose pour une rampe : la boîte, moins ce qui est au-dessus de la pente */
  private slope(
    block: number,
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    near: number,
    far: number,
  ): number {
    // Hauteur au-dessus de la pente, le long du rayon : une droite, ou deux
    const above = (t: number) =>
      y + dy * t - this.top(block, x + dx * t, z + dz * t);
    const [start, end] = [Math.max(near, 0), far];
    const [one, two] = [above(start), above(end)];
    if (one <= TINY) {
      // (dedans dès l'entrée : par un flanc, ou parti de l'intérieur)
      return near < -TINY ? Infinity : start;
    }
    this.face = 2;
    const meet = (a: number, high: number, b: number, low: number) =>
      low >= 0 ? Infinity : a + ((b - a) * high) / (high - low);
    if (this.ramps[block] === LAND) {
      // (le pli entre les deux triangles)
      const [u0, v0] = this.within(block, x, z);
      const [u1, v1] = this.within(block, x + dx, z + dz);
      const fold = (1 - u0 - v0) / (u1 + v1 - u0 - v0);
      if (fold > start && fold < end) {
        const middle = above(fold);
        const first = meet(start, one, fold, middle);
        return first < Infinity ? first : meet(fold, middle, end, two);
      }
    }
    return meet(start, one, end, two);
  }
}
