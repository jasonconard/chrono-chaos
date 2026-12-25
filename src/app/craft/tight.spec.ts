// @ts-expect-error — les types de Node ne servent qu'aux outils
import { readFileSync } from "node:fs";
import type { Blueprint } from "./blueprint";
import { readKit } from "./kit";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { weld } from "./weld";

const file = readFileSync("src/assets/kit/western.glb") as Uint8Array;
const kit = readKit(new Uint8Array(file).buffer);

type Point = readonly [number, number, number];

/** À quelle distance l'œil voit une face, celles vues de dos ne comptant pas */
function seen(
  { places, index }: { places: Float32Array; index: Uint32Array },
  eye: Point,
  way: Point,
): number {
  let near = Infinity;
  const at = (k: number): Point => {
    const v = 3 * index[k]!;
    return [places[v]!, places[v + 1]!, places[v + 2]!];
  };
  const minus = (p: Point, q: Point): Point => [
    p[0] - q[0],
    p[1] - q[1],
    p[2] - q[2],
  ];
  const cross = (p: Point, q: Point): Point => [
    p[1] * q[2] - p[2] * q[1],
    p[2] * q[0] - p[0] * q[2],
    p[0] * q[1] - p[1] * q[0],
  ];
  const dot = (p: Point, q: Point) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [at(k), at(k + 1), at(k + 2)];
    const [e, f] = [minus(b, a), minus(c, a)];
    const h = cross(way, f);
    const det = dot(e, h);
    if (det < 1e-9) {
      continue;
    }
    const s = minus(eye, a);
    const u = dot(s, h) / det;
    const q = cross(s, e);
    const v = dot(way, q) / det;
    const t = dot(f, q) / det;
    if (u > -1e-5 && v > -1e-5 && u + v < 1 + 1e-5 && t > 0) {
      near = Math.min(near, t);
    }
  }
  return near;
}

describe("les murs du kit", () => {
  it("ne laissent rien voir entre deux étages d'un grand hall", () => {
    const plan: Blueprint = {
      ...{ version: 1, name: "Essai", spawns: [], arms: [] },
      ground: { x: 0, z: 0, w: 16, d: 14 },
      halls: [{ x: 4, z: 4, w: 8, d: 6, tall: 2, dress: "saloon" }],
    };
    const lattice = new Lattice(plan);
    // (le maillage est centré sur la carte)
    const eye: Point = [0.1, 1.6, -0.7];
    const holes: number[] = [];
    const zones = weld(placePieces(lattice), kit);
    // (le milieu du mur du sud, tous les deux millimètres autour du plancher)
    for (let y = 3.3; y < 4.2; y += 0.002) {
      const way: Point = [0.33, y - eye[1], 3 - eye[2]];
      if (Math.min(...zones.map((zone) => seen(zone, eye, way))) > 1) {
        holes.push(+y.toFixed(3));
      }
    }
    expect(holes).toEqual([]);
  });
});
