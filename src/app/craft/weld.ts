import { SHEET, TILE } from "./cells";
import { shiftOf } from "./build-room";
import { dressOf } from "./dresses";
import type { Kit, KitPart } from "./kit";
import { GROUND, type Lattice, each } from "./lattice";
import type { Placed, Plane } from "./place-pieces";
import { shapeOf } from "./rim-pieces";
import {
  KITS,
  type Layout,
  cellAt,
  eraIn,
  isLitAt,
  layoutOf,
  signAt,
} from "./sheets";

/** Un gros maillage : tout ce qui se dessine d'un coup, dans un carré de la carte */
export interface Zone {
  /** Lequel : `squareOf` */
  readonly square: string;
  readonly count: number;
  readonly places: Float32Array;
  /** Sur un octet par axe, -127 à 127 ; le quatrième dit comment couper (caps.ts) */
  readonly normals: Int8Array;
  readonly uvs: Uint16Array;
  /** La teinte, en lumière linéaire ; le quatrième octet est pour le ciel (bake.ts) */
  readonly colors: Uint8Array;
  readonly index: Uint32Array;
  /** 1 : un objet ou une pièce fine, dont la lumière peut être moins fine ; 2 à 5 : la flamme d'un circuit ; 6 : un brin d'herbe */
  readonly loose: Uint8Array;
  /** Où sont les coins de chaque objet dans `index` : son rang, le premier, et combien ; trois nombres par morceau */
  readonly spans: Uint32Array;
}

/** Dans `loose` : la première flamme, et l'herbe */
export const [FIRE, TUFT] = [2, 6] as const;
/** Une flamme : le rang de son circuit ; nul pour le reste */
export const fireOf = (loose: number): number | null =>
  loose >= FIRE && loose < TUFT ? loose - FIRE : null;

/** Les deux qui ne sont pas des carrés : le terrain, et la roche de ses flancs */
export const [EARTH, ROCK] = ["terrain", "roche"] as const;

/** Le côté d'un maillage (m) : assez grand pour peu d'appels, assez petit pour en cacher */
export const ZONE = 16;
/** Le carré où se range ce qui est posé là, dans le repère du monde */
export const squareOf = (x: number, z: number, zone = ZONE): string =>
  `${Math.floor(x / zone)},${Math.floor(z / zone)}`;
/** On rentre un peu dans chaque matière : la voisine ne déborde pas (pixels) */
const INSET = 0.4;

const linear = (v: number) =>
  v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
const tones = new Map<string, readonly [number, number, number]>();
/** « #rrggbb » en lumière linéaire, de 0 à 255 */
function toneOf(hex: string): readonly [number, number, number] {
  let tone = tones.get(hex);
  if (!tone) {
    const at = (i: number) =>
      Math.round(255 * linear(parseInt(hex.slice(i, i + 2), 16) / 255));
    tone = [at(1), at(3), at(5)];
    tones.set(hex, tone);
  }
  return tone;
}

/** Des pièces fines : leur lumière ne varie presque pas d'un bord à l'autre */
const SLIM =
  /^(balustrade|pote|rampe|frise|cloture|cha|corniche|fronton-|volets|poutre|rive-)/;

/** Des tableaux qui grandissent, pour un maillage dont on ne sait pas la taille */
export class Pile {
  count = 0;
  corners = 0;
  places = new Float32Array(3 * 4096);
  normals = new Int8Array(4 * 4096);
  uvs = new Uint16Array(2 * 4096);
  colors = new Uint8Array(4 * 4096);
  loose = new Uint8Array(4096);
  index = new Uint32Array(8192);
  private readonly spans: number[] = [];

  constructor(private readonly square: string) {}

  vertex(): number {
    if (this.count === this.loose.length) {
      const grow = <T extends Float32Array | Int8Array | Uint16Array>(
        from: T,
        make: new (size: number) => T,
      ): T => {
        const to = new make(from.length * 2);
        to.set(from);
        return to;
      };
      this.places = grow(this.places, Float32Array);
      this.normals = grow(this.normals, Int8Array);
      this.uvs = grow(this.uvs, Uint16Array);
      const [colors, loose] = [this.colors, this.loose];
      this.colors = new Uint8Array(colors.length * 2);
      this.colors.set(colors);
      this.loose = new Uint8Array(loose.length * 2);
      this.loose.set(loose);
    }
    return this.count++;
  }

  corner(vertex: number): void {
    if (this.corners === this.index.length) {
      const index = new Uint32Array(this.index.length * 2);
      index.set(this.index);
      this.index = index;
    }
    this.index[this.corners++] = vertex;
  }

