import { BODY, surfaceAt } from "./collide";
import type { Block } from "./room";

/** Côté d'une case (m) */
const CELL = 0.5;
/** Un peu plus large que le corps : on ne frôle pas les murs */
const CLEAR = BODY.radius + 0.06;
/** Un bot accepte de sauter dans le vide jusqu'à cette hauteur (m) */
const DROP = 2.2;

/**
 * Où marcher dans l'arène : une grille calculée depuis les blocs, une hauteur par
 * case. Rien à dessiner à la main quand l'arène change.
 */
export class Nav {
  private readonly x0: number;
  private readonly z0: number;
  private readonly w: number;
  private readonly h: number;
  /** Hauteur où tenir debout, NaN si c'est impossible */
  private readonly heights: Float32Array;
  // Réutilisés à chaque recherche
  private readonly cost: Float32Array;
  private readonly from: Int32Array;
  private readonly heap: number[] = [];
  private readonly rank: Float32Array;

  constructor(blocks: readonly Block[]) {
    const min = (k: 0 | 2) => Math.min(...blocks.map((b) => b.min[k]));
    const max = (k: 0 | 2) => Math.max(...blocks.map((b) => b.max[k]));
    this.x0 = min(0);
    this.z0 = min(2);
    this.w = Math.ceil((max(0) - this.x0) / CELL);
    this.h = Math.ceil((max(2) - this.z0) / CELL);
    const count = this.w * this.h;
    this.heights = new Float32Array(count);
    this.cost = new Float32Array(count);
    this.rank = new Float32Array(count);
    this.from = new Int32Array(count);
    for (let i = 0; i < count; i++) {
      this.heights[i] = standing(blocks, this.x(i), this.z(i));
    }
    this.keepReachable(blocks);
  }

  x(cell: number): number {
    return this.x0 + ((cell % this.w) + 0.5) * CELL;
  }

  z(cell: number): number {
    return this.z0 + (Math.floor(cell / this.w) + 0.5) * CELL;
  }

  height(cell: number): number {
    return this.heights[cell]!;
  }

  heightAt(x: number, z: number): number {
    return this.heights[this.cell(x, z)] ?? NaN;
  }

  walkable(x: number, z: number): boolean {
    return !Number.isNaN(this.heightAt(x, z));
  }

  eachCell(visit: (cell: number) => void): void {
    this.heights.forEach((y, cell) => {
      if (!Number.isNaN(y)) {
        visit(cell);
      }
    });
  }

  /** Une case libre au hasard ; `pick` : de 0 à 1 */
  anywhere(pick: () => number): number {
    for (let i = 0; i < 60; i++) {
      const cell = Math.floor(pick() * this.heights.length);
      if (!Number.isNaN(this.heights[cell])) {
        return cell;
      }
    }
    return 0;
  }

  /** Écrit dans `out` les cases du départ à l'arrivée (A*) */
  path(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    out: number[],
  ): boolean {
    out.length = 0;
    const start = this.near(fromX, fromZ);
    const goal = this.near(toX, toZ);
    if (start < 0 || goal < 0) {
      return false;
    }
    const { cost, from, rank, heap } = this;
    cost.fill(Infinity);
    heap.length = 0;
    cost[start] = 0;
    from[start] = -1;
    rank[start] = 0;
    this.push(start);
    while (heap.length > 0) {
      const cell = this.pop();
      if (cell === goal) {
        for (let c = goal; c >= 0; c = from[c]!) {
          out.push(c);
        }
        out.reverse();
        return true;
      }
      this.eachNext(cell, (next, length) => {
        const total = cost[cell]! + length;
        if (total < cost[next]! - 1e-6) {
          cost[next] = total;
          from[next] = cell;
          const left = Math.hypot(
            this.x(next) - this.x(goal),
            this.z(next) - this.z(goal),
          );
          rank[next] = total + left;
          this.push(next);
        }
      });
    }
    return false;
  }

