import { ERAS, type Era } from "./blueprint";
import { CELLS, SHEET } from "./cells";
import type { KitPart } from "./kit";
import type { Grid } from "./lattice";
import { unpacked } from "./mask";
import { chance, soilEraOf } from "./rims";
import type { Box } from "./shapes";
import { outdoors } from "./storeys";
import { solidsOf } from "./thing-box";

/** Combien de touffes différentes a chaque sol */
export const TUFTS = 4;
/** Touffes par case, au plus */
const MOST = 3;
/** Elles restent en dedans de leur case : au bord d'une falaise, rien ne dépasse (m) */
const EDGE = 0.16;
/** Un pied sort de terre d'un peu plus bas (m) */
const ROOT = 0.03;

/** Une touffe, en mètres sur la grille */
export interface Tuft {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
  readonly scale: number;
  readonly era: Era;
  readonly shape: number;
}

/** Les touffes d'une carte : là où l'on en a peint, dehors, sur de la terre et au sec */
export function tuftsOf(
  lattice: Pick<Grid, "plan" | "cell" | "houseAt" | "relief" | "soilAt">,
): readonly Tuft[] {
  const { plan, relief } = lattice;
  const { ground, grass, paint, things = [] } = plan;
  if (!ground || !grass) {
    return [];
  }
  const { x, z, w, d } = ground;
  const mask = unpacked(grass, w * d);
  const soils = unpacked(paint, w * d, ERAS.length);
  const own = soilEraOf(plan);
  // (un objet ne se traverse pas : rien ne pousse dedans)
  const taken = new Map<string, Box[]>();
  for (const box of things.flatMap(solidsOf)) {
    for (let j = Math.floor(box[2]); j <= box[5]; j++) {
      for (let i = Math.floor(box[0]); i <= box[3]; i++) {
        const key = `${i},${j}`;
        taken.set(key, [...(taken.get(key) ?? []), box]);
      }
    }
  }
  const tufts: Tuft[] = [];
  mask.forEach((on, c) => {
    const [i, j] = [x + (c % w), z + Math.floor(c / w)];
    if (
      !on ||
      !outdoors(lattice, i, j) ||
      relief.steep(i, j) ||
      relief.depth(i, j) > 0
    ) {
      return;
    }
    const seed = i * 4096 + j;
    const count = 1 + Math.floor(chance(seed, 700) * MOST);
    const era = soils[c] ? ERAS[soils[c]! - 1]! : own;
    const boxes = taken.get(`${i},${j}`);
    for (let k = 0; k < count; k++) {
      const rnd = (n: number) => chance(seed, 710 + 8 * k + n);
      const [px, pz] = [0, 1].map((n) => EDGE + (1 - 2 * EDGE) * rnd(n)) as [
        ...[number, number],
      ];
      const [gx, gz] = [i + px, j + pz];
      if (
        boxes?.some((b) => gx > b[0] && gx < b[3] && gz > b[2] && gz < b[5])
      ) {
        continue;
      }
      tufts.push({
        ...{ x: gx, y: relief.heightAt(gx, gz) - ROOT, z: gz, era },
        turn: Math.floor(360 * rnd(2)),
        scale: 0.75 + 0.5 * rnd(3),
        shape: Math.floor(TUFTS * rnd(4)),
      });
    }
  });
  return tufts;
}

/** L'herbe d'un sol : du pied au bout, sa hauteur, sa largeur, et combien elle se couche (m) */
interface Blade {
  readonly foot: string;
  readonly tip: string;
  readonly high: number;
  readonly wide: number;
  readonly lean: number;
}
const BLADES: Readonly<Record<Era, Blade>> = {
  // De la paille, des brins givrés, des mauvaises herbes, une plante rouge, un gazon haut
  town: { foot: "#8c6d3f", tip: "#dcc07c", high: 0.3, wide: 0.05, lean: 0.17 },
  castle: {
    ...{ foot: "#8294b0", tip: "#f2f7ff" },
    ...{ high: 0.2, wide: 0.06, lean: 0.14 },
  },
  tower: {
    ...{ foot: "#56604a", tip: "#93a372" },
    ...{ high: 0.17, wide: 0.06, lean: 0.15 },
  },
  alley: {
    ...{ foot: "#3c4838", tip: "#74885c" },
    ...{ high: 0.2, wide: 0.06, lean: 0.16 },
  },
  planet: {
    ...{ foot: "#7a3440", tip: "#e8a068" },
    ...{ high: 0.28, wide: 0.07, lean: 0.12 },
  },
  manor: {
    ...{ foot: "#476530", tip: "#88ab50" },
    ...{ high: 0.27, wide: 0.07, lean: 0.18 },
  },
  karaoke: {
    ...{ foot: "#2c4438", tip: "#5f9a72" },
    ...{ high: 0.18, wide: 0.06, lean: 0.15 },
  },
};

const linear = (v: number) =>
  v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
const toneOf = (hex: string, k: number) =>
  [1, 3, 5].map((at) =>
    Math.min(
      255,
      Math.round(255 * k * linear(parseInt(hex.slice(at, at + 2), 16) / 255)),
    ),
  );

/** Quatre brins en couronne, un peu couchés vers le dehors, vus des deux côtés */
function tuft(era: Era, shape: number): readonly KitPart[] {
  const { foot, tip, high, wide, lean } = BLADES[era];
  const places: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const tints: number[] = [];
  const index: number[] = [];
  // (une seule latte claire, sans son joint : c'est la teinte qui la peint)
  const [cx, cy] = CELLS["white"]!;
  const seed = 9000 + 16 * ERAS.indexOf(era) + shape;
  for (let k = 0; k < 4; k++) {
    const rnd = (n: number) => chance(seed, 8 * k + n);
    const turn = ((k + 0.7 * rnd(0)) / 4) * 2 * Math.PI;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [near, tall] = [0.03 + 0.05 * rnd(1), high * (0.65 + 0.35 * rnd(2))];
    const out = near + lean * (0.4 + 0.6 * rnd(3));
    const half = wide * (0.7 + 0.5 * rnd(4));
    const bright = 0.85 + 0.3 * rnd(5);
    const first = places.length / 3;
    for (const [r, side, y, hex] of [
      [near, -half, 0, foot],
      [near, half, 0, foot],
      [out, 0, tall + ROOT, tip],
    ] as const) {
      places.push(c * r - s * side, y, s * r + c * side);
      // (elle prend la lumière du sol, pas celle de ses faces)
      normals.push(0.25 * c, 0.94, 0.25 * s);
      uvs.push(
        (cx + 25 + 14 * (rnd(6) - 0.5) + 30 * side) / SHEET,
        (cy + 39.5 - (6 * y) / (tall + ROOT)) / SHEET,
      );
      tints.push(...toneOf(hex, bright));
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 1);
  }
  return [
    {
      ...{ slot: "planche", count: places.length / 3, narrow: false },
      places: new Float32Array(places),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      tints: new Uint8Array(tints),
      index: new Uint32Array(index),
    },
  ];
}

const made = new Map<string, readonly KitPart[]>();

/** Une touffe, d'après son nom : `herbe:manor:2` */
export function grassParts(name: string): readonly KitPart[] | undefined {
  if (!name.startsWith("herbe:")) {
    return undefined;
  }
  let parts = made.get(name);
  if (!parts) {
    const [, era, shape] = name.split(":") as [string, Era, string];
    made.set(name, (parts = tuft(era, Number(shape))));
  }
  return parts;
}
