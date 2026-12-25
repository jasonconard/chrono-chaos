import { STOREY, isOpening } from "./blueprint";
import { shiftOf } from "./build-room";
import type { Grid } from "./lattice";
import type { Zone } from "./weld";

/** Jusqu'où un mur assombrit le sol, et jusqu'à quelle hauteur il s'assombrit (m) */
const REACH = 1.8;
const FOOT = 1.2;
/** La lumière qui reste tout contre un mur, et au pied d'un objet */
const FLOOR = 0.42;
const BASE = 0.6;

/** De 0, contre un mur, à 1 : en douceur, vite au début */
const ease = (far: number) => {
  const t = Math.min(1, far / REACH);
  return t * (2 - t);
};

/**
 * La lumière simple de la maquette : une ombre douce au pied des murs et des objets,
 * pour lire les volumes sans calculer la vraie. Elle se range dans le quatrième octet de
 * la teinte, celui du ciel dans une carte jouée (bake.ts).
 */
export function soften(zones: readonly Zone[], grid: Grid): void {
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
  for (const { places, normals, colors, count } of zones) {
    for (let i = 0; i < count; i++) {
      const y = places[3 * i + 1]!;
      const level = Math.floor(y / STOREY + 0.005);
      const up = y - level * STOREY;
      let light: number;
      if (normals[4 * i + 1]! > 120 && up < 0.02) {
        const u = Math.round(2 * (places[3 * i]! - dx - x));
        const v = Math.round(2 * (places[3 * i + 2]! - dz - z));
        const inside = u >= 0 && v >= 0 && u < wide && v < deep;
        const field = inside ? fieldOf(level)[v * wide + u]! : 1;
        light = FLOOR + (1 - FLOOR) * field;
      } else {
        light = Math.min(1, BASE + ((1 - BASE) * up) / FOOT);
      }
      colors[4 * i + 3] = Math.round(255 * light);
    }
  }
}
