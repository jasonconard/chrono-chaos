import { HALF } from "./blueprint";
import { shiftOf } from "./build-room";
import { dressOf } from "./dresses";
import { GROUND, type Lattice } from "./lattice";
import { isUpper } from "./relief";
import { chance } from "./rims";
import { EARTH, Pile, ROCK, type Zone, terrain } from "./weld";

/** La matière d'un flanc se range dans une planche de ce côté, son milieu à l'origine (m) */
export const CRAG = 128;

/** Deux sols à cette hauteur près n'en font qu'un (m) */
const SAME = 0.01;
/** Un rang de roche fait à peu près un mètre de haut */
const ROW = 0.95;
/** De combien une falaise se creuse au plus, et de combien elle dépasse (m) */
const [HOLLOW, BULGE] = [0.07, 0.01];
/** Sous un mur, elle avance jusqu'au bord de son soubassement (m) */
const BASE = HALF + 0.04;
/** Ses facettes prennent la lumière comme si elle ondulait davantage */
const FACETED = 3.2;
/** La teinte d'une facette au hasard, et ce qu'elle perd vers le bas (parts) */
const TINT = { low: 0.8, spread: 0.2, deep: 0.05 } as const;
/** Où sont les quatre cases autour d'un point, et lequel de leurs coins y est */
const AROUND = [
  { x: -1, z: -1, corner: 3 },
  { x: 1, z: -1, corner: 2 },
  { x: -1, z: 1, corner: 1 },
  { x: 1, z: 1, corner: 0 },
] as const;

type Point = readonly [x: number, y: number, z: number];

/** Le sol d'une carte : le terrain, et la roche de ses flancs s'il est sculpté */
export interface Land {
  readonly ground: Zone;
  readonly rock: Zone | null;
}

/**
 * Le terrain dessiné comme on le touche (relief.ts). `level` : vue de haut, l'étage
 * regardé ; une salle posée sur un plateau et cachée laisse voir la terre dessous.
 */
export const landOf = (lattice: Lattice, level = Infinity): Land =>
  lattice.relief.flat
    ? { ground: terrain(lattice), rock: null }
    : new Sculptor(lattice, level).land();

/** Ce qu'il y a dans une case, vu du sol */
const [VOID, BUILT, SOIL, CRAGGY] = [0, 1, 2, 3];

class Sculptor {
  private readonly soil = new Pile(EARTH);
  private readonly rock = new Pile(ROCK);
  private readonly wide: number;
  private readonly deep: number;
  private readonly shift: readonly [number, number];
  /** Quatre hauteurs par case, dans l'ordre de `cornersOf` ; zéro sans terrain */
  private readonly heights: Float32Array;
  private readonly kinds: Uint8Array;
  private readonly wet: Uint8Array;
  /** La normale de chaque triangle : deux par case */
  private readonly slants: Float32Array;

  constructor(
    private readonly lattice: Lattice,
    level: number,
  ) {
    const { bounds, relief } = lattice;
    this.wide = bounds.w;
    this.deep = bounds.d;
    this.shift = shiftOf(lattice);
    const count = bounds.w * bounds.d;
    this.heights = new Float32Array(4 * count);
    this.kinds = new Uint8Array(count);
    this.wet = new Uint8Array(count);
    this.slants = new Float32Array(6 * count);
    for (let c = 0; c < count; c++) {
      const i = bounds.x + (c % bounds.w);
      const j = bounds.z + Math.floor(c / bounds.w);
      const earth = lattice.earth(i, j);
      if (earth) {
        this.heights.set(relief.cornersOf(i, j), 4 * c);
        this.wet[c] = relief.depth(i, j) > 0 ? 1 : 0;
      }
      this.kinds[c] = this.kindOf(i, j, earth, level);
      this.slant(c);
    }
  }

