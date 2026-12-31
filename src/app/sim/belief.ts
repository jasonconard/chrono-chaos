import type { Nav } from "./nav";
import { SIGHT, wrap } from "./senses";

export const BELIEF = {
  /** À cette vitesse, vous pourriez être ailleurs : celle d'une course (m/s) */
  speed: 6.5,
  /** Une case plus loin, il y croit un peu moins */
  fade: 0.97,
  /** Le temps égalise tout ce qui reste possible (par seconde) */
  blur: 0.03,
  /** Un bruit fait douter de ce qu'il croyait avant */
  doubt: 0.5,
  /** En dessous, il n'y croit plus */
  least: 0.05,
  /** Ce que coûte un mètre à faire, ou un étage, au moment de choisir */
  ...{ walk: 0.018, stairs: 0.12 },
  /** Un collègue s'occupe de ce qui l'entoure (m), et ce que ça enlève */
  ...{ apart: 6, taken: 0.6 },
} as const;

/** Une case fait un demi-mètre (nav.ts) */
const CELL = 0.5;

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Où mène chaque case : une fois pour toutes, et pour tous les gardes */
export class Ways {
  readonly cells: readonly number[];
  readonly xs: Float32Array;
  readonly ys: Float32Array;
  readonly zs: Float32Array;
  /** Les voisines de `i` : de `starts[i]` à `starts[i + 1]`, celles en diagonale marquées */
  readonly starts: Int32Array;
  readonly nexts: Int32Array;
  readonly slant: Uint8Array;
  private readonly index = new Map<number, number>();

  constructor(readonly nav: Nav) {
    const cells: number[] = [];
    nav.eachCell((cell) => {
      this.index.set(cell, cells.length);
      cells.push(cell);
    });
    this.cells = cells;
    this.xs = Float32Array.from(cells, (cell) => nav.x(cell));
    this.ys = Float32Array.from(cells, (cell) => nav.height(cell));
    this.zs = Float32Array.from(cells, (cell) => nav.z(cell));
    const [starts, nexts, slant]: number[][] = [[0], [], []];
    for (const cell of cells) {
      nav.eachNext(cell, (next, length) => {
        const at = this.index.get(next);
        if (at !== undefined) {
          nexts!.push(at);
          slant!.push(length > CELL * 1.2 ? 1 : 0);
        }
      });
      starts!.push(nexts!.length);
    }
    this.starts = Int32Array.from(starts!);
    this.nexts = Int32Array.from(nexts!);
    this.slant = Uint8Array.from(slant!);
  }

  /** La place d'une case dans ces listes ; -1 si l'on n'y va pas à pied */
  of(cell: number): number {
    return this.index.get(cell) ?? -1;
  }

  near({ x, y, z }: Place): number {
    return this.of(this.nav.near(x, y, z));
  }
}

/**
 * Où un garde croit que vous êtes : pour chaque case où l'on marche, de 0, impossible, à 1,
 * le plus probable. Il ne sait rien d'autre : ce qu'il a vu, entendu, ou appris d'un
 * collègue.
 */
export class Belief {
  /** Faux : il ne pense pas à vous */
  known = false;
  /** Depuis qu'il vous a vu ou entendu (s) */
  age = 0;
  /** Dans l'ordre de `ways.cells` */
  weights: Float32Array;
  private spare: Float32Array;
  /** Ce qui reste à étaler (m), et si la prochaine case compte les diagonales */
  private owed = 0;
  private wide = false;

  constructor(readonly ways: Ways) {
    this.weights = new Float32Array(ways.cells.length);
    this.spare = new Float32Array(ways.cells.length);
  }

  /** Ce qu'il croit de cette case de `Nav` */
  at(cell: number): number {
    return this.weights[this.ways.of(cell)] ?? 0;
  }

  forget(): void {
    this.weights.fill(0);
    this.known = false;
    this.age = this.owed = 0;
  }

  see(at: Place): void {
    const cell = this.ways.near(at);
    if (cell < 0) {
      return;
    }
    this.weights.fill(0);
    this.weights[cell] = 1;
    this.known = true;
    this.age = this.owed = 0;
  }

  /** Quelque part à moins de `doubt` mètres de là */
  hear({ x, y, z }: Place, doubt: number): void {
    const { weights, ways } = this;
    const { xs, ys, zs } = ways;
    const round = Math.max(doubt, 0.8);
    for (let i = 0; i < weights.length; i++) {
      const gap = Math.hypot(xs[i]! - x, zs[i]! - z);
      const here = gap < round && Math.abs(ys[i]! - y) < SAME;
      const before = weights[i]! * BELIEF.doubt;
      weights[i] = here ? Math.max(before, 1 - (0.3 * gap) / round) : before;
    }
    this.known = true;
    this.age = 0;
    this.level();
  }

