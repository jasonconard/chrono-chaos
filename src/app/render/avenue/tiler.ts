import type { Model } from "../horizon-file";

type Point = readonly [x: number, y: number, z: number];
/** Quatre coins, vus de face : en bas à gauche, en bas à droite, en haut à droite, en haut à gauche */
export type Quad = readonly [Point, Point, Point, Point];

const between = (a: Point, b: Point, k: number): Point => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** Couvre des surfaces de carreaux : ils se serrent ou s'écartent un peu, pour finir juste */
export class Tiler {
  private readonly places: number[] = [];
  private readonly uvs: number[] = [];
  private readonly tints: number[] = [];

  /** `models` : chaque carreau y est un rectangle de deux triangles */
  constructor(private readonly models: ReadonlyMap<string, Model>) {}

  /** `size` : la largeur et la hauteur d'un carreau (m) ; sans elle, un seul couvre tout */
  cover(
    pick: string | (() => string),
    [a, b, c, d]: Quad,
    size?: readonly [wide: number, high: number],
  ): void {
    const long = (p: Point, q: Point) =>
      Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const [wide, high] = [long(a, b), long(a, d)];
    if (wide < 1e-3 || high < 1e-3) {
      return;
    }
    const count = (whole: number, one = Infinity) =>
      Math.max(1, Math.round(whole / one));
    const [nu, nv] = [count(wide, size?.[0]), count(high, size?.[1])];
    const at = (i: number, j: number) =>
      between(between(a, b, i / nu), between(d, c, i / nu), j / nv);
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const [p, q] = [at(i, j), at(i + 1, j)];
        const [r, s] = [at(i + 1, j + 1), at(i, j + 1)];
        this.places.push(...p, ...q, ...r, ...p, ...r, ...s);
        const tile = this.models.get(typeof pick === "string" ? pick : pick())!;
        this.uvs.push(...tile.uvs);
        this.tints.push(...tile.tints);
      }
    }
  }

  done(): Model {
    return {
      places: new Float32Array(this.places),
      uvs: new Uint16Array(this.uvs),
      tints: new Uint8Array(this.tints),
    };
  }
}
