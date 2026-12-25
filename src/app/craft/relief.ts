import { BODY } from "../sim/collide";
import type { Block, Water } from "../sim/room";
import {
  type Blueprint,
  type Pool,
  type Ramp,
  type Rect,
  STOREY,
} from "./blueprint";
import { unpacked } from "./mask";

/** Ce qui fait la forme du terrain */
export type Shape = Pick<
  Blueprint,
  "ground" | "mounds" | "ramps" | "soft" | "pools"
>;

/** Le tour du terrain reste plat : ses bords s'y posent (cases) */
export const RIM = 1;
/** La surface d'un bassin sous le sol, et son fond sous la surface (m) */
export const POOL = { below: 0.05, shallow: 0.3, deep: 2.5 } as const;
/** Une eau plus profonde ne se traverse pas : les bots la contournent (m) */
const FORD = 1;
/** On adoucit jusqu'à ce que plus rien ne bouge d'autant (m) */
const [ROUNDS, STILL, STRIDE] = [600, 5e-4, 1.8];
/** Deux cases du même plan se réunissent à cet écart près (m) */
const SAME = 1.5e-3;

const round = (v: number) => Math.round(v * 1000) / 1000;
type Corners = readonly [nw: number, ne: number, sw: number, se: number];

/**
 * La hauteur du sol d'une carte, case par case : quatre coins chacune, en mètres au-dessus
 * du rez-de-chaussée. Tout la lit d'ici : collisions, dessin, objets et points de jeu.
 */
export class Relief {
  /** Aucun relief : la carte se bâtit comme avant */
  readonly flat: boolean = true;
  readonly waters: readonly Water[] = [];
  /** Le sol le plus bas et le plus haut (m) */
  readonly low: number = 0;
  readonly high: number = 0;
  private readonly rect: Rect;
  private readonly corners: Float64Array;
  /** Les cases au pinceau */
  private readonly soft: Uint8Array;
  /** La surface de l'eau de chaque case ; NaN au sec */
  private readonly surface: Float64Array;

  constructor({ ground, mounds, ramps, soft, pools }: Shape) {
    const rect = (this.rect = ground ?? { x: 0, z: 0, w: 0, d: 0 });
    const count = rect.w * rect.d;
    this.corners = new Float64Array(4 * count);
    this.surface = new Float64Array(count).fill(NaN);
    this.soft = new Uint8Array(count);
    if (!ground || !(mounds?.length || pools?.length)) {
      return;
    }
    for (const { high, ...area } of mounds ?? []) {
      this.eachIn(area, (at) => this.corners.fill(high, 4 * at, 4 * at + 4));
    }
    ramps?.forEach((ramp) => this.incline(ramp));
    const filled = (pools ?? []).map((pool) => this.dig(pool));
    const mask = unpacked(soft, count);
    if (mask.some((on) => on > 0)) {
      const hearts = this.hearts();
      this.eachIn(rect, (at) => (this.soft[at] = hearts[at] ? 0 : mask[at]!));
      this.soften();
    }
    filled.forEach((pool) => this.flood(pool));
    this.waters = this.pour();
    this.low = this.corners.reduce((a, b) => Math.min(a, b), 0);
    this.high = this.corners.reduce((a, b) => Math.max(a, b), 0);
    this.flat = this.low === 0 && this.high === 0;
  }

  /** La hauteur du sol à cet endroit ; hors du terrain, zéro */
  heightAt(x: number, z: number): number {
    const [i, j] = [Math.floor(x), Math.floor(z)];
    const at = this.at(i, j);
    return at < 0 ? 0 : this.within(at, x - i, z - j);
  }

  /** Les coins d'une case : nord-ouest, nord-est, sud-ouest, sud-est */
  cornersOf(i: number, j: number): Corners {
    const at = this.at(i, j);
    return at < 0 ? [0, 0, 0, 0] : this.four(at);
  }

  /** On n'y tient pas debout : la pente est trop raide */
  steep(i: number, j: number): boolean {
    const [nw, ne, sw, se] = this.cornersOf(i, j);
    return (
      Math.max(Math.hypot(ne - nw, sw - nw), Math.hypot(se - sw, se - ne)) >
      BODY.steep
    );
  }

  /** Combien d'eau il y a au milieu de cette case (m) */
  depth(i: number, j: number): number {
    const at = this.at(i, j);
    const deep = at < 0 ? 0 : this.surface[at]! - this.within(at, 0.5, 0.5);
    return deep > 0 ? deep : 0;
  }

  /** On ne s'y tient pas : trop raide, ou l'on se noie */
  hostile(i: number, j: number): boolean {
    return !this.flat && (this.steep(i, j) || this.drowns(i, j));
  }

