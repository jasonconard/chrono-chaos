import { BODY, surfaceAt } from "./collide";
import { type Holds, findLedge, highest } from "./ledge";
import { HOP, clears, hopTo } from "./jumps";
import type { Block } from "./room";
import { findVault } from "./vault";
import { type Guard, type Link, NO_WAYS, type Ways } from "./ways";

/** Côté d'une case (m) */
const CELL = 0.5;
/** Un peu plus large que le corps : on ne frôle pas les murs */
const CLEAR = BODY.radius + 0.06;
/** Chevaucher prend un peu plus de temps que marcher (m de détour) */
const EFFORT = 1.2;
/** Se hisser aussi, et plus qu'un escalier : seulement si cela évite un détour (m) */
const HOIST = 4;
/** Sauter par-dessus un vide : seulement s'il n'y a pas d'autre chemin (m de détour) */
const PLUNGE = 8;
/** Vers où sauter : tout autour, en pas de cases */
const TURNS = [-2, -1, 0, 1, 2];
const shared = (a: number, b: number): number => (b ? shared(b, a % b) : a);
const RAYS = TURNS.flatMap((i) =>
  TURNS.filter((j) => Math.abs(shared(i, j)) === 1).map((j) => [i, j] as const),
);
/** Un saut ordinaire (m) */
const JUMP = 1.05;
/** Du milieu d'une case au bord où sauter, au plus (m) */
const BRINK = 1;
/** Et tout ce qui peut le gêner pour s'y hisser (m) */
const ARM = 1.8;
const WAYS = [
  ...([
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const),
];
/** Ce qu'on garde entre soi et une eau profonde (m) */
const SHY = 0.4;
/** Marcher sur un téléporteur ou un tremplin sans le vouloir : autant de détour (m) */
const SHUN = 6;
/** Côté d'un carreau où l'on range les blocs, et de combien il déborde (m) */
const TILE = 4;
const AROUND = 3;
/** Un bot accepte de sauter dans le vide jusqu'à cette hauteur (m) */
const DROP = 2.2;

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Où marcher dans l'arène : une grille calculée depuis les blocs. Un même endroit
 * peut avoir plusieurs sols (un étage au-dessus d'une pièce) : une case par sol,
 * rangées étage par étage. Rien à dessiner à la main quand l'arène change.
 */
export class Nav implements Holds {
  private readonly x0: number;
  private readonly z0: number;
  private readonly w: number;
  private readonly h: number;
  /** Cases d'un étage */
  private readonly size: number;
  /** Hauteur où tenir debout, du plus bas au plus haut ; NaN si c'est impossible */
  private readonly heights: Float32Array;
  /** Le plafond au-dessus de chaque case : on n'y tombe pas de plus haut */
  private readonly roofs: Float32Array;
  /** Les cases praticables */
  private readonly cells: readonly number[];
  /** Les passages par une fenêtre ou une rambarde : d'une case à une autre */
  private readonly vaults = new Map<number, number[]>();
  /** Les rebords où se hisser : d'une case à celle du dessus */
  private readonly climbs = new Map<number, number[]>();
  /** Et la descente : au pied du rebord, il n'y a pas toujours de case voisine */
  private readonly drops = new Map<number, number[]>();
  /** Les sauts par-dessus un vide, vers ce qu'on n'atteint pas autrement, et retour */
  private readonly jumps = new Map<number, { to: number; link: Link }[]>();
  /** Les mécanismes : passages, portes en travers, et endroits à éviter, par case */
  private readonly links = new Map<number, { to: number; link: Link }[]>();
  private readonly guards = new Map<number, Guard>();
  private readonly pads = new Map<number, number>();
  /** Ce qu'un talisman ferme aux yōkai seulement */
  private readonly wards = new Map<number, Guard>();
  /** Celui qui cherche son chemin est un yōkai : à régler avant chaque recherche */
  spirit = false;
  // Réutilisés à chaque recherche
  private readonly cost: Float32Array;
  private readonly from: Int32Array;
  private readonly heap: number[] = [];
  private readonly rank: Float32Array;

  constructor(
    all: readonly Block[],
    private readonly leap = DROP,
    /** Les sols d'où l'on part ; sans lui, tous ceux du niveau le plus bas */
    private readonly home?: (x: number, y: number, z: number) => boolean,
    ways: Ways = NO_WAYS,
    wards: readonly Guard[] = [],
    /** Le rebord le plus haut où se hisser, du sol (m) */
    readonly high = highest(JUMP),
    private readonly gravity = 20,
    /** Garder toutes les zones d'où l'on part, même coupées les unes des autres */
    private readonly apart = false,
  ) {
    // (ce qui bouge n'est ni un sol ni un mur : ce sont des passages)
    const blocks = all.filter(({ edge, sweep }) => edge !== "beyond" && !sweep);
    const min = (k: 0 | 2) => Math.min(...blocks.map((b) => b.min[k]));
    const max = (k: 0 | 2) => Math.max(...blocks.map((b) => b.max[k]));
    this.x0 = min(0);
    this.z0 = min(2);
    this.w = Math.ceil((max(0) - this.x0) / CELL);
    this.h = Math.ceil((max(2) - this.z0) / CELL);
    this.size = this.w * this.h;
    const around = tiled(blocks);
    const floors = Array.from({ length: this.size }, (_, i) =>
      standing(around(this.x(i), this.z(i)), this.x(i), this.z(i)),
    );
    const levels = Math.max(1, ...floors.map(({ length }) => length));
    const count = this.size * levels;
    const level = (i: number) =>
      floors[i % this.size]![Math.floor(i / this.size)];
    this.heights = Float32Array.from(
      { length: count },
      (_, i) => level(i)?.y ?? NaN,
    );
    this.roofs = Float32Array.from(
      { length: count },
      (_, i) => level(i)?.roof ?? NaN,
    );
    this.cost = new Float32Array(count);
    this.rank = new Float32Array(count);
    this.from = new Int32Array(count);
    this.join(ways);
    this.cells = this.keepReachable(blocks, around);
    this.linkVaults(around);
    this.hang(wards, this.wards);
  }

  x(cell: number): number {
    return this.x0 + ((cell % this.w) + 0.5) * CELL;
  }

  z(cell: number): number {
    return this.z0 + (Math.floor((cell % this.size) / this.w) + 0.5) * CELL;
  }

  height(cell: number): number {
    return this.heights[cell]!;
  }

  /** Le sol sous quelqu'un qui est à la hauteur `y` ; sans elle, le plus bas */
  heightAt(x: number, z: number, y?: number): number {
    const column = this.column(x, z);
    const cell = y === undefined ? this.lowest(column) : this.under(column, y);
    return cell < 0 ? NaN : this.heights[cell]!;
  }

  walkable(x: number, z: number, y?: number): boolean {
    return !Number.isNaN(this.heightAt(x, z, y));
  }

  eachCell(visit: (cell: number) => void): void {
    this.cells.forEach(visit);
  }

  /** Pour aller de l'une à l'autre, il faut chevaucher un obstacle */
  leaps(from: number, to: number): boolean {
    return (
      (this.vaults.get(from)?.includes(to) ?? false) || this.hoists(from, to)
    );
  }

  /** Il faut se hisser de l'une à l'autre */
  hoists(from: number, to: number): boolean {
    return this.climbs.get(from)?.includes(to) ?? false;
  }

  /** Les cases où l'on se hisse d'ici */
  above(cell: number): readonly number[] {
    return this.climbs.get(cell) ?? [];
  }

  /** Un ennemi sait venir ici, à cette hauteur : on peut s'y agripper */
  holds(x: number, y: number, z: number): boolean {
    const { heights, size } = this;
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const column = this.column(x + di * CELL, z + dj * CELL);
        for (let c = column; c >= 0 && c < heights.length; c += size) {
          if (Math.abs(heights[c]! - y) < 0.05) {
            return true;
          }
        }
      }
    }
    return false;
  }

  /** Pour aller de l'une à l'autre, il faut prendre ce mécanisme ; nul sinon */
  linkAt(from: number, to: number): Link | null {
    const there = (one: { to: number }) => one.to === to;
    return (
      this.links.get(from)?.find(there)?.link ??
      this.jumps.get(from)?.find(there)?.link ??
      null
    );
  }

  /** Une case libre au hasard ; `pick` : de 0 à 1 */
  anywhere(pick: () => number): number {
    return this.cells[Math.floor(pick() * this.cells.length)] ?? 0;
  }

  /** Écrit dans `out` les cases du départ à l'arrivée (A*) */
  path(a: Point, b: Point, out: number[]): boolean {
    out.length = 0;
    const start = this.near(a.x, a.y, a.z);
    const goal = this.near(b.x, b.y, b.z);
    if (start < 0 || goal < 0) {
      return false;
    }
    const { cost, from, rank, heap, links, pads } = this;
    const guess = this.guessTo(goal);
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
      const visit = (next: number, length: number) => {
        const total = cost[cell]! + length;
        if (total < cost[next]! - 1e-6) {
          cost[next] = total;
          from[next] = cell;
          rank[next] = total + guess(next);
          this.push(next);
        }
      };
      this.eachNext(cell, (next, length) => {
        if (!this.barred(next)) {
          const stray = pads.has(next) && next !== goal;
          visit(next, length + (stray ? SHUN : 0));
        }
      });
      for (const { to, link } of links.get(cell) ?? []) {
        if (link.open()) {
          visit(to, link.cost);
        }
      }
      this.vaults.get(cell)?.forEach((next) => {
        if (!this.repels(next)) {
          visit(next, this.gap(cell, next) + EFFORT);
        }
      });
      this.climbs.get(cell)?.forEach((next) => {
        if (!this.repels(next)) {
          visit(next, this.gap(cell, next) + HOIST);
        }
      });
      this.drops.get(cell)?.forEach((next) => {
        if (!this.repels(next)) {
          visit(next, this.gap(cell, next) + EFFORT);
        }
      });
      this.jumps.get(cell)?.forEach(({ to, link }) => {
        if (!this.repels(to)) {
          visit(to, link.cost);
        }
      });
    }
    return false;
  }

  /** Les cases où un yōkai peut aller en partant de là, talismans compris */
  reached(from: readonly Point[]): Uint8Array {
    const seen = new Uint8Array(this.heights.length);
    const zone: number[] = [];
    const visit = (cell: number) => {
      if (cell >= 0 && !seen[cell] && !this.warded(cell)) {
        seen[cell] = 1;
        zone.push(cell);
      }
    };
    from.forEach(({ x, y, z }) => visit(this.near(x, y, z)));
    for (let n = 0; n < zone.length; n++) {
      const cell = zone[n]!;
      this.eachNext(cell, visit);
      this.links.get(cell)?.forEach(({ to }) => visit(to));
      this.vaults.get(cell)?.forEach(visit);
      this.climbs.get(cell)?.forEach(visit);
      this.drops.get(cell)?.forEach(visit);
      this.jumps.get(cell)?.forEach(({ to }) => visit(to));
    }
    return seen;
  }

  /** Un talisman y brûle */
  warded(cell: number): boolean {
    return this.wards.get(cell)?.shut() ?? false;
  }

  /**
   * Depuis (ax, ay, az), on peut marcher tout droit, sans mur, marche haute ni vide, ni
   * passer sur un téléporteur ; `by` : la hauteur où l'on doit arriver, à une marche près
   */
  straight(
    ...[ax, ay, az, bx, bz, by = NaN]: [
      ...[ax: number, ay: number, az: number, bx: number, bz: number],
      by?: number,
    ]
  ): boolean {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL / 2));
    let before = this.heightAt(ax, az, ay);
    const [start, end] = [this.padAt(ax, az, ay), this.padAt(bx, bz, ay)];
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const [x, z] = [ax + (bx - ax) * k, az + (bz - az) * k];
      const cell = this.under(this.column(x, z), before);
      const next = cell < 0 ? NaN : this.heights[cell]!;
      if (!(Math.abs(next - before) <= BODY.stride) || this.barred(cell)) {
        return false;
      }
      const pad = this.pads.get(cell);
      if (pad !== undefined && pad !== start && pad !== end) {
        return false;
      }
      before = next;
    }
    return !Number.isNaN(before) && !(Math.abs(before - by) > BODY.stride);
  }

  private padAt(x: number, z: number, y: number): number | undefined {
    return this.pads.get(this.under(this.column(x, z), y));
  }

  /** Une porte qu'on n'ouvre pas soi-même est fermée ici */
  private barred(cell: number): boolean {
    return this.repels(cell) || (this.guards.get(cell)?.shut() ?? false);
  }

  private repels(cell: number): boolean {
    return this.spirit && this.warded(cell);
  }

  /** Ce qui reste jusqu'au but, au moins : tout droit, ou par un mécanisme */
  private guessTo(goal: number): (cell: number) => number {
    const [gx, gz] = [this.x(goal), this.z(goal)];
    const ways = [...this.links].flatMap(([cell, list]) =>
      list
        .filter(({ link }) => link.open())
        .map(({ to, link }) => ({
          ...{ x: this.x(cell), z: this.z(cell) },
          more: link.cost + Math.hypot(this.x(to) - gx, this.z(to) - gz),
        })),
    );
    return (cell) => {
      const [x, z] = [this.x(cell), this.z(cell)];
      let least = Math.hypot(x - gx, z - gz);
      for (const way of ways) {
        least = Math.min(least, Math.hypot(x - way.x, z - way.z) + way.more);
      }
      return least;
    };
  }

  /** Range les mécanismes par case */
  private join({ links, guards, pads }: Ways): void {
    for (const link of links) {
      const [from, to] = [link.from, link.to].map(({ x, y, z }) =>
        this.near(x, y, z),
      ) as [number, number];
      if (from >= 0 && to >= 0 && from !== to) {
        this.links.set(from, [...(this.links.get(from) ?? []), { to, link }]);
      }
    }
    this.hang(guards, this.guards);
    if (pads.length === 0) {
      return;
    }
    const half = CELL / 2;
    this.heights.forEach((y, cell) => {
      const [x, z] = [this.x(cell), this.z(cell)];
      const pad = pads.findIndex(
        (one) =>
          Math.hypot(x - one.x, z - one.z) < one.wide + half &&
          Math.abs(y - one.y) < BODY.stride,
      );
      if (pad >= 0) {
        this.pads.set(cell, pad);
      }
    });
  }

  /** Range par case ce qui ferme un passage */
  private hang(guards: readonly Guard[], on: Map<number, Guard>): void {
    if (guards.length === 0) {
      return;
    }
    const half = CELL / 2;
    this.heights.forEach((y, cell) => {
      const [x, z] = [this.x(cell), this.z(cell)];
      const guard = guards.find(
        ({ min, max }) =>
          x >= min[0] - half &&
          x < max[0] + half &&
          z >= min[2] - half &&
          z < max[2] + half &&
          Math.abs(y - min[1]) < BODY.stride,
      );
      if (guard) {
        on.set(cell, guard);
      }
    });
  }

  private column(x: number, z: number): number {
    const i = Math.floor((x - this.x0) / CELL);
    const j = Math.floor((z - this.z0) / CELL);
    return i < 0 || j < 0 || i >= this.w || j >= this.h ? -1 : j * this.w + i;
  }

  /** Le sol le plus haut où l'on arrive depuis la hauteur `y` ; -1 s'il n'y en a pas */
  private under(column: number, y: number): number {
    const { heights, size } = this;
    let found = -1;
    for (let c = column; c >= 0 && c < heights.length; c += size) {
      if (heights[c]! <= y + BODY.stride + 1e-3) {
        found = c;
      }
    }
    return found;
  }

  private lowest(column: number): number {
    const { heights, size } = this;
    for (let c = column; c >= 0 && c < heights.length; c += size) {
      if (!Number.isNaN(heights[c])) {
        return c;
      }
    }
    return -1;
  }

  /** La case libre la plus proche, à trois cases au plus ; -1 sinon */
  near(x: number, y: number, z: number): number {
    let best = -1;
    let least = Infinity;
    for (let dj = -3; dj <= 3; dj++) {
      for (let di = -3; di <= 3; di++) {
        const column = this.column(x + di * CELL, z + dj * CELL);
        const level = this.under(column, y);
        const cell = level < 0 ? this.lowest(column) : level;
        if (cell >= 0) {
          // (d'abord à son étage)
          const gap =
            Math.hypot(this.x(cell) - x, this.z(cell) - z) +
            Math.abs(this.heights[cell]! - y);
          if (gap < least) {
            least = gap;
            best = cell;
          }
        }
      }
    }
    return best;
  }

  /** Les cases où l'on passe en marchant depuis celle-ci, et leur distance (m) */
  eachNext(cell: number, visit: (next: number, length: number) => void): void {
    const { w, h, heights, size } = this;
    const column = cell % size;
    const i = column % w;
    const j = Math.floor(column / w);
    const y = heights[cell]!;
    const open = (di: number, dj: number): number => {
      const inside = i + di >= 0 && i + di < w && j + dj >= 0 && j + dj < h;
      const next = inside ? this.under(column + di + dj * w, y) : -1;
      if (next < 0 || heights[next]! < y - this.leap) {
        return -1;
      }
      return this.falls(next, y) ? next : -1;
    };
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        // (en diagonale, les deux côtés doivent être libres)
        if (di === 0 && dj === 0) {
          continue;
        }
        const next = open(di, dj);
        const free =
          di === 0 || dj === 0 || (open(di, 0) >= 0 && open(0, dj) >= 0);
        if (next >= 0 && free) {
          visit(next, di && dj ? CELL * Math.SQRT2 : CELL);
        }
      }
    }
  }

  private gap(a: number, b: number): number {
    return Math.hypot(this.x(a) - this.x(b), this.z(a) - this.z(b));
  }

  /**
   * De la hauteur `y`, le corps passe jusqu'à cette case : au pied d'un mur, ou là où un
   * meuble est posé, celle du dessous est sous le plancher
   */
  private falls(cell: number, y: number): boolean {
    const drops = this.heights[cell]! < y - BODY.stride - 1e-3;
    return !drops || this.roofs[cell]! >= y + BODY.height - 0.01;
  }

  /** La case la plus proche en retombant là, depuis la hauteur `y` ; -1 sinon */
  private landing(x: number, y: number, z: number): number {
    let best = -1;
    let least = 0.7;
    for (const [di, dj] of [[0, 0] as const, ...WAYS]) {
      const cell = this.under(this.column(x + di * CELL, z + dj * CELL), y);
      if (cell >= 0 && this.falls(cell, y)) {
        const gap = Math.hypot(this.x(cell) - x, this.z(cell) - z);
        if (gap < least) {
          least = gap;
          best = cell;
        }
      }
    }
    return best;
  }

  private linkVaults(around: Around): void {
    for (const cell of this.cells) {
      const p = { x: this.x(cell), y: this.height(cell), z: this.z(cell) };
      const near = beside(p, around, AROUND);
      for (const [dx, dz] of WAYS) {
        const over = findVault(p, dx, dz, near);
        const next = over ? this.landing(over.x, p.y, over.z) : -1;
        if (next >= 0) {
          this.vaults.set(cell, [...(this.vaults.get(cell) ?? []), next]);
        }
      }
    }
  }

  /** Les rebords autour de cette case, où il y a une case où se poser */
  private hoist(cell: number, around: Around): readonly number[] {
    const p = { x: this.x(cell), y: this.height(cell), z: this.z(cell) };
    const [low, high] = [p.y + BODY.stride, p.y + this.high + 1e-3];
    const near = around(p.x, p.z).filter(
      ({ min, max }) =>
        max[1] > low &&
        p.x > min[0] - ARM &&
        p.x < max[0] + ARM &&
        p.z > min[2] - ARM &&
        p.z < max[2] + ARM,
    );
    const found: number[] = [];
    if (!near.some(({ max }) => max[1] <= high)) {
      return found;
    }
    for (const [dx, dz] of WAYS) {
      const up = findLedge(p, dx, dz, near, BODY.stride, this.high, BRINK);
      const next = up ? this.level(up.x, p.y + up.rise, up.z, dx, dz) : -1;
      if (next >= 0) {
        found.push(next);
      }
    }
    return found;
  }

  /** La case de cette hauteur, là ou juste derrière, sans changer de rangée */
  private level(
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
  ): number {
    const { heights, size } = this;
    for (const far of [0, 1]) {
      const column = this.column(x + dx * far * CELL, z + dz * far * CELL);
      for (let c = column; c >= 0 && c < heights.length; c += size) {
        if (Math.abs(heights[c]! - y) < 0.02) {
          return c;
        }
      }
    }
    return -1;
  }

  /**
   * Oublie le dessus des murs et tout ce qu'on n'atteint pas. Rend les cases où l'on va à
   * pied ; celles où il faut se hisser restent, sans qu'on y aille par hasard
   */
  private keepReachable(blocks: readonly Block[], around: Around): number[] {
    const { heights } = this;
    const lowest = heights.reduce(
      (low, y) => (y < low ? y : low),
      Math.max(...blocks.map((b) => b.max[1])),
    );
    const seen = new Uint8Array(heights.length);
    const queue: number[] = [];
    const starts = (cell: number) =>
      this.home
        ? this.home(this.x(cell), heights[cell]!, this.z(cell))
        : Math.abs(heights[cell]! - lowest) <= 0.01;
    // (la plus grande zone au niveau du sol)
    for (let cell = 0; cell < heights.length; cell++) {
      if (seen[cell] || Number.isNaN(heights[cell]) || !starts(cell)) {
        continue;
      }
      const zone = [cell];
      seen[cell] = 1;
      for (let n = 0; n < zone.length; n++) {
        const reach = (next: number) => {
          if (!seen[next]) {
            seen[next] = 1;
            zone.push(next);
          }
        };
        this.eachNext(zone[n]!, reach);
        this.links.get(zone[n]!)?.forEach(({ to }) => reach(to));
      }
      if (this.apart) {
        for (const one of zone) {
          queue.push(one);
        }
      } else if (zone.length > queue.length) {
        queue.splice(0, queue.length, ...zone);
      }
    }
    // (puis tout ce qu'on atteint de là en se hissant)
    const all = [...queue];
    const keep = new Set(queue);
    const join = (next: number) => {
      if (!keep.has(next)) {
        keep.add(next);
        all.push(next);
      }
    };
    for (let n = 0; n < all.length; n++) {
      const cell = all[n]!;
      const up = this.hoist(cell, around);
      if (up.length > 0) {
        this.climbs.set(cell, [...up]);
        for (const next of up) {
          this.drops.set(next, [...(this.drops.get(next) ?? []), cell]);
          join(next);
        }
      }
      if (n >= queue.length) {
        this.eachNext(cell, join);
      }
    }
    this.jumpAcross(all, keep, around);
    heights.forEach((_, cell) => {
      if (!keep.has(cell)) {
        heights[cell] = NaN;
      }
    });
    return queue.sort((a, b) => a - b);
  }

  /**
   * Un joueur saute où il veut : ce qu'on n'atteint qu'ainsi s'ajoute à `keep`, si l'on
   * peut en revenir
   */
  private jumpAcross(
    all: readonly number[],
    keep: Set<number>,
    around: Around,
  ): void {
    const before = new Set(keep);
    const found: number[] = [];
    const join = (cell: number) => {
      if (!keep.has(cell)) {
        keep.add(cell);
        found.push(cell);
      }
    };
    const leapFrom = (cell: number, wanted: Goals) => {
      for (const { to, over } of this.across(cell, wanted, around)) {
        const cost = this.gap(cell, to) + PLUNGE;
        const [from, end] = [this.spot(cell), this.spot(to)];
        const link = {
          ...({ kind: "jump", at: -1, end: 0, open: () => true } as const),
          ...{ from, to: end, cost, over },
        };
        this.jumps.set(cell, [...(this.jumps.get(cell) ?? []), { to, link }]);
        join(to);
      }
    };
    const count = this.heights.length;
    const [fresh, home] = [this.goals(count), this.goals(count)];
    this.heights.forEach((y, cell) => {
      if (!Number.isNaN(y)) {
        const { cells, columns } = before.has(cell) ? home : fresh;
        cells[cell] = columns[cell % this.size] = 1;
      }
    });
    all.forEach((cell) => leapFrom(cell, fresh));
    for (let n = 0; n < found.length; n++) {
      const cell = found[n]!;
      this.eachNext(cell, join);
      const up = this.hoist(cell, around);
      if (up.length > 0) {
        this.climbs.set(cell, [...up]);
        up.forEach((next) => {
          this.drops.set(next, [...(this.drops.get(next) ?? []), cell]);
          join(next);
        });
      }
      // (plus loin encore, puis de retour)
      leapFrom(cell, fresh);
      leapFrom(cell, home);
    }
    this.forgetTraps(found, before, keep);
  }

  /** Là d'où l'on ne revient pas, on n'y va pas */
  private forgetTraps(
    found: readonly number[],
    before: ReadonlySet<number>,
    keep: Set<number>,
  ): void {
    const back = new Set(before);
    const inside = new Map<number, number[]>();
    const queue: number[] = [];
    const free = (cell: number) => {
      if (!back.has(cell)) {
        back.add(cell);
        queue.push(cell);
      }
    };
    for (const cell of found) {
      const visit = (to: number) => {
        if (before.has(to)) {
          free(cell);
        } else {
          inside.set(to, [...(inside.get(to) ?? []), cell]);
        }
      };
      this.eachNext(cell, visit);
      this.climbs.get(cell)?.forEach(visit);
      this.drops.get(cell)?.forEach(visit);
      this.jumps.get(cell)?.forEach(({ to }) => visit(to));
    }
    for (let n = 0; n < queue.length; n++) {
      inside.get(queue[n]!)?.forEach(free);
    }
    for (const cell of found) {
      if (!back.has(cell)) {
        keep.delete(cell);
        [this.climbs, this.drops, this.jumps].forEach((one) =>
          one.delete(cell),
        );
      }
    }
    for (const [cell, list] of this.jumps) {
      this.jumps.set(
        cell,
        list.filter(({ to }) => back.has(to)),
      );
    }
    for (const one of [this.climbs, this.drops]) {
      for (const [cell, list] of one) {
        one.set(
          cell,
          list.filter((to) => back.has(to)),
        );
      }
    }
  }

  private goals(count: number): Goals {
    return { cells: new Uint8Array(count), columns: new Uint8Array(this.size) };
  }

  private spot(cell: number): Point {
    return { x: this.x(cell), y: this.height(cell), z: this.z(cell) };
  }

  /**
   * Où l'on se pose en sautant d'ici, une case au plus par direction ; `over` : au-delà
   * d'une rambarde, qu'on chevauche d'abord, et d'où l'on s'élance
   */
  private across(
    cell: number,
    wanted: Goals,
    around: Around,
  ): { to: number; over: Point | null }[] {
    const { size, w } = this;
    const nexts = new Set<number>();
    this.eachNext(cell, (next) => nexts.add(next % size));
    // (au milieu d'un sol, il n'y a rien à sauter)
    if (nexts.size === 8) {
      return [];
    }
    const from = this.spot(cell);
    const column = cell % size;
    const open = (di: number, dj: number) => {
      const most = Math.max(Math.abs(di), Math.abs(dj));
      const [si, sj] = [Math.round(di / most), Math.round(dj / most)];
      return !nexts.has(column + si + sj * w);
    };
    const found = this.reachFrom(from, open, wanted, around).map((to) => ({
      ...{ to, over: null as Point | null },
    }));
    const near = beside(from, around, AROUND);
    for (const [dx, dz] of WAYS) {
      if (nexts.has(column + dx + dz * w)) {
        continue;
      }
      const rail = findVault(from, dx, dz, near);
      if (rail) {
        const over = { x: rail.x, y: from.y, z: rail.z };
        const ahead = (di: number, dj: number) => di * dx + dj * dz > 0;
        this.reachFrom(over, ahead, wanted, around).forEach((to) =>
          found.push({ to, over }),
        );
      }
    }
    return found;
  }

  /** Les cases où l'on se pose en s'élançant de ce point, dans les directions `open` */
  private reachFrom(
    from: Point,
    open: (di: number, dj: number) => boolean,
    wanted: Goals,
    around: Around,
  ): number[] {
    const { heights, size, w, h, gravity } = this;
    const jump = this.high - highest(0);
    const column = this.column(from.x, from.z);
    const [i, j] = [column % w, Math.floor(column / w)];
    const lowest = { ...from, y: from.y - HOP.drop };
    const longest = hopTo(from, lowest, jump, gravity);
    const most = longest.time * HOP.speed + HOP.edge;
    const found: number[] = [];
    if (column < 0) {
      return found;
    }
    for (const [di, dj] of RAYS) {
      if (!open(di, dj)) {
        continue;
      }
      const long = Math.hypot(di, dj) * CELL;
      search: for (let k = 1; long * k <= most; k++) {
        const [ci, cj] = [i + di * k, j + dj * k];
        if (ci < 0 || cj < 0 || ci >= w || cj >= h) {
          break;
        }
        if (!wanted.columns[cj * w + ci]) {
          continue;
        }
        for (let c = cj * w + ci; c < heights.length; c += size) {
          const rise = heights[c]! - from.y;
          if (!(rise > -HOP.drop && rise < jump) || !wanted.cells[c]) {
            continue;
          }
          const far = Math.hypot(this.x(c) - from.x, this.z(c) - from.z);
          const hop = hopTo(from, this.spot(c), jump, gravity);
          if (
            far <= hop.time * HOP.speed + HOP.edge &&
            clears(from, hop, gravity, this.along(from, di, dj, far, around))
          ) {
            found.push(c);
            break search;
          }
        }
      }
    }
    return found;
  }

  /** Les blocs le long d'un saut */
  private along(
    { x, z }: Point,
    di: number,
    dj: number,
    far: number,
    around: Around,
  ): readonly Block[] {
    const long = Math.hypot(di, dj);
    const near = new Set<Block>();
    for (let d = 0; d < far + AROUND; d += AROUND) {
      const k = Math.min(d, far) / long;
      around(x + di * k, z + dj * k).forEach((block) => near.add(block));
    }
    return [...near];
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

/** Les cases où l'on veut se poser, et les colonnes où il y en a une */
interface Goals {
  readonly cells: Uint8Array;
  readonly columns: Uint8Array;
}

/** Les blocs à regarder autour d'un endroit */
type Around = (x: number, z: number) => readonly Block[];

/** Les blocs à moins de `far` de là */
const beside = ({ x, z }: Point, around: Around, far: number): Block[] =>
  around(x, z).filter(
    ({ min, max }) =>
      x > min[0] - far &&
      x < max[0] + far &&
      z > min[2] - far &&
      z < max[2] + far,
  );

/** Range les blocs par carreaux : une case ne regarde pas toute l'arène */
function tiled(blocks: readonly Block[]): Around {
  const tiles = new Map<number, Block[]>();
  const tile = (v: number) => Math.floor(v / TILE);
  const key = (i: number, j: number) => i * 4096 + j;
  for (const block of blocks) {
    const { min, max } = block;
    for (let i = tile(min[0] - AROUND); i <= tile(max[0] + AROUND); i++) {
      for (let j = tile(min[2] - AROUND); j <= tile(max[2] + AROUND); j++) {
        const list = tiles.get(key(i, j));
        if (list) {
          list.push(block);
        } else {
          tiles.set(key(i, j), [block]);
        }
      }
    }
  }
  return (x, z) => tiles.get(key(tile(x), tile(z))) ?? [];
}

/** Une surface où tenir debout, et le dessous de ce qu'il y a au-dessus */
interface Floor {
  readonly y: number;
  readonly roof: number;
}

/** Les surfaces où un corps tient debout à cet endroit, de bas en haut */
function standing(blocks: readonly Block[], x: number, z: number): Floor[] {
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
      const { brink = false, soil = false } = block;
      const [low, top] = [block.min[1], surfaceAt(block, nx, nz)];
      return { low, top, gap, brink, soil };
    })
    .filter(({ gap }) => gap < CLEAR);
  const floors = near
    // (l'appui d'une fenêtre au-dessus du vide n'est pas un chemin)
    .filter(({ gap, brink }) => gap === 0 && !brink)
    .map(({ top }) => top)
    .sort((a, b) => a - b);
  const fits = (y: number) =>
    near.every(
      ({ low, top, gap, brink }) =>
        // (juste sous les pieds, on se tient sur le dessus, pas dedans)
        top <= y + (gap === 0 ? 1e-6 : brink ? BODY.step : BODY.stride) ||
        low >= y + BODY.height,
    );
  // (au ras d'une eau profonde, une bousculade suffit à se noyer)
  const pools = near.some(({ brink, soil }) => brink && soil);
  const dry = (y: number) =>
    !pools ||
    WAYS.every(([dx, dz]) => !sinks(blocks, x + dx * SHY, y, z + dz * SHY));
  const roof = (y: number) =>
    near.reduce(
      (least, { low, top, gap }) =>
        gap === 0 && top > y + 1e-6 ? Math.min(least, low) : least,
      Infinity,
    );
  return [...new Set(floors)]
    .filter((y) => fits(y) && dry(y))
    .map((y) => ({ y, roof: roof(y) }));
}

/** Un pas jusque-là, depuis la hauteur `y`, tombe dans une eau où l'on se noie */
function sinks(
  blocks: readonly Block[],
  x: number,
  y: number,
  z: number,
): boolean {
  let top = -Infinity;
  let deep = false;
  for (const block of blocks) {
    const { min, max } = block;
    if (x >= min[0] && x < max[0] && z >= min[2] && z < max[2]) {
      const high = surfaceAt(block, x, z);
      if (high > top && high <= y + BODY.stride) {
        top = high;
        deep = !!block.brink && !!block.soil;
      }
    }
  }
  return deep;
}