  land(): Land {
    const { wide, deep, kinds, heights, soil } = this;
    const corners = this.corners();
    for (let c = 0; c < kinds.length; c++) {
      if (kinds[c] === SOIL) {
        const [a, b, e, f] = [0, 1, 2, 3].map((k) => corners[4 * c + k]!);
        [a, e, b, b, e, f].forEach((vertex) => soil.corner(vertex!));
      } else if (kinds[c] === CRAGGY) {
        const [i, j] = [c % wide, Math.floor(c / wide)];
        const [a, b, e, f] = [0, 1, 2, 3].map((k) =>
          this.point(i + (k & 1), j + (k >> 1), heights[4 * c + k]!),
        ) as [Point, Point, Point, Point];
        this.facet(a, e, b);
        this.facet(b, e, f);
      }
    }
    for (let j = 0; j < deep; j++) {
      for (let i = 0; i < wide; i++) {
        const c = j * wide + i;
        // (contre la case à l'est, puis contre celle au sud)
        if (i + 1 < wide) {
          this.flank(c, c + 1, [1, 3], [0, 2], [i + 1, j], [i + 1, j + 1]);
        }
        if (j + 1 < deep) {
          this.flank(c, c + wide, [3, 2], [1, 0], [i + 1, j + 1], [i, j + 1]);
        }
      }
    }
    return { ground: soil.done(), rock: this.rock.done() };
  }

  private kindOf(i: number, j: number, earth: boolean, level: number): number {
    const { lattice } = this;
    const up = earth && isUpper(lattice.relief, i, j) ? 1 : 0;
    const cell = lattice.cell(up, i, j);
    if (!cell) {
      return VOID;
    }
    const hall = lattice.halls[cell.hall];
    const bare = cell.hall === GROUND || (!!hall && !!dressOf(hall).bare);
    if (up > level || (bare && cell.floor)) {
      return lattice.relief.steep(i, j) && earth ? CRAGGY : SOIL;
    }
    return hall ? BUILT : VOID;
  }

  private slant(c: number): void {
    const { heights, slants } = this;
    const [nw, ne, sw, se] = [0, 1, 2, 3].map((k) => heights[4 * c + k]!) as [
      ...[number, number, number, number],
    ];
    for (const [t, gx, gz] of [
      [0, ne - nw, sw - nw],
      [1, se - sw, se - ne],
    ] as const) {
      const long = Math.hypot(gx, gz, 1);
      slants.set([-gx / long, 1 / long, -gz / long], 6 * c + 3 * t);
    }
  }

  /** Les sommets du terrain : ceux d'un même point à la même hauteur n'en font qu'un */
  private corners(): Int32Array {
    const { wide, deep, kinds, heights, soil, slants } = this;
    const out = new Int32Array(4 * kinds.length).fill(-1);
    for (let j = 0; j <= deep; j++) {
      for (let i = 0; i <= wide; i++) {
        const near = AROUND.flatMap(({ x, z, corner }) => {
          const c = this.cell(i, j, x, z);
          return c >= 0 && kinds[c] === SOIL ? [4 * c + corner] : [];
        });
        for (const first of near) {
          if (out[first]! >= 0) {
            continue;
          }
          const y = heights[first]!;
          const same = near.filter(
            (one) => out[one]! < 0 && Math.abs(heights[one]! - y) < SAME,
          );
          const n = [0, 0, 0];
          for (const one of same) {
            // (un coin de la diagonale touche les deux triangles de sa case)
            const c = one >> 2;
            const [a, b] = [one % 4 < 3 ? 1 : 0, one % 4 > 0 ? 1 : 0];
            for (let k = 0; k < 3; k++) {
              n[k]! += a * slants[6 * c + k]! + b * slants[6 * c + 3 + k]!;
            }
          }
          const long = Math.hypot(...n);
          const vertex = soil.vertex();
          soil.places.set(this.point(i, j, y), 3 * vertex);
          soil.normals.set(
            [...n.map((v) => Math.round((127 * v) / long)), 0],
            4 * vertex,
          );
          soil.colors.fill(255, 4 * vertex, 4 * vertex + 4);
          same.forEach((one) => (out[one] = vertex));
        }
      }
    }
    return out;
  }

