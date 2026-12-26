import type { Slot } from "./dresses";
import type { KitPart } from "./kit";

export type Point = readonly [x: number, y: number, z: number];

/** Une matière fait deux mètres de côté */
const TILE = 2;
export const minus = (a: Point, b: Point): Point => [
  ...([a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const),
];
export const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const dot = (a: Point, b: Point) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: Point): Point => {
  const long = Math.hypot(...a);
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Des faces à plat, rangées par matière */
export class Mold {
  private readonly parts = new Map<
    Slot,
    { places: number[]; normals: number[]; uvs: number[]; index: number[] }
  >();

  /**
   * Un polygone plat, dans le sens direct vu de dehors. La matière reste d'aplomb ; `slip`
   * (0 à 1) la décale, pour que deux faces voisines ne montrent pas le même dessin.
   */
  face(slot: Slot, corners: readonly Point[], slip = 0): void {
    const [a, b, c] = corners as [Point, Point, Point];
    const raw = cross(minus(b, a), minus(c, a));
    if (Math.hypot(...raw) < 1e-6) {
      return;
    }
    const n = unit(raw);
    const flat = Math.abs(n[1]) > 0.98;
    const along: Point = flat ? [1, 0, 0] : unit([n[2], 0, -n[0]]);
    const up = cross(n, along);
    const us = corners.map((p) => dot(p, along));
    const vs = corners.map((p) => -dot(p, up));
    const fit = (list: readonly number[]) => {
      const [low, high] = [Math.min(...list), Math.max(...list)];
      const k = Math.min(1, TILE / (high - low || 1));
      const spare = (TILE - (high - low) * k) * slip;
      return list.map((v) => (v - low) * k + spare);
    };
    const [u, v] = [fit(us), fit(vs)];
    this.push(
      slot,
      corners,
      n,
      corners.flatMap((_, k) => [u[k]!, v[k]!]),
    );
  }

  /** Quatre coins, pas forcément à plat : deux facettes s'il le faut */
  quad(
    ...[slot, a, b, c, d, slip = 0]: [
      ...[slot: Slot, a: Point, b: Point, c: Point, d: Point, slip?: number],
    ]
  ): void {
    const n = cross(minus(b, a), minus(c, a));
    if (Math.abs(dot(n, minus(d, a))) < 1e-9) {
      this.face(slot, [a, b, c, d], slip);
    } else {
      this.face(slot, [a, b, c], slip);
      this.face(slot, [a, c, d], slip);
    }
  }

  /** Une boîte, sans les faces nommées (n, s, w, e, t, b) */
  box(slot: Slot, [x0, y0, z0]: Point, [x1, y1, z1]: Point, no = ""): void {
    const faces: Readonly<Record<string, readonly Point[]>> = {
      s: [
        ...([
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ] as const),
      ],
      n: [
        ...([
          [x1, y0, z0],
          [x0, y0, z0],
          [x0, y1, z0],
          [x1, y1, z0],
        ] as const),
      ],
      e: [
        ...([
          [x1, y0, z1],
          [x1, y0, z0],
          [x1, y1, z0],
          [x1, y1, z1],
        ] as const),
      ],
      w: [
        ...([
          [x0, y0, z0],
          [x0, y0, z1],
          [x0, y1, z1],
          [x0, y1, z0],
        ] as const),
      ],
      t: [
        ...([
          [x0, y1, z1],
          [x1, y1, z1],
          [x1, y1, z0],
          [x0, y1, z0],
        ] as const),
      ],
      b: [
        ...([
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y0, z1],
          [x0, y0, z1],
        ] as const),
      ],
    };
    for (const [name, corners] of Object.entries(faces)) {
      if (!no.includes(name)) {
        this.face(slot, corners);
      }
    }
  }

  private push(
    slot: Slot,
    corners: readonly Point[],
    n: Point,
    uv: readonly number[],
  ): void {
    let part = this.parts.get(slot);
    if (!part) {
      part = { places: [], normals: [], uvs: [], index: [] };
      this.parts.set(slot, part);
    }
    const first = part.places.length / 3;
    corners.forEach((p) => {
      part.places.push(...p);
      part.normals.push(...n);
    });
    part.uvs.push(...uv);
    for (let k = 1; k + 1 < corners.length; k++) {
      part.index.push(first, first + k, first + k + 1);
    }
  }

  done(): readonly KitPart[] {
    return [...this.parts].map(([slot, { places, normals, uvs, index }]) => ({
      ...{ slot, tints: null, count: places.length / 3 },
      narrow: uvs.every((u, i) => i % 2 === 1 || u < 1.001),
      places: new Float32Array(places),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      index: new Uint32Array(index),
    }));
  }
}