  /** Ces coins, jusqu'au dernier, sont ceux de cet objet */
  own(thing: number, from: number): void {
    const { spans, corners } = this;
    const last = spans.length - 3;
    if (last >= 0 && spans[last] === thing && spans[last + 2] === from) {
      spans[last + 2] = corners;
    } else if (corners > from) {
      spans.push(thing, from, corners);
    }
  }

  done(): Zone {
    const { count, square, spans } = this;
    return {
      ...{ square, count },
      spans: Uint32Array.from(spans, (v, k) =>
        k % 3 === 2 ? v - spans[k - 1]! : v,
      ),
      places: this.places.slice(0, 3 * count),
      normals: this.normals.slice(0, 4 * count),
      uvs: this.uvs.slice(0, 2 * count),
      colors: this.colors.slice(0, 4 * count),
      loose: this.loose.slice(0, count),
      index: this.index.slice(0, this.corners),
    };
  }
}

/** Un sommet dans le repère de sa pièce : x, y, z, puis u et v en mètres */
type Corner = readonly number[];

/** Ce qui reste d'un polygone d'un côté d'un plan */
function cut(shape: readonly Corner[], [a, b, c, d]: Plane): Corner[] {
  const out: Corner[] = [];
  const side = (p: Corner) => a * p[0]! + b * p[1]! + c * p[2]! - d;
  for (let i = 0; i < shape.length; i++) {
    const [p, q] = [shape[i]!, shape[(i + 1) % shape.length]!];
    const [sp, sq] = [side(p), side(q)];
    if (sp <= 1e-6) {
      out.push(p);
    }
    if ((sp < -1e-6 && sq > 1e-6) || (sp > 1e-6 && sq < -1e-6)) {
      const t = sp / (sp - sq);
      out.push(p.map((v, k) => v + (q[k]! - v) * t));
    }
  }
  return out;
}

/** Le terrain nu et plat : un carreau par case, sans matière (elle se répète dans le monde) ; sculpté, il est dans cliffs.ts */
export function terrain(lattice: Lattice): Zone {
  const { x, z, w, d } = lattice.bounds;
  const [dx, dz] = shiftOf(lattice);
  const pile = new Pile(EARTH);
  const known = new Map<number, number>();
  const at = (i: number, j: number) => {
    const key = (j - z) * (w + 1) + i - x;
    let vertex = known.get(key);
    if (vertex === undefined) {
      vertex = pile.vertex();
      pile.places.set([i + dx, 0, j + dz], 3 * vertex);
      pile.normals.set([0, 127, 0, 0], 4 * vertex);
      pile.colors.fill(255, 4 * vertex, 4 * vertex + 4);
      known.set(key, vertex);
    }
    return vertex;
  };
  each(lattice.bounds, (i, j) => {
    const cell = lattice.cell(0, i, j);
    const hall = cell && lattice.halls[cell.hall];
    const bare = cell && (cell.hall === GROUND || (hall && dressOf(hall).bare));
    if (bare && cell.floor && j < z + d) {
      const [a, b] = [at(i, j), at(i + 1, j)];
      const [c, e] = [at(i, j + 1), at(i + 1, j + 1)];
      [a, c, b, b, c, e].forEach((vertex) => pile.corner(vertex));
    }
  });
  return pile.done();
}

/** Une carte western : sa planche, telle quelle */
const PLAIN = layoutOf(["town"]);

/**
 * Soude les pièces posées en quelques maillages, coupées et habillées ; `layout` : où est la
 * planche de chaque univers dans l'image qui les réunit (sheets.ts)
 */
export function weld(
  placed: readonly Placed[],
  kit: Kit,
  zone = ZONE,
  layout: Layout = PLAIN,
): Zone[] {
  const piles = new Map<string, Pile>();
  for (const one of placed) {
    const parts = shapeOf(kit, one);
    if (!parts) {
      throw new Error(`Le kit n'a pas de pièce « ${one.piece} »`);
    }
    const key = squareOf(one.x, one.z, zone);
    let pile = piles.get(key);
    if (!pile) {
      piles.set(key, (pile = new Pile(key)));
    }
    const from = pile.corners;
    for (const part of parts) {
      add(pile, one, part, layout);
    }
    if (one.thing !== undefined) {
      pile.own(one.thing, from);
    }
  }
  return [...piles.values()].map((pile) => pile.done());
}