  /** La case de ce côté d'un point ; -1 hors de la carte */
  private cell(i: number, j: number, x: number, z: number): number {
    const [a, b] = [x < 0 ? i - 1 : i, z < 0 ? j - 1 : j];
    return a < 0 || b < 0 || a >= this.wide || b >= this.deep
      ? -1
      : b * this.wide + a;
  }

  /** Les hauteurs du sol autour d'un point ; zéro au-delà de la carte */
  private around(i: number, j: number): readonly number[] {
    return AROUND.map(({ x, z, corner }) => {
      const c = this.cell(i, j, x, z);
      return c < 0 ? 0 : this.heights[4 * c + corner]!;
    });
  }

  /**
   * Où se dessine un point de la grille à cette hauteur. L'arête d'une falaise ondule :
   * elle se creuse un peu, sauf au bord de l'eau, où elle avance pour ne pas s'en écarter.
   * Sous un mur, son arête le porte ; à son pied, elle reste cachée dedans.
   */
  private point(i: number, j: number, y: number): Point {
    const { bounds } = this.lattice;
    const [x, z] = [bounds.x + i + this.shift[0], bounds.z + j + this.shift[1]];
    const around = this.around(i, j);
    if (around.every((v) => Math.abs(v - around[0]!) < SAME)) {
      return [x, y, z];
    }
    let [dx, dz] = [0, 0];
    let [built, wet, foot] = [false, false, true];
    AROUND.forEach((side, k) => {
      const over = around[k]! - y;
      const c = this.cell(i, j, side.x, side.z);
      if (Math.abs(over) >= SAME) {
        dx += Math.sign(over) * side.x;
        dz += Math.sign(over) * side.z;
        foot &&= over > 0;
      } else if (c >= 0) {
        built ||= this.kinds[c] === BUILT;
      }
      wet ||= c >= 0 && this.wet[c] === 1;
    });
    if (dx === 0 && dz === 0) {
      return [x, y, z];
    }
    if (built && !foot) {
      return [x - BASE * Math.sign(dx), y, z - BASE * Math.sign(dz)];
    }
    const luck = chance(i * 4096 + j, Math.round(y * 20) + 500);
    const share = luck * (HOLLOW + BULGE) - BULGE;
    const far = (wet ? -share - 2 * BULGE : share) / Math.hypot(dx, dz);
    return [x + dx * far, y, z + dz * far];
  }

  /** Les points d'une arête verticale, de haut en bas : les mêmes pour tous ses flancs */
  private rungs(i: number, j: number, high: number, low: number): Point[] {
    const stops = [...new Set(this.around(i, j))].sort((a, b) => b - a);
    const ys: number[] = [];
    stops.forEach((top, k) => {
      const next = stops[k + 1];
      ys.push(top);
      if (next !== undefined && top - next >= SAME) {
        const rows = Math.max(1, Math.round((top - next) / ROW));
        for (let row = 1; row < rows; row++) {
          // (les rangs ne sont pas tirés au cordeau)
          const off = 0.4 * (chance(j * 4096 + i, ys.length) - 0.5);
          ys.push(top - ((top - next) * (row + off)) / rows);
        }
      }
    });
    return ys
      .filter((y) => y < high + 1e-4 && y > low - 1e-4)
      .map((y) => this.point(i, j, y));
  }

