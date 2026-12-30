import type { DataTexture } from "three/webgpu";
import type { Era, Horizon, Land } from "../craft/blueprint";
import {
  type Rgb,
  grain,
  painted,
  pixelTexture,
  shade,
} from "./pixel-textures";

type Paint = (x: number, y: number) => Rgb;

/** Un sol sans dessin : des grains, des taches, et de loin en loin un texel d'une autre teinte */
const loose =
  (base: Rgb, speck: Rgb, rare: number, seed: number, rough = 1): Paint =>
  (x, y) => {
    if (grain(x, y, seed) > rare) {
      return speck;
    }
    const patch = grain(x >> 3, y >> 3, seed + 1) * 0.06 * rough;
    return shade(base, 0.91 + patch + grain(x, y, seed + 2) * 0.09 * rough);
  };

/** Le sol de chaque horizon, 64 px pour 2 m : le terrain d'une carte et ce qui le continue */
const SOILS: Readonly<Record<Exclude<Era, "town">, Paint>> = {
  // De la neige, un peu bleue dans les creux
  castle: loose([194, 205, 224], [176, 190, 216], 0.985, 21, 0.8),
  // Des dalles de béton d'un mètre, et leurs joints
  tower: (x, y) => {
    const slab = grain(x >> 5, y >> 5, 25);
    const joint = x % 32 === 0 || y % 32 === 0;
    const lip = x % 32 === 1 || y % 32 === 1;
    const k = 0.88 + slab * 0.1 + grain(x, y, 26) * 0.06;
    return shade([148, 152, 160], joint ? 0.62 : lip ? k * 1.08 : k);
  },
  // Du bitume et ses gravillons
  alley: loose([82, 85, 97], [98, 101, 113], 0.96, 31, 0.8),
  planet: loose([206, 120, 80], [170, 90, 64], 0.985, 41),
  manor: (x, y) => {
    // (des brins en touffes, plus clairs au bout)
    const blade = grain(x, y >> 2, 51);
    const tuft = grain(x >> 2, y >> 3, 52);
    const tone: Rgb = blade > 0.84 ? [106, 126, 68] : [88, 110, 60];
    return shade(tone, 0.84 + tuft * 0.12 + grain(x, y, 53) * 0.1);
  },
  // De l'asphalte mouillé : des flaques bleu nuit, où traîne la couleur des néons
  karaoke: (x, y) => {
    const wave = (n: number) => Math.sin((n * Math.PI) / 32);
    const wet =
      wave(x) + wave(2 * y + 9) * 0.7 + wave(x * 2 - y) * 0.6 >
      0.95 - 0.5 * grain(x >> 1, y >> 1, 72);
    if (!wet) {
      return loose([58, 62, 78], [88, 92, 110], 0.965, 71, 0.9)(x, y);
    }
    const streak = grain(x >> 1, y >> 4, 73);
    const tone: Rgb =
      streak > 0.9
        ? [120, 58, 104]
        : streak > 0.8
          ? [44, 98, 122]
          : [36, 42, 68];
    return shade(tone, 0.92 + grain(x, y >> 2, 74) * 0.14);
  },
};

/** La roche d'un escarpement, quand un côté de la carte est un vide */
const strata =
  (base: Rgb, seed: number, deep = 0.2): Paint =>
  (x, y) => {
    const bend = Math.round(Math.sin((x * Math.PI) / 32) * 2);
    const bed = grain(0, ((y + bend + 64) % 64) >> 3, seed) * deep;
    const crack = (x + Math.round(Math.sin(y / 6) * 3) + 64) % 32 === 0;
    const k = 0.8 + bed + grain(x >> 2, y >> 1, seed + 1) * 0.1;
    return shade(base, crack && y % 32 > 9 ? 0.8 : k);
  };
const CLIFFS: Readonly<Record<Exclude<Land, "town">, Paint>> = {
  castle: strata([138, 133, 134], 61),
  tower: strata([120, 124, 132], 62, 0.05),
  // Un mur de soutènement
  alley: (x, y) => {
    const row = y >> 3;
    const joint = y % 8 === 0 || (x + (row % 2) * 8) % 16 === 0;
    const brick = grain((x + (row % 2) * 8) >> 4, row, 63);
    return shade([128, 92, 84], joint ? 0.66 : 0.82 + brick * 0.22);
  },
  planet: strata([196, 104, 76], 64, 0.3),
  manor: strata([126, 124, 102], 65),
};

// (une avenue : le bitume de la ruelle, entre des murs de béton)
export const soilOf = (horizon: Horizon | Era): DataTexture =>
  horizon === "town"
    ? pixelTexture("sand")
    : painted(SOILS[horizon === "avenue" ? "alley" : horizon]);

export const cliffOf = (horizon: Horizon): DataTexture =>
  horizon === "town"
    ? pixelTexture("rock")
    : painted(CLIFFS[horizon === "avenue" ? "tower" : horizon]);