  /** On s'y noie : profond ne serait-ce que dans un coin, ou une berge où l'on glisse */
  private drowns(i: number, j: number): boolean {
    const at = this.at(i, j);
    const deep = at < 0 ? 0 : this.surface[at]! - Math.min(...this.four(at));
    return deep > FORD || (deep > 0 && this.steep(i, j));
  }

  /** Le sol le plus bas et le plus haut sous ce rectangle, en mètres */
  range(x0: number, z0: number, x1: number, z1: number): [number, number] {
    let [low, high] = [Infinity, -Infinity];
    for (let j = Math.floor(z0); j < Math.max(z1, z0 + 1e-6); j++) {
      for (let i = Math.floor(x0); i < Math.max(x1, x0 + 1e-6); i++) {
        const at = this.at(i, j);
        const [a, b] = [Math.max(x0 - i, 0), Math.min(x1 - i, 1)];
        const [c, d] = [Math.max(z0 - j, 0), Math.min(z1 - j, 1)];
        for (const [u, v] of [[a, c] as const, [b, c], [a, d], [b, d]]) {
          const y = at < 0 ? 0 : this.within(at, u!, v!);
          [low, high] = [Math.min(low, y), Math.max(high, y)];
        }
      }
    }
    return [low, high];
  }

  /**
   * Le sol en blocs. `base` : d'où part chaque case ; nul, elle n'en a pas. Les cases
   * voisines d'un même plan se réunissent.
   */
  blocks(
    bottom: number,
    base: (i: number, j: number) => number | null = () => bottom,
  ): readonly Block[] {
    const { x, z, w, d } = this.rect;
    const used = new Uint8Array(w * d);
    const out: Block[] = [];
    for (let at = 0; at < used.length; at++) {
      const [i, j] = [at % w, Math.floor(at / w)];
      const from = base(x + i, z + j);
      if (used[at] || from === null) {
        continue;
      }
      const [nw, ne, sw, se] = this.four(at);
      const [gx, gz] = [ne - nw, sw - nw];
      const planar = Math.abs(se - ne - gz) < SAME;
      const deep = this.drowns(x + i, z + j);
      const joins = (a: number, b: number): boolean => {
        const next = b * w + a;
        const y = nw + gx * (a - i) + gz * (b - j);
        const own = this.four(next);
        return (
          !used[next] &&
          base(x + a, z + b) === from &&
          this.drowns(x + a, z + b) === deep &&
          [y, y + gx, y + gz, y + gx + gz].every(
            (v, k) => Math.abs(v - own[k]!) < SAME,
          )
        );
      };
      const row = (count: number, b: number) =>
        Array.from({ length: count }, (_, k) => joins(i + k, b)).every(Boolean);
      let [wide, long] = [1, 1];
      while (planar && i + wide < w && joins(i + wide, j)) {
        wide++;
      }
      while (planar && j + long < d && row(wide, j + long)) {
        long++;
      }
      for (let b = j; b < j + long; b++) {
        used.fill(1, b * w + i, b * w + i + wide);
      }
      const last = (j + long - 1) * w;
      const corners: Corners = [
        ...([nw, this.four(j * w + i + wide - 1)[1]] as const),
        ...([
          this.four(last + i)[2],
          this.four(last + i + wide - 1)[3],
        ] as const),
      ];
      const top = Math.max(...corners);
      out.push({
        look: this.steep(x + i, z + j) ? "rock" : "sand",
        ...{ hidden: true, soil: true },
        min: [x + i, from, z + j],
        max: [x + i + wide, top, z + j + long],
        ...(corners.every((v) => v === top) ? {} : { corners }),
        ...(deep ? { brink: true as const } : {}),
      });
    }
    return out;
  }

  private at(i: number, j: number): number {
    const { x, z, w, d } = this.rect;
    const [a, b] = [i - x, j - z];
    return a < 0 || b < 0 || a >= w || b >= d ? -1 : b * w + a;
  }

  private four(at: number): Corners {
    const c = this.corners;
    const k = 4 * at;
    return [c[k]!, c[k + 1]!, c[k + 2]!, c[k + 3]!];
  }

  /** La hauteur dans une case, à cette part de ses côtés : deux triangles */
  private within(at: number, u: number, v: number): number {
    const [nw, ne, sw, se] = this.four(at);
    return u + v <= 1
      ? nw + u * (ne - nw) + v * (sw - nw)
      : se + (1 - u) * (sw - se) + (1 - v) * (ne - se);
  }

  /** Chaque case de ce rectangle, sauf au bord du terrain */
  private eachIn(
    { x, z, w, d }: Rect,
    visit: (at: number, i: number, j: number) => void,
  ): void {
    const own = this.rect;
    const [i0, j0] = [Math.max(x, own.x + RIM), Math.max(z, own.z + RIM)];
    const i1 = Math.min(x + w, own.x + own.w - RIM);
    const j1 = Math.min(z + d, own.z + own.d - RIM);
    for (let j = j0; j < j1; j++) {
      for (let i = i0; i < i1; i++) {
        visit(this.at(i, j), i, j);
      }
    }
  }