  /**
   * Le flanc entre deux cases voisines, s'il y en a un. Vu de la seconde, `a` est à droite
   * et `b` à gauche ; `own` et `other` : lesquels de leurs coins y sont.
   */
  private flank(
    ...[c, next, own, other, a, b]: [
      ...[c: number, next: number],
      ...[own: readonly [number, number], other: readonly [number, number]],
      ...[a: readonly [number, number], b: readonly [number, number]],
    ]
  ): void {
    const { heights } = this;
    const [ha, hb] = own.map((k) => heights[4 * c + k]!) as [number, number];
    const [la, lb] = other.map((k) => heights[4 * next + k]!) as [
      ...[number, number],
    ];
    const [da, db] = [ha - la, hb - lb];
    const [flatA, flatB] = [Math.abs(da) < SAME, Math.abs(db) < SAME];
    if (flatA && flatB) {
      return;
    }
    const right = this.rungs(...a, Math.max(ha, la), Math.min(ha, la));
    const left = this.rungs(...b, Math.max(hb, lb), Math.min(hb, lb));
    if (flatA || flatB || da > 0 === db > 0) {
      const faces = (flatA ? db : da) > 0;
      this.strip(
        ...(faces ? ([left, right] as const) : ([right, left] as const)),
      );
      return;
    }
    // Les deux sols se croisent : deux triangles, chacun vers son côté bas
    const t = da / (da - db);
    const [one, two] =
      da > 0 ? [right[0]!, left.at(-1)!] : [right.at(-1)!, left[0]!];
    const cross = [
      [one[0] + (two[0] - one[0]) * t],
      [ha + (hb - ha) * t],
      [one[2] + (two[2] - one[2]) * t],
    ].flat() as unknown as Point;
    this.strip(
      ...((da > 0 ? [[cross], right] : [right, [cross]]) as [Point[], Point[]]),
    );
    this.strip(
      ...((db > 0 ? [left, [cross]] : [[cross], left]) as [Point[], Point[]]),
    );
  }

  /** Une bande de facettes entre deux suites de points, de haut en bas */
  private strip(left: readonly Point[], right: readonly Point[]): void {
    let [l, r] = [0, 0];
    const even = Math.floor(left[0]![0] + left[0]![2] + 0.25);
    while (l + 1 < left.length || r + 1 < right.length) {
      const [a, b] = [left[l + 1]?.[1], right[r + 1]?.[1]];
      // (à la même hauteur ou presque, la diagonale change de sens à chaque carreau)
      const odd = (even + Math.max(l, r)) % 2 === 0;
      const down =
        b === undefined ||
        (a !== undefined && (Math.abs(a - b) < 0.4 ? odd : a > b));
      if (down) {
        this.facet(left[l]!, left[l + 1]!, right[r]!);
        l++;
      } else {
        this.facet(left[l]!, right[r + 1]!, right[r]!);
        r++;
      }
    }
  }

  /** Le haut de la falaise où est ce point */
  private brow([x, , z]: Point): number {
    const { bounds } = this.lattice;
    const [i, j] = [x - this.shift[0] - bounds.x, z - this.shift[1] - bounds.z];
    return Math.max(...this.around(Math.round(i), Math.round(j)));
  }

  /** Une facette de roche, avec sa propre lumière, et sa matière d'aplomb */
  private facet(...points: readonly [Point, Point, Point]): void {
    const { rock } = this;
    const [a, b, c] = points;
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const long = Math.hypot(...n);
    if (long < 1e-6) {
      return;
    }
    const along = Math.abs(n[0]!) > Math.abs(n[2]!) ? 2 : 0;
    // (un flanc droit : on écarte sa normale de l'axe qu'il regarde)
    if (Math.abs(n[1]!) < 0.2 * long) {
      n[1]! *= FACETED;
      n[along]! *= Math.abs(n[along]!) < 0.2 * long ? FACETED : 1;
    }
    const bright = Math.hypot(...n);
    const luck = chance(
      Math.round(9 * (a[0] + b[0] + c[0])),
      Math.round(9 * (a[2] + b[2] + c[2]) + 40 * (a[1] + b[1] + c[1])),
    );
    for (const point of points) {
      const vertex = rock.vertex();
      rock.places.set(point, 3 * vertex);
      rock.normals.set(
        [...n.map((v) => Math.round((127 * v) / bright)), 0],
        4 * vertex,
      );
      rock.uvs.set(
        [point[along], point[1]].map((v) =>
          Math.round(65535 * (v / CRAG + 0.5)),
        ),
        2 * vertex,
      );
      const drop = Math.max(0, this.brow(point) - point[1]);
      const tint = TINT.low + TINT.spread * luck - TINT.deep * drop;
      rock.colors.fill(Math.round(255 * tint), 4 * vertex, 4 * vertex + 3);
      rock.colors[4 * vertex + 3] = 255;
      rock.corner(vertex);
    }
  }
}
