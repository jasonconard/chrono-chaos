import { STOREY, isOpening } from "./blueprint";
import { shiftOf } from "./build-room";
import type { Grid } from "./lattice";
import { EARTH, ROCK, TUFT, type Zone } from "./weld";

/** Jusqu'où un mur assombrit le sol, et jusqu'à quelle hauteur il s'assombrit (m) */
const REACH = 1.8;
const FOOT = 1.2;
/** La lumière qui reste tout contre un mur, et au pied d'un objet */
const FLOOR = 0.42;
const BASE = 0.6;

/** Vue de si haut, une herbe se perdrait dans son sol : elle y est plus vive */
const FRESH = 1.6;

/** De 0, contre un mur, à 1 : en douceur, vite au début */
const ease = (far: number) => {
  const t = Math.min(1, far / REACH);
  return t * (2 - t);
};

/**
 * La lumière simple de la maquette : une ombre douce au pied des murs et des objets,
 * pour lire les volumes sans calculer la vraie. Elle se range dans le quatrième octet de
 * la teinte, celui du ciel dans une carte jouée (bake.ts). `shown` : l'étage regardé ;
 * les murs cachés n'assombrissent pas le plateau où ils sont posés.
 */
export function soften(
  zones: readonly Zone[],
  grid: Grid,
  shown = Infinity,
): void {
  const { x, z, w, d } = grid.bounds;
  const [dx, dz] = shiftOf(grid);
  const [wide, deep] = [2 * w + 1, 2 * d + 1];
  const levels = new Map<number, Float32Array>();
  /** La lumière du sol tous les demi-mètres */
  const fieldOf = (level: number): Float32Array => {
    let field = levels.get(level);
    if (!field) {
      levels.set(level, (field = new Float32Array(wide * deep).fill(1)));
      for (let j = 0; j <= d; j++) {
        for (let i = 0; i <= w; i++) {
          for (const axis of ["x", "z"] as const) {
            const { kind } = grid.edge(level, axis, x + i, z + j);
            if (kind === "wall" || isOpening(kind)) {
              splat(field, 2 * i, 2 * j, axis === "x");
            }
          }
        }
      }
    }
    return field;
  };
  /** Un mètre de mur, à partir de ce demi-mètre */
  const splat = (field: Float32Array, a: number, b: number, flat: boolean) => {
    const most = Math.ceil(2 * REACH);
    const [long, across] = flat ? [2, 0] : [0, 2];
    for (let v = b - most; v <= b + across + most; v++) {
      for (let u = a - most; u <= a + long + most; u++) {
        if (u < 0 || v < 0 || u >= wide || v >= deep) {
          continue;
        }
        const du = Math.max(a - u, 0, u - a - long);
        const dv = Math.max(b - v, 0, v - b - across);
        const light = ease(Math.hypot(du, dv) / 2);
        const at = v * wide + u;
        field[at] = Math.min(field[at]!, light);
      }
    }
  };
  /** Le sol de cet étage, à l'ombre de ses murs ; en mètres sur la grille */
  const floored = (level: number, px: number, pz: number): number => {
    const u = Math.round(2 * (px - x));
    const v = Math.round(2 * (pz - z));
    const inside = u >= 0 && v >= 0 && u < wide && v < deep;
    const field = inside ? fieldOf(level)[v * wide + u]! : 1;
    return FLOOR + (1 - FLOOR) * field;
  };
  const land = grid.relief.flat ? null : new Hollows(grid);
  for (const zone of zones) {
    const { places, normals, colors, count, square, loose } = zone;
    const earth = land && (square === EARTH || square === ROCK);
    for (let i = 0; i < count; i++) {
      const y = places[3 * i + 1]!;
      const [px, pz] = [places[3 * i]! - dx, places[3 * i + 2]! - dz];
      let light: number;
      if (earth) {
        // (un peu devant la roche : là d'où on la voit)
        const [ax, az] = [normals[4 * i]!, normals[4 * i + 2]!].map(
          (n) => (square === ROCK ? 0.35 * n : 0) / 127,
        ) as [number, number];
        const level = y > STOREY - 0.01 ? 1 : 0;
        const near = square === EARTH && level <= shown;
        const walls = near ? floored(level, px, pz) : 1;
        light = Math.min(walls, land.at(px + ax, y, pz + az));
      } else if (loose[i] === TUFT) {
        // (une herbe a la lumière du sol, un peu plus sombre au pied)
        const high = grid.relief.heightAt(px, pz);
        const lit = Math.min(1, 0.72 + 1.4 * Math.max(0, y - high));
        for (let k = 0; k < 3; k++) {
          colors[4 * i + k] = Math.min(255, FRESH * colors[4 * i + k]!);
        }
        light = lit * floored(high > STOREY - 0.01 ? 1 : 0, px, pz);
      } else {
        const level = Math.floor(y / STOREY + 0.005);
        const up = y - (land?.under(px, y, pz) ?? level * STOREY);
        light =
          normals[4 * i + 1]! > 120 && up < 0.02
            ? floored(level, px, pz)
            : Math.min(1, BASE + ((1 - BASE) * up) / FOOT);
      }
      colors[4 * i + 3] = Math.round(255 * light);
    }
  }
}

/** Autour d'un point, où l'on regarde si le sol monte : 8 directions, à deux distances (m) */
const LOOKS = Array.from({ length: 16 }, (_, k) => {
  const far = k < 8 ? 0.7 : 1.7;
  const turn = ((k + (k < 8 ? 0 : 0.5)) / 8) * 2 * Math.PI;
  return [Math.cos(turn) * far, Math.sin(turn) * far, far] as const;
});

/** Les creux d'un terrain sculpté : plus le sol monte autour, moins le ciel y éclaire */
class Hollows {
  /** Le milieu de chaque case, et si elle est dehors */
  private readonly tops: Float32Array;
  private readonly out: Uint8Array;

  constructor(private readonly grid: Grid) {
    const { x, z, w, d } = grid.bounds;
    this.tops = new Float32Array(w * d);
    this.out = new Uint8Array(w * d);
    for (let c = 0; c < w * d; c++) {
      const [i, j] = [x + (c % w), z + Math.floor(c / w)];
      this.tops[c] = grid.relief.heightAt(i + 0.5, j + 0.5);
      this.out[c] = grid.soilAt(i, j) === null ? 0 : 1;
    }
  }

  private cell(px: number, pz: number): number {
    const { x, z, w, d } = this.grid.bounds;
    const [i, j] = [Math.floor(px - x), Math.floor(pz - z)];
    return i < 0 || j < 0 || i >= w || j >= d ? -1 : j * w + i;
  }

  /** La lumière d'un point du terrain, de `FLOOR` au fond d'un trou étroit à 1 */
  at(px: number, y: number, pz: number): number {
    let shut = 0;
    for (const [ax, az, far] of LOOKS) {
      const c = this.cell(px + ax, pz + az);
      const over = c < 0 ? 0 : this.tops[c]! - y;
      if (over > 0.05) {
        shut += Math.atan(over / far);
      }
    }
    return Math.max(FLOOR, 1 - (1.35 * shut) / (LOOKS.length * (Math.PI / 2)));
  }

  /** Le sol sous ce point, s'il est dehors et au-dessus */
  under(px: number, y: number, pz: number): number | null {
    const c = this.cell(px, pz);
    if (c < 0 || !this.out[c]) {
      return null;
    }
    const high = this.grid.relief.heightAt(px, pz);
    return y > high - 0.3 ? high : null;
  }
}