  /** Une rampe va du sol juste avant son pied au sol juste après son bout */
  private incline({ to, ...area }: Ramp): void {
    const { x, z, w, d } = area;
    const across = to === "n" || to === "s";
    const [long, wide] = across ? [d, w] : [w, d];
    /** Le sol le plus courant d'une ligne de cases, juste au-delà d'un bout */
    const beyond = (line: number): number => {
      const tally = new Map<number, number>();
      for (let k = 0; k < wide; k++) {
        const y = across
          ? this.heightAt(x + k + 0.5, line + 0.5)
          : this.heightAt(line + 0.5, z + k + 0.5);
        tally.set(y, (tally.get(y) ?? 0) + 1);
      }
      return [...tally].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    };
    const [before, after] = across
      ? [beyond(z - 1), beyond(z + d)]
      : [beyond(x - 1), beyond(x + w)];
    this.eachIn(area, (at, i, j) => {
      const from = across ? j - z : i - x;
      const [near, far] = [0, 1].map((more) =>
        round(before + ((after - before) * (from + more)) / long),
      ) as [number, number];
      this.corners.set(
        across ? [near, near, far, far] : [near, far, near, far],
        4 * at,
      );
    });
  }

  /** Creuse un bassin dans le sol qui s'y trouve ; rend la hauteur de sa surface */
  private dig(pool: Pool): Pool & { readonly y: number } {
    let ground = Infinity;
    this.eachIn(pool, (at) => {
      ground = Math.min(ground, ...this.four(at));
    });
    const y = round(ground - POOL.below);
    const floor = round(y - (pool.deep ? POOL.deep : POOL.shallow));
    this.eachIn(pool, (at) => this.corners.fill(floor, 4 * at, 4 * at + 4));
    return { ...pool, y };
  }

