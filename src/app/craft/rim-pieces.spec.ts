import { type Blueprint, SIDES } from "./blueprint";
import type { KitPart } from "./kit";
import { Lattice } from "./lattice";
import { type Placed, placePieces } from "./place-pieces";
import { rimParts } from "./rim-pieces";
import { CLIFF, WALL, cornerRock, flanksOf, rocksOf, scarpAt } from "./rims";
import { weld } from "./weld";

type Edges = NonNullable<Blueprint["edges"]>;
const plan = (
  edges: Edges,
  { w = 20, d = 16, ...more }: Partial<Blueprint> & { w?: number; d?: number },
): Blueprint => ({
  ...{ version: 1, name: "Bords", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w, d },
  edges,
  ...more,
});
const placed = (from: Blueprint): Placed[] => placePieces(new Lattice(from));
const count = (all: readonly Placed[], name: RegExp) =>
  all.filter(({ piece }) => name.test(piece)).length;
const weight = (all: readonly Placed[]) =>
  all.reduce(
    (sum, { piece }) =>
      sum +
      (rimParts(piece) ?? []).reduce((n, { index }) => n + index.length / 3, 0),
    0,
  );
type Triangle = readonly (readonly [number, number, number])[];
const triangles = (parts: readonly KitPart[]): Triangle[] =>
  parts.flatMap(({ places, index }) =>
    Array.from({ length: index.length / 3 }, (_, t) =>
      [0, 1, 2].map((k) => {
        const p = 3 * index[3 * t + k]!;
        return [places[p]!, places[p + 1]!, places[p + 2]!] as const;
      }),
    ),
  );