  /** On peut marcher tout droit, sans mur, marche haute ni vide */
  straight(ax: number, az: number, bx: number, bz: number): boolean {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL / 2));
    let before = this.heightAt(ax, az);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const next = this.heightAt(ax + (bx - ax) * k, az + (bz - az) * k);
      if (!(Math.abs(next - before) <= BODY.step)) {
        return false;
      }
      before = next;
    }
    return !Number.isNaN(before);
  }

  private cell(x: number, z: number): number {
    const i = Math.floor((x - this.x0) / CELL);
    const j = Math.floor((z - this.z0) / CELL);
    return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i;
  }

  /** La case libre la plus proche, à trois cases au plus ; -1 sinon */
  near(x: number, z: number): number {
    let best = -1;
    let least = Infinity;
    for (let dj = -3; dj <= 3; dj++) {
      for (let di = -3; di <= 3; di++) {
        const cell = this.cell(x + di * CELL, z + dj * CELL);
        if (cell >= 0 && !Number.isNaN(this.heights[cell])) {
          const gap = Math.hypot(this.x(cell) - x, this.z(cell) - z);
          if (gap < least) {
            least = gap;
            best = cell;
          }
        }
      }
    }
    return best;
  }

  private eachNext(
    cell: number,
    visit: (next: number, length: number) => void,
  ): void {
    const { w, h, heights } = this;
    const i = cell % w;
    const j = Math.floor(cell / w);
    const open = (di: number, dj: number): boolean => {
      const inside = i + di >= 0 && i + di < w && j + dj >= 0 && j + dj < h;
      const rise = inside ? heights[cell + di + dj * w]! - heights[cell]! : NaN;
      return rise <= BODY.step + 1e-3 && rise >= -DROP;
    };
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        // (en diagonale, les deux côtés doivent être libres)
        const free =
          (di !== 0 || dj !== 0) &&
          open(di, dj) &&
          (di === 0 || dj === 0 || (open(di, 0) && open(0, dj)));
        if (free) {
          visit(cell + di + dj * w, di && dj ? CELL * Math.SQRT2 : CELL);
        }
      }
    }
  }

  /** Oublie le dessus des murs et tout ce qu'on n'atteint pas à pied */
  private keepReachable(blocks: readonly Block[]): void {
    const { heights } = this;
    const lowest = heights.reduce(
      (low, y) => (y < low ? y : low),
      Math.max(...blocks.map((b) => b.max[1])),
    );
    const seen = new Uint8Array(heights.length);
    const queue: number[] = [];
    // (la plus grande zone au niveau du sol)
    for (let cell = 0; cell < heights.length; cell++) {
      if (seen[cell] || Math.abs(heights[cell]! - lowest) > 0.01) {
        continue;
      }
      const zone = [cell];
      seen[cell] = 1;
      for (let n = 0; n < zone.length; n++) {
        this.eachNext(zone[n]!, (next) => {
          if (!seen[next]) {
            seen[next] = 1;
            zone.push(next);
          }
        });
      }
      if (zone.length > queue.length) {
        queue.splice(0, queue.length, ...zone);
      }
    }
    const keep = new Set(queue);
    heights.forEach((_, cell) => {
      if (!keep.has(cell)) {
        heights[cell] = NaN;
      }
    });
  }

  // Un petit tas binaire, trié par `rank`
  private push(cell: number): void {
    const { heap, rank } = this;
    let i = heap.push(cell) - 1;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (rank[heap[up]!]! <= rank[cell]!) {
        break;
      }
      heap[i] = heap[up]!;
      i = up;
    }
    heap[i] = cell;
  }

  private pop(): number {
    const { heap, rank } = this;
    const top = heap[0]!;
    const last = heap.pop()!;
    const size = heap.length;
    if (size > 0) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= size) {
          break;
        }
        if (child + 1 < size && rank[heap[child + 1]!]! < rank[heap[child]!]!) {
          child++;
        }
        if (rank[heap[child]!]! >= rank[last]!) {
          break;
        }
        heap[i] = heap[child]!;
        i = child;
      }
      heap[i] = last;
    }
    return top;
  }
}

/** La plus basse surface où un corps tient debout à cet endroit */
function standing(blocks: readonly Block[], x: number, z: number): number {
  const near = blocks
    .filter(
      ({ min, max }) =>
        x > min[0] - CLEAR &&
        x < max[0] + CLEAR &&
        z > min[2] - CLEAR &&
        z < max[2] + CLEAR,
    )
    .map((block) => {
      const nx = Math.min(block.max[0], Math.max(block.min[0], x));
      const nz = Math.min(block.max[2], Math.max(block.min[2], z));
      const gap = Math.hypot(x - nx, z - nz);
      return { low: block.min[1], top: surfaceAt(block, nx, nz), gap };
    })
    .filter(({ gap }) => gap < CLEAR);
  const floors = near
    .filter(({ gap }) => gap === 0)
    .map(({ top }) => top)
    .sort((a, b) => a - b);
  const fits = (y: number) =>
    near.every(
      ({ low, top, gap }) =>
        // (juste sous les pieds, on se tient sur le dessus, pas dedans)
        top <= y + (gap === 0 ? 1e-6 : BODY.step) || low >= y + BODY.height,
    );
  return floors.find(fits) ?? NaN;
}