  /** Le temps passe : vous avez pu courir, sans traverser les murs */
  spread(dt: number): void {
    if (!this.known) {
      return;
    }
    this.age += dt;
    const { weights } = this;
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i]!;
      weights[i] = w > 0 ? w + (1 - w) * BELIEF.blur * dt : 0;
    }
    this.owed += BELIEF.speed * dt;
    while (this.owed >= CELL) {
      this.owed -= CELL;
      this.step();
    }
  }

  /** Une case de plus. Une fois sur deux sans les diagonales : le front reste rond. */
  private step(): void {
    const { weights, spare } = this;
    const { starts, nexts, slant } = this.ways;
    this.wide = !this.wide;
    spare.set(weights);
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i]! * BELIEF.fade;
      if (w < 1e-4) {
        continue;
      }
      for (let n = starts[i]!; n < starts[i + 1]!; n++) {
        const next = nexts[n]!;
        if (w > spare[next]! && (this.wide || slant[n] === 0)) {
          spare[next] = w;
        }
      }
    }
    [this.weights, this.spare] = [spare, weights];
  }

  /**
   * Il regarde, et vous n'y êtes pas. `cone` : jusqu'où porte son regard (senses.ts) ; `y`,
   * le sol où il est.
   */
  clear(
    { x, y, z, yaw }: Place & { readonly yaw: number },
    cone: Float32Array,
  ): void {
    if (!this.known) {
      return;
    }
    const { weights } = this;
    const { xs, ys, zs } = this.ways;
    const last = cone.length - 1;
    for (let i = 0; i < weights.length; i++) {
      if (weights[i] === 0 || Math.abs(ys[i]! - y) > LEVEL) {
        continue;
      }
      const [dx, dz] = [xs[i]! - x, zs[i]! - z];
      const gap = Math.hypot(dx, dz);
      if (gap > SIGHT.far) {
        continue;
      }
      const off = wrap(Math.atan2(-dx, -dz) - yaw);
      const ray = Math.round(((1 - off / SIGHT.half) / 2) * last);
      if (gap < FEET || (ray >= 0 && ray <= last && gap < cone[ray]!)) {
        weights[i] = 0;
      }
    }
    this.level();
  }

  /** Ils se parlent : chacun apprend ce que l'autre a vu, entendu et éliminé */
  share(other: Belief): void {
    if (!other.known) {
      return;
    }
    const { weights } = this;
    const age = this.known ? this.age : Infinity;
    // (une nouvelle bien plus fraîche remplace tout)
    if (other.age < age - NEWS) {
      weights.set(other.weights);
    } else {
      let left = 0;
      for (let i = 0; i < weights.length; i++) {
        this.spare[i] = Math.min(weights[i]!, other.weights[i]!);
        left = Math.max(left, this.spare[i]!);
      }
      if (left > 0) {
        weights.set(this.spare);
      }
    }
    this.known = true;
    this.age = Math.min(age, other.age);
    this.level();
  }

  /** La case de `Nav` où il ira voir, sans refaire ce que font les autres ; -1 sinon */
  likeliest(from: Place, others: readonly Place[] = []): number {
    if (!this.known) {
      return -1;
    }
    const { weights } = this;
    const { xs, ys, zs, cells } = this.ways;
    const { walk, stairs, apart, taken, least } = BELIEF;
    let best = -Infinity;
    let found = -1;
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i]!;
      if (w < least) {
        continue;
      }
      const [x, y, z] = [xs[i]!, ys[i]!, zs[i]!];
      let score =
        w -
        Math.hypot(x - from.x, z - from.z) * walk -
        Math.abs(y - from.y) * stairs;
      for (const one of others) {
        const near =
          Math.hypot(x - one.x, z - one.z) < apart &&
          Math.abs(y - one.y) < SAME;
        score -= near ? taken : 0;
      }
      if (score > best) {
        best = score;
        found = i;
      }
    }
    return cells[found] ?? -1;
  }

  /** L'endroit le plus probable, où qu'il soit : la silhouette ; -1 sinon */
  peak(): number {
    let found = -1;
    let most = 0;
    this.weights.forEach((w, i) => {
      if (w > most) {
        [most, found] = [w, i];
      }
    });
    return this.known ? (this.ways.cells[found] ?? -1) : -1;
  }

  /** Le plus probable vaut toujours 1 ; plus rien : il s'est trompé, il oublie */
  private level(): void {
    const { weights } = this;
    let most = 0;
    for (let i = 0; i < weights.length; i++) {
      most = Math.max(most, weights[i]!);
    }
    if (most < 1e-3) {
      this.forget();
      return;
    }
    if (most < 1) {
      for (let i = 0; i < weights.length; i++) {
        weights[i]! /= most;
      }
    }
  }
}

/** Au même étage, et au même niveau : ce qu'il voit devant lui (m) */
const [SAME, LEVEL] = [1.6, 0.6];
/** Ses propres pieds : personne n'est là non plus (m) */
const FEET = 0.8;
/** Plus récente d'autant, une nouvelle efface la sienne (s) */
const NEWS = 1;
