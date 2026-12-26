import { type KitPart, readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";

type Vec = readonly [number, number, number];
type Spot = readonly [number, number];
interface Facet {
  readonly corners: readonly Vec[];
  readonly normal: Vec;
  /** À quelle distance de l'origine est son plan */
  readonly far: number;
  /** Sa matière et sa teinte */
  readonly paint: string;
}

/** Dans le même plan, à cela près (m) ; et le recouvrement qui se voit (m²) */
const [NEAR, SEEN] = [0.0008, 0.001];
const CELLS = 16;

function facetsOf({ slot, index, places, uvs, tints }: KitPart): Facet[] {
  const facets: Facet[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const three = [index[t]!, index[t + 1]!, index[t + 2]!];
    const corners = three.map(
      (i) => [...places.subarray(3 * i, 3 * i + 3)] as unknown as Vec,
    );
    const [a, b, c] = corners as [Vec, Vec, Vec];
    const from = ([x, y, z]: Vec): Vec => [x - a[0], y - a[1], z - a[2]];
    const [u, v] = [from(b), from(c)];
    const cross = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const long = Math.hypot(...cross);
    if (long < 1e-6) {
      continue;
    }
    const normal = cross.map((x) => x / long) as unknown as Vec;
    const cell = [0, 1].map((k) =>
      Math.floor(
        (CELLS * three.reduce((sum, i) => sum + uvs[2 * i + k]!, 0)) / 3,
      ),
    );
    const tint = tints
      ? [...tints.subarray(3 * three[0]!, 3 * three[0]! + 3)].map((x) => x >> 3)
      : [];
    // (un mur n'a pas de case : son habillage remplit l'emplacement)
    const spot = slot === "planche" ? [...cell, ...tint] : [];
    facets.push({
      ...{ corners, normal, paint: [slot, ...spot].join() },
      far: normal.reduce((sum, x, k) => sum + x * a[k]!, 0),
    });
  }
  return facets;
}

/** Ce que deux triangles du même plan ont en commun (m²) */
function shared(one: Facet, two: Facet): number {
  const { normal } = one;
  const sizes = normal.map(Math.abs);
  const most = sizes.indexOf(Math.max(...sizes));
  const [u, v] = (
    [
      [1, 2],
      [2, 0],
      [0, 1],
    ] as const
  )[most]!;
  const flat = ({ corners }: Facet): Spot[] =>
    corners.map((p) => (normal[most]! < 0 ? [p[v], p[u]] : [p[u], p[v]]));
  const cut = flat(two);
  let shape = flat(one);
  cut.forEach(([ax, ay], k) => {
    const [bx, by] = cut[(k + 1) % 3]!;
    const side = ([x, y]: Spot) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    shape = shape.flatMap((p, i) => {
      const q = shape[(i + 1) % shape.length]!;
      const [from, to] = [side(p), side(q)];
      const t = from / (from - to);
      const edge: Spot = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
      return [...(from >= 0 ? [p] : []), ...(from * to < 0 ? [edge] : [])];
    });
  });
  const twice = shape.reduce((sum, [x, y], i) => {
    const [nx, ny] = shape[(i + 1) % shape.length]!;
    return sum + x * ny - nx * y;
  }, 0);
  return Math.abs(twice / 2 / sizes[most]!);
}

describe("les modèles des kits", () => {
  it("n'ont jamais deux matières dans le même plan : elles scintilleraient", () => {
    const bad: string[] = [];
    for (const [name, parts] of readKit(kitOnDisk())) {
      const planes = new Map<string, Facet[]>();
      let area = 0;
      for (const facet of parts.flatMap(facetsOf)) {
        // (ce qui regarde le sol ne se voit pas)
        if (facet.normal[1] < -0.9) {
          continue;
        }
        const key = facet.normal.map((x) => Math.round(50 * x)).join();
        const mates = planes.get(key) ?? [];
        for (const mate of mates) {
          if (
            mate.paint !== facet.paint &&
            Math.abs(mate.far - facet.far) < NEAR
          ) {
            area += shared(mate, facet);
          }
        }
        planes.set(key, [...mates, facet]);
      }
      if (area > SEEN) {
        bad.push(`${name} : ${Math.round(area * 1e4)} cm²`);
      }
    }
    expect(bad).toEqual([]);
  });
});