const spin = (turn: number): readonly [cos: number, sin: number] => {
  const quarter = (((turn / 90) % 4) + 4) % 4;
  return Number.isInteger(quarter)
    ? ([
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ][quarter] as [number, number])
    : [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
};

/** Où tombe un point de la matière sur l'image, en pixels */
function sheet(
  one: Placed,
  { slot, narrow }: KitPart,
  layout: Layout,
): { map: (u: number, v: number) => [number, number]; tint: string | null } {
  if (slot === "planche") {
    const era = eraIn(one.piece);
    const [x, y] = layout.at[era] ?? [0, 0];
    const { high } = KITS[era] ?? { high: SHEET };
    return { map: (u, v) => [x + u * SHEET, y + v * high], tint: null };
  }
  if (slot === "sign") {
    const [x, y, w, h] = signAt(one.image ?? "", layout);
    return { map: (u, v) => [x + u * w, y + v * h], tint: "#ffffff" };
  }
  const paints = one.dress!.paints;
  const paint = paints[slot === "base" && one.raised ? "band" : slot];
  const [cell, tint] = paint ?? ["wood", "#ffffff"];
  const [x, y] = cellAt(cell, layout);
  const [du, dv] = (narrow && one.shift) || [0, 0];
  const k = (TILE - 2 * INSET) / 2;
  return {
    map: (u, v) => [x + INSET + (u + du) * k, y + INSET + (v + dv) * k],
    tint,
  };
}

function add(pile: Pile, one: Placed, part: KitPart, layout: Layout): void {
  const { places, normals, uvs, tints, index, count } = part;
  const { map, tint } = sheet(one, part, layout);
  const tone = toneOf(tint ?? "#ffffff");
  const [cos, sin] = spin(one.turn);
  const [sx, sy, sz] = one.scale ?? [1, 1, 1];
  // (les murs d'un bâtiment méritent la même lumière que ceux d'une salle)
  const small = part.slot === "planche" && !one.piece.includes(".");
  const slim = small || SLIM.test(one.piece) ? 1 : 0;
  const loose = one.piece.startsWith("herbe:") ? TUFT : slim;
  const flame = FIRE + (one.circuit ?? 0);
  const emit = (
    ...[x, y, z, u, v]: [number, number, number, number, number]
  ): ((from: number) => number) => {
    return (from) => {
      const i = pile.vertex();
      const [lx, lz] = [x * sx, z * sz];
      pile.places[3 * i] = one.x + lx * cos + lz * sin;
      pile.places[3 * i + 1] = one.y + y * sy;
      pile.places[3 * i + 2] = one.z - lx * sin + lz * cos;
      const nx = normals[3 * from]! * Math.sign(sx);
      const nz = normals[3 * from + 2]! * Math.sign(sz);
      pile.normals[4 * i] = Math.round(127 * (nx * cos + nz * sin));
      pile.normals[4 * i + 1] = Math.round(127 * normals[3 * from + 1]!);
      pile.normals[4 * i + 2] = Math.round(127 * (nz * cos - nx * sin));
      pile.normals[4 * i + 3] = one.sides ?? 0;
      const [px, py] = map(u, v);
      pile.uvs[2 * i] = Math.round((65535 * px) / layout.wide);
      pile.uvs[2 * i + 1] = Math.round((65535 * py) / layout.high);
      for (let k = 0; k < 3; k++) {
        pile.colors[4 * i + k] = tints ? tints[3 * from + k]! : tone[k]!;
      }
      pile.colors[4 * i + 3] = 255;
      pile.loose[i] = tint === null && isLitAt(px, py, layout) ? flame : loose;
      return i;
    };
  };
  const planes = one.clip ?? [];
  const known = new Int32Array(count).fill(-1);
  const whole = (i: number) => {
    if (known[i] === -1) {
      const p = 3 * i;
      known[i] = emit(
        ...([places[p]!, places[p + 1]!, places[p + 2]!] as const),
        ...([uvs[2 * i]!, uvs[2 * i + 1]!] as const),
      )(i);
    }
    return known[i]!;
  };
  // (retournée comme dans un miroir, une face se lit à l'envers)
  const order = sx * sz < 0 ? [0, 2, 1] : [0, 1, 2];
  const out = (i: number) =>
    planes.some(
      ([a, b, c, d]) =>
        a * places[3 * i]! + b * places[3 * i + 1]! + c * places[3 * i + 2]! >
        d + 1e-6,
    );
  const beyond = Array.from({ length: planes.length && count }, (_, i) =>
    out(i),
  );
  for (let t = 0; t < index.length; t += 3) {
    const corners = order.map((k) => index[t + k]!);
    if (!corners.some((i) => beyond[i])) {
      corners.forEach((i) => pile.corner(whole(i)));
      continue;
    }
    let shape: Corner[] = corners.map((i) => [
      ...places.subarray(3 * i, 3 * i + 3),
      ...uvs.subarray(2 * i, 2 * i + 2),
    ]);
    for (const plane of planes) {
      shape = cut(shape, plane);
    }
    if (shape.length < 3) {
      continue;
    }
    const [first] = corners;
    const fan = shape.map((p) =>
      emit(...(p as [number, number, number, number, number]))(first!),
    );
    for (let k = 1; k + 1 < fan.length; k++) {
      [fan[0]!, fan[k]!, fan[k + 1]!].forEach((i) => pile.corner(i));
    }
  }
}