  /**
   * Le cœur de chaque replat ne s'adoucit pas : passé en entier au pinceau, un plateau
   * garde son sommet, et un bassin son fond. Ce sont ses cases les plus loin du bord : la
   * moitié du chemin jusqu'au milieu, et la crête de ses bras plus étroits.
   */
  private hearts(): Uint8Array {
    const { w, d } = this.rect;
    const { corners } = this;
    const count = w * d;
    const y = (at: number) => corners[4 * at]!;
    const level = (at: number) =>
      [1, 2, 3].every((k) => corners[4 * at + k] === y(at));
    const around = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1];
    /** Combien de cases jusqu'au bord de son replat ; 0 : en pente */
    const far = new Uint16Array(count);
    const inner = (at: number) => {
      const [i, j] = [at % w, Math.floor(at / w)];
      return i > 0 && j > 0 && i < w - 1 && j < d - 1;
    };
    for (let at = 0; at < count; at++) {
      if (!level(at)) {
        continue;
      }
      const within =
        inner(at) &&
        around.every((by) => level(at + by) && y(at + by) === y(at));
      far[at] = within ? w + d : 1;
    }
    const nearer = (at: number, side: readonly number[]) => {
      if (far[at]! > 1) {
        far[at] = Math.min(far[at]!, ...side.map((by) => far[at + by]! + 1));
      }
    };
    for (let at = 0; at < count; at++) {
      nearer(at, around.slice(0, 4));
    }
    for (let at = count - 1; at >= 0; at--) {
      nearer(at, around.slice(4));
    }
    const out = new Uint8Array(count);
    const seen = new Uint8Array(count);
    for (let from = 0; from < count; from++) {
      if (seen[from] || far[from] === 0) {
        continue;
      }
      // Tout ce replat, d'une case à l'autre
      const all = [from];
      seen[from] = 1;
      let most = 0;
      for (let k = 0; k < all.length; k++) {
        const at = all[k]!;
        most = Math.max(most, far[at]!);
        const i = at % w;
        const sides = [i > 0 ? at - 1 : -1, i < w - 1 ? at + 1 : -1];
        for (const near of [...sides, at - w, at + w]) {
          if (near >= 0 && near < count && !seen[near] && far[near]) {
            if (y(near) === y(at)) {
              seen[near] = 1;
              all.push(near);
            }
          }
        }
      }
      for (const at of all) {
        const ridge =
          inner(at) &&
          around.every(
            (by) => far[at + by]! <= far[at]! || y(at + by) !== y(at),
          );
        out[at] = ridge || 2 * far[at]! > most ? 1 : 0;
      }
    }
    return out;
  }

  /**
   * Le pinceau : chaque sommet libre prend la moyenne de ses voisins, jusqu'à l'équilibre.
   * Ceux qui touchent une case nette en gardent la hauteur.
   */
  private soften(): void {
    const { w, d } = this.rect;
    const { soft, corners } = this;
    const wide = w + 1;
    const heights = new Float64Array(wide * (d + 1));
    const free: number[] = [];
    const seen = new Uint8Array(heights.length);
    soft.forEach((on, cell) => {
      if (!on) {
        return;
      }
      const [i, j] = [cell % w, Math.floor(cell / w)];
      for (const k of [0, 1, 2, 3]) {
        const [a, b] = [i + (k % 2), j + (k >> 1)];
        const vertex = b * wide + a;
        if (seen[vertex]) {
          continue;
        }
        seen[vertex] = 1;
        let [firm, sum, all, count] = [0, 0, 0, 0];
        // (les quatre cases autour, et leur coin qui est ici)
        for (const n of [0, 1, 2, 3]) {
          const near = (b - 1 + (n >> 1)) * w + a - 1 + (n % 2);
          const y = corners[4 * near + 3 - n]!;
          all += y;
          count++;
          if (!soft[near]) {
            sum += y;
            firm++;
          }
        }
        heights[vertex] = firm > 0 ? sum / firm : all / count;
        if (firm === 0) {
          free.push(vertex);
        }
      }
    });
    for (let turn = 0, most = 1; turn < ROUNDS && most > STILL; turn++) {
      most = 0;
      for (const v of free) {
        const near =
          heights[v - 1]! +
          heights[v + 1]! +
          heights[v - wide]! +
          heights[v + wide]!;
        const more = STRIDE * (near / 4 - heights[v]!);
        heights[v]! += more;
        most = Math.max(most, Math.abs(more));
      }
    }
    soft.forEach((on, cell) => {
      if (on) {
        const v = Math.floor(cell / w) * wide + (cell % w);
        const four = [v, v + 1, v + wide, v + wide + 1];
        corners.set(
          four.map((one) => round(heights[one]!)),
          4 * cell,
        );
      }
    });
  }

  /** L'eau emplit le bassin, puis ses berges adoucies tant qu'elles sont plus basses */
  private flood(pool: Pool & { readonly y: number }): void {
    const { w } = this.rect;
    const { y } = pool;
    const queue: number[] = [];
    const wet = (at: number) => {
      if (Number.isNaN(this.surface[at]) && Math.min(...this.four(at)) < y) {
        this.surface[at] = y;
        queue.push(at);
      }
    };
    this.eachIn(pool, wet);
    for (let at = queue.pop(); at !== undefined; at = queue.pop()) {
      for (const near of [at - 1, at + 1, at - w, at + w]) {
        if (this.soft[near]) {
          wet(near);
        }
      }
    }
  }

  /** Les nappes : les cases mouillées, réunies en rectangles */
  private pour(): readonly Water[] {
    const { x, z, w, d } = this.rect;
    const used = new Uint8Array(w * d);
    const out: Water[] = [];
    this.surface.forEach((y, at) => {
      if (used[at] || Number.isNaN(y)) {
        return;
      }
      const [i, j] = [at % w, Math.floor(at / w)];
      const joins = (a: number, b: number) =>
        !used[b * w + a] && this.surface[b * w + a] === y;
      let [wide, long] = [1, 1];
      while (i + wide < w && joins(i + wide, j)) {
        wide++;
      }
      const row = () =>
        Array.from({ length: wide }, (_, k) => joins(i + k, j + long));
      while (j + long < d && row().every(Boolean)) {
        long++;
      }
      for (let b = j; b < j + long; b++) {
        used.fill(1, b * w + i, b * w + i + wide);
      }
      const [x0, z0] = [x + i, z + j];
      out.push({ x0, z0, x1: x0 + wide, z1: z0 + long, y });
    });
    return out;
  }
}

/** Les derniers calculés : une carte se relit bien plus souvent qu'elle ne change */
const recent: { readonly of: Shape; readonly relief: Relief }[] = [];

/** Le relief de cette carte, gardé tant que ce qui le fait est le même */
export function reliefOf(plan: Shape): Relief {
  const { ground, mounds, ramps, soft, pools } = plan;
  const known = recent.find(
    ({ of }) =>
      of.ground === ground &&
      of.mounds === mounds &&
      of.ramps === ramps &&
      of.soft === soft &&
      of.pools === pools,
  );
  if (known) {
    return known.relief;
  }
  const relief = new Relief(plan);
  recent.unshift({ of: { ground, mounds, ramps, soft, pools }, relief });
  recent.length = Math.min(recent.length, 4);
  return relief;
}

/** Un plateau de cette hauteur est le sol du premier étage */
export const isUpper = (relief: Relief, i: number, j: number): boolean =>
  !relief.flat && relief.cornersOf(i, j).every((y) => y === STOREY);
