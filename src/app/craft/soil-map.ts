import { type Blueprint, ERAS, FIELD } from "./blueprint";
import { unpacked } from "./mask";
import { chance, soilEraOf } from "./rims";

/** Carreaux par mètre, et sur tout un côté : la plus grande carte y tient */
export const FINE = 4;
export const SPAN = FIELD * FINE;
/** De combien la limite entre deux sols hésite (0 : droite) */
const WILD = 0.55;

/** Le sol de chaque quart de mètre, un rang dans `ERAS` ; le coin est en mètres sur la grille */
export interface SoilMap {
  readonly x: number;
  readonly z: number;
  readonly cells: Uint8Array;
}

/**
 * Les sols peints d'une carte ; nul s'il n'y en a pas : le terrain garde alors sa matière.
 * D'une case à l'autre, la limite passe où les deux pèsent autant, à un hasard près : les
 * coins s'arrondissent, et le trait n'est jamais droit.
 */
export function soilMap(plan: Blueprint): SoilMap | null {
  const { ground, paint } = plan;
  if (!ground || !paint) {
    return null;
  }
  const { x, z, w, d } = ground;
  const mask = unpacked(paint, w * d, ERAS.length);
  if (mask.every((one) => one === 0)) {
    return null;
  }
  const own = ERAS.indexOf(soilEraOf(plan));
  const soils = mask.map((one) => (one ? one - 1 : own));
  const cells = new Uint8Array(SPAN * SPAN).fill(own);
  const weights = new Float32Array(ERAS.length);
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < w; i++) {
      const here = soils[j * w + i]!;
      const near = (di: number, dj: number) =>
        soils[
          Math.min(d - 1, Math.max(0, j + dj)) * w +
            Math.min(w - 1, Math.max(0, i + di))
        ]!;
      let mixed = false;
      for (let k = 0; k < 9; k++) {
        mixed ||= near((k % 3) - 1, Math.floor(k / 3) - 1) !== here;
      }
      for (let b = 0; b < FINE; b++) {
        const [v, fz] = [j * FINE + b, (b + 0.5) / FINE - 0.5];
        if (!mixed) {
          const from = v * SPAN + i * FINE;
          cells.fill(here, from, from + FINE);
          continue;
        }
        for (let a = 0; a < FINE; a++) {
          const [u, fx] = [i * FINE + a, (a + 0.5) / FINE - 0.5];
          // Le poids des quatre cases les plus proches, puis un peu de hasard
          const [di, dj] = [Math.sign(fx), Math.sign(fz)];
          const [px, pz] = [Math.abs(fx), Math.abs(fz)];
          weights.fill(0);
          weights[here]! += (1 - px) * (1 - pz);
          weights[near(di, 0)]! += px * (1 - pz);
          weights[near(0, dj)]! += (1 - px) * pz;
          weights[near(di, dj)]! += px * pz;
          let [best, most] = [here, -1];
          weights.forEach((weight, soil) => {
            const [gu, gv] = [x * FINE + u, z * FINE + v];
            const luck =
              0.6 * chance(gu * 1024 + gv, 800 + soil) +
              0.4 * chance((gu >> 1) * 1024 + (gv >> 1), 810 + soil);
            const score = weight + WILD * (luck - 0.5);
            if (weight > 0 && score > most) {
              [best, most] = [soil, score];
            }
          });
          cells[v * SPAN + u] = best;
        }
      }
    }
  }
  return { x, z, cells };
}