describe("les pièces d'un bord", () => {
  it("remplacent la clôture, côté par côté", () => {
    const some = placed(plan({ n: "wall", e: "rocks", s: "void" }, {}));
    // (il ne reste que la clôture de l'ouest)
    expect(count(some, /^cloture$/)).toBe(16);
    // (un mètre de mur chacune, à un cheveu près)
    expect(count(some, /^mur-rive(-nu)?$/)).toBe(20);
    expect(count(some, /^rive-rocher/)).toBeGreaterThan(5);
    expect(count(some, /^rive-falaise/)).toBe(10);
    expect(
      some.every(({ piece }) => piece === "cloture" || !!rimParts(piece)),
    ).toBe(true);
  });

  it("n'ont ni trou ni face à l'envers, et leur matière tient sur la planche", () => {
    const every = placed(
      plan({ n: "wall", e: "rocks", s: "void", w: "void" }, {}),
    );
    const roof = placed(
      plan({ s: "void", w: "void" }, { mood: { horizon: "tower" } }),
    );
    for (const { piece } of [...every, ...roof]) {
      for (const part of rimParts(piece) ?? []) {
        const { places, normals, uvs, index, count } = part;
        expect(places).toHaveLength(3 * count);
        expect([...places, ...normals, ...uvs].every(Number.isFinite)).toBe(
          true,
        );
        // (une matière fait deux mètres de côté)
        expect(Math.min(...uvs)).toBeGreaterThanOrEqual(-1e-6);
        expect(Math.max(...uvs)).toBeLessThanOrEqual(2 + 1e-6);
        for (let t = 0; t < index.length; t += 3) {
          const [a, b, c] = [0, 1, 2].map((k) => {
            const p = 3 * index[t + k]!;
            return [places[p]!, places[p + 1]!, places[p + 2]!];
          }) as [number[], number[], number[]];
          const [u, v] = [b, c].map((p) => p.map((x, k) => x - a[k]!));
          const n = [
            u![1]! * v![2]! - u![2]! * v![1]!,
            u![2]! * v![0]! - u![0]! * v![2]!,
            u![0]! * v![1]! - u![1]! * v![0]!,
          ];
          const long = Math.hypot(...n);
          expect(long, piece).toBeGreaterThan(1e-6);
          const kept = 3 * index[t]!;
          const same = n.reduce((sum, x, k) => sum + x * normals[kept + k]!, 0);
          expect(same / long).toBeGreaterThan(0.99);
        }
      }
    }
  });

  it("montrent les rochers là où ils arrêtent les balles", () => {
    for (const flank of flanksOf(plan({ n: "rocks", e: "rocks" }, {}), {
      ...{ x: 0, z: 0, w: 20, d: 16 },
    })) {
      if (flank.rim !== "rocks") {
        continue;
      }
      const rocks = rocksOf(flank);
      // (la crête de tout le bord, tous les 20 cm)
      const all = rocks.flatMap(({ at, wide, high, seed }) =>
        triangles(
          rimParts(`rive-rocher:${seed}:${wide * 100}:${high * 100}`)!,
        ).map((face) => face.map(([x, y]) => [x + at, y] as const)),
      );
      for (let x = flank.from + 0.3; x < flank.to - 0.3; x += 0.2) {
        let seen = 0;
        for (const face of all) {
          face.forEach(([ax, ay], k) => {
            const [bx, by] = face[(k + 1) % 3]!;
            if (Math.min(ax, bx) <= x && Math.max(ax, bx) >= x && ax !== bx) {
              seen = Math.max(seen, ay + ((by - ay) * (x - ax)) / (bx - ax));
            }
          });
        }
        // (un rocher déborde d'un doigt sur son voisin)
        const near = rocks.filter(
          ({ at, wide }) => x > at - 0.25 && x < at + wide + 0.25,
        );
        const own = near.find(({ at, wide }) => x >= at && x < at + wide)!;
        const top = Math.max(...near.map(({ high }) => high));
        expect(seen, `${flank.side} ${x}`).toBeGreaterThan(own.high - 0.45);
        expect(seen, `${flank.side} ${x}`).toBeLessThan(top + 0.15);
      }
    }
  });

  it("ne se répètent pas, et restent en place quand le terrain grandit", () => {
    const of = (w: number) =>
      flanksOf(plan({ n: "rocks" }, { w }), {
        ...{ x: 0, z: 0, w, d: 16 },
      })[0]!;
    const [small, large] = [rocksOf(of(20)), rocksOf(of(40))];
    expect(large.slice(0, small.length - 2)).toEqual(small.slice(0, -2));
    const shapes = new Set(large.map(({ wide, high }) => `${wide}, ${high}`));
    expect(shapes.size).toBeGreaterThan(large.length * 0.9);
    const last = large.at(-1)!;
    expect(last.at + last.wide).toBeCloseTo(of(40).to);
    large.forEach(({ wide, high }) => {
      expect(wide).toBeGreaterThan(0.8);
      expect(high).toBeGreaterThanOrEqual(2.5);
      expect(high).toBeLessThanOrEqual(4);
    });
    expect(cornerRock("n").high).toBeLessThanOrEqual(4);
  });

  it("descendent la falaise d'un trait, d'un côté à l'autre", () => {
    const from = plan({ n: "void", e: "void", s: "void", w: "void" }, {});
    const lattice = new Lattice(from);
    const zones = weld(placePieces(lattice), new Map());
    // Chaque arête du haut en bas sert à deux faces : aucune fente
    const edges = new Map<string, number>();
    let deepest = 0;
    for (const { places, index } of zones) {
      const at = (i: number) =>
        [0, 1, 2].map((k) => places[3 * i + k]!.toFixed(3)).join();
      for (let t = 0; t < index.length; t += 3) {
        const face = [0, 1, 2].map((k) => index[t + k]!);
        face.forEach((i, k) => {
          const j = face[(k + 1) % 3]!;
          deepest = Math.min(deepest, places[3 * i + 1]!);
          const key = [at(i), at(j)].sort().join(" / ");
          edges.set(key, (edges.get(key) ?? 0) + 1);
        });
      }
    }
    expect(deepest).toBeCloseTo(-CLIFF);
    const open = [...edges].filter(([key, n]) => {
      const ys = key.split(" / ").map((p) => Number(p.split(",")[1]));
      return n === 1 && Math.min(...ys) > -CLIFF + 0.01 && Math.max(...ys) > 0;
    });
    expect(open).toEqual([]);
  });

  it("une falaise finit sur l'escarpement du lointain, contre un côté fermé", () => {
    for (const other of ["fence", "wall", "rocks"] as const) {
      for (const flip of [false, true]) {
        const edges = { s: "void", w: other, e: other } as const;
        const all = placed(plan(edges, { w: flip ? 21 : 20 }))
          .filter(({ piece }) => /^rive-falaise.*:(so|os):/.test(piece))
          .map(({ piece }) => piece);
        expect(all).toHaveLength(2);
        for (const piece of all) {
          const first = /:so:/.test(piece);
          const points = rimParts(piece)!.flatMap(({ places }) =>
            Array.from({ length: places.length / 3 }, (_, i) => [
              ...places.slice(3 * i, 3 * i + 3),
            ]),
          ) as [number, number, number][];
          const xs = points.map(([x]) => x);
          const end = first ? Math.min(...xs) : Math.max(...xs);
          const edge = points.filter(
            ([x, y]) => Math.abs(x - end) < 1e-6 && y < -0.1,
          );
          expect(new Set(edge.map(([, y]) => y)).size).toBe(6);
          for (const [, y, z] of edge) {
            // (une pièce est posée un centimètre en deçà de la ligne)
            expect(-z - 0.01, `${piece} ${y}`).toBeCloseTo(scarpAt(y), 3);
          }
        }
      }
    }
  });

  it("se voient d'en bas, et du dehors : la falaise tourne le dos à la carte", () => {
    for (const horizon of ["town", "tower"] as const) {
      const some = placed(plan({ n: "void" }, { mood: { horizon } }));
      const steep = some
        .filter(({ piece }) => /^rive-(falaise|corniche)/.test(piece))
        .flatMap(({ piece }) => rimParts(piece)!)
        .flatMap(({ normals }) =>
          Array.from({ length: normals.length / 3 }, (_, i) => i)
            .filter((i) => Math.abs(normals[3 * i + 1]!) < 0.7)
            .map((i) => normals[3 * i + 2]!),
        );
      expect(steep.length).toBeGreaterThan(20);
      expect(Math.max(...steep)).toBeLessThan(0);
    }
  });

  it("ne débordent pas dans une salle posée tout au bord", () => {
    const hall = { x: 4, z: 0, w: 6, d: 5, dress: "saloon" };
    const some = placed(plan({ n: "void" }, { halls: [hall] }));
    const inner = some
      .filter(({ piece }) => piece.startsWith("rive-falaise"))
      .flatMap(({ piece, x, z }) =>
        triangles(rimParts(piece)!).flatMap((face) =>
          face.map(([lx, , lz]) => [x + lx + 10, z + lz + 8] as const),
        ),
      )
      .filter(([x, z]) => x > 4 && x < 10 && z > -0.17);
    expect(inner).toEqual([]);
  });

  it("pèsent au plus ce que pesait la clôture", () => {
    for (const rim of ["wall", "rocks", "void"] as const) {
      const edges = Object.fromEntries(SIDES.map((side) => [side, rim]));
      const all = placed(plan(edges, { w: 80, d: 80 }));
      const heavy = weight(all);
      expect(heavy, `${rim} : ${heavy}`).toBeGreaterThan(1000);
      expect(heavy, `${rim} : ${heavy}`).toBeLessThan(11_000);
    }
    expect(WALL.high).toBe(3);
  });
});
