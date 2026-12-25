import { type Blueprint, HALF, type Mound, STOREY } from "./blueprint";
import { shiftOf } from "./build-room";
import { landOf } from "./cliffs";
import { Lattice } from "./lattice";
import { packed } from "./mask";
import { reliefOf } from "./relief";
import { SAMPLES } from "./samples";
import { type Zone, terrain } from "./weld";

const bare: Blueprint = {
  ...{ version: 1, name: "Vallon", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 30, d: 24 },
};
const map = (more: Partial<Blueprint>): Blueprint => ({ ...bare, ...more });
/** Les cases à moins de `reach` du tour de ces plateaux, comme au pinceau */
const around = (mounds: readonly Mound[], reach: number, w = 30, d = 24) =>
  packed(
    Uint8Array.from({ length: w * d }, (_, k) => {
      const [x, z] = [(k % w) + 0.5, Math.floor(k / w) + 0.5];
      return mounds.some((one) => {
        const a = Math.max(one.x - x, x - one.x - one.w);
        const b = Math.max(one.z - z, z - one.z - one.d);
        const out = Math.hypot(Math.max(a, 0), Math.max(b, 0));
        return Math.abs(out || Math.max(a, b)) < reach;
      })
        ? 1
        : 0;
    }),
  );
const mounds: readonly Mound[] = [
  { x: 4, z: 4, w: 8, d: 6, high: 3.8 },
  { x: 9, z: 8, w: 8, d: 6, high: 2 },
  { x: 20, z: 4, w: 6, d: 7, high: -3 },
  { x: 18, z: 14, w: 7, d: 6, high: 1 },
];
const steps = map({ mounds });
const slopes = map({
  mounds,
  ramps: [{ x: 17, z: 10, w: 4, d: 2, to: "e" }],
  soft: around(mounds.slice(0, 2), 2),
});

/** Les triangles d'un maillage : leurs trois points, dans le monde */
const facets = ({ places, index }: Zone) =>
  Array.from({ length: index.length / 3 }, (_, t) =>
    [0, 1, 2].map((k) => {
      const at = 3 * index[3 * t + k]!;
      return [places[at]!, places[at + 1]!, places[at + 2]!] as const;
    }),
  );
const both = (plan: Blueprint, level?: number) => {
  const { ground, rock } = landOf(new Lattice(plan), level);
  return { ground, rock: rock!, all: [ground, ...(rock ? [rock] : [])] };
};
const normalOf = ([a, b, c]: readonly (readonly number[])[]) => {
  const [u, v] = [b!, c!].map((p) => p.map((n, k) => n - a![k]!));
  const n = [
    u![1]! * v![2]! - u![2]! * v![1]!,
    u![2]! * v![0]! - u![0]! * v![2]!,
    u![0]! * v![1]! - u![1]! * v![0]!,
  ];
  const long = Math.hypot(...n);
  return n.map((one) => one / long);
};

describe("le sol sculpté", () => {
  it("ne change rien à une carte plate, au même octet", () => {
    for (const plan of [bare, ...Object.values(SAMPLES)]) {
      const lattice = new Lattice(plan);
      if (lattice.relief.flat) {
        const { ground, rock } = landOf(lattice);
        expect(rock).toBeNull();
        expect(ground).toEqual(terrain(lattice));
      }
    }
    // (un carreau par case, ses points partagés, tout à zéro)
    const { count, places, normals, index } = landOf(new Lattice(bare)).ground;
    expect([count, index.length]).toEqual([31 * 25, 6 * 30 * 24]);
    expect([...index.subarray(0, 6)]).toEqual([0, 2, 1, 1, 2, 3]);
    expect(places.every((v, k) => k % 3 !== 1 || v === 0)).toBe(true);
    expect(normals.every((v, k) => v === (k % 4 === 1 ? 127 : 0))).toBe(true);
  });

  it("n'a de trou nulle part : chaque arête a sa jumelle", () => {
    for (const plan of [steps, slopes]) {
      const edges = new Map<string, number>();
      const key = (p: readonly number[]) =>
        p.map((v) => Math.round(v * 500)).join();
      for (const facet of both(plan).all.flatMap(facets)) {
        facet.forEach((p, k) => {
          const q = facet[(k + 1) % 3]!;
          const [one, two] = [key(p), key(q)];
          const [name, way] =
            one < two ? [`${one}/${two}`, 1] : [`${two}/${one}`, -1];
          edges.set(name, (edges.get(name) ?? 0) + way);
        });
      }
      const [dx, dz] = shiftOf(new Lattice(plan));
      const rim = (name: string) =>
        name.split("/").every((p) => {
          const [x, , z] = p.split(",").map((v) => Number(v) / 500);
          const [i, j] = [x! - dx, z! - dz];
          return [i, i - 30].some((v) => Math.abs(v) < 0.01) ||
            [j, j - 24].some((v) => Math.abs(v) < 0.01)
            ? true
            : false;
        });
      const open = [...edges].filter(([name, sum]) => sum !== 0 && !rim(name));
      expect(open).toEqual([]);
    }
  });

  it("tourne chaque flanc vers le côté bas, sans quitter les blocs", () => {
    for (const plan of [steps, slopes]) {
      const [dx, dz] = shiftOf(new Lattice(plan));
      const relief = reliefOf(plan);
      const high = (x: number, z: number) => relief.heightAt(x - dx, z - dz);
      const { rock } = both(plan);
      let flanks = 0;
      facets(rock).forEach((facet) => {
        const n = normalOf(facet);
        for (const [x, y, z] of facet) {
          const near = [-0.081, 0.081].flatMap((a) =>
            [-0.081, 0.081].map((b) => high(x + a, z + b)),
          );
          // (au bout d'une rampe raide, 8 cm de côté en font 10 de haut)
          expect(y).toBeGreaterThan(Math.min(...near) - 0.1);
          expect(y).toBeLessThan(Math.max(...near) + 0.1);
        }
        if (Math.abs(n[1]!) > 0.3) {
          return;
        }
        flanks++;
        const [x, z] = [0, 2].map((k) =>
          facet.reduce((sum, p) => sum + p[k]! / 3, 0),
        ) as [number, number];
        const front = high(x + n[0]! * 0.2, z + n[2]! * 0.2);
        expect(front).toBeLessThan(high(x - n[0]! * 0.2, z - n[2]! * 0.2));
      });
      expect(flanks).toBeGreaterThan(100);
    }
  });

  it("suit le sol des collisions, coupé du nord-est au sud-ouest", () => {
    const [dx, dz] = shiftOf(new Lattice(slopes));
    const relief = reliefOf(slopes);
    for (const facet of facets(both(slopes).ground)) {
      const [x, y, z] = [0, 1, 2].map((k) =>
        facet.reduce((sum, p) => sum + p[k]! / 3, 0),
      ) as [number, number, number];
      // (l'arête d'une falaise ondule un peu)
      expect(Math.abs(y - relief.heightAt(x - dx, z - dz))).toBeLessThan(0.09);
    }
  });

  it("met de la roche où l'on ne tient pas debout", () => {
    const [one] = mounds;
    const tall = map({ mounds: [one!], soft: around([one!], 1) });
    const { ground, rock } = both(tall);
    const relief = reliefOf(tall);
    const [dx, dz] = shiftOf(new Lattice(tall));
    let steep = 0;
    facets(rock).forEach((facet) => {
      steep += normalOf(facet)[1]! > 0.2 ? 1 : 0;
    });
    expect(steep).toBeGreaterThan(40);
    for (const facet of facets(ground)) {
      const [x, z] = [0, 2].map((k) =>
        facet.reduce((sum, p) => sum + p[k]! / 3, 0),
      ) as [number, number];
      expect(relief.steep(Math.floor(x - dx), Math.floor(z - dz))).toBe(false);
    }
  });

  it("continue sous une salle, et reprend son sol vue d'en dessous", () => {
    const hall = { x: 4, z: 4, w: 5, d: 6, level: 1, dress: "saloon" };
    const plan = map({ mounds: [mounds[0]!], halls: [hall] });
    const cells = (level?: number) => both(plan, level).ground.index.length / 6;
    expect(cells()).toBe(30 * 24 - 30);
    expect(cells(0)).toBe(30 * 24);
    // Le flanc descend du plancher de la salle jusqu'en bas
    const { rock } = both(plan);
    const [dx] = shiftOf(new Lattice(plan));
    const west = facets(rock).filter((facet) =>
      facet.every(([x]) => Math.abs(x - dx - 4) < 0.25),
    );
    const ys = west.flat().map(([, y]) => y);
    expect(Math.min(...ys)).toBeCloseTo(0);
    expect(Math.max(...ys)).toBeCloseTo(STOREY);
  });

  it("ne perce pas le mur d'une salle adossée au pied d'une falaise", () => {
    const hall = { x: 4, z: 10, w: 6, d: 5, dress: "saloon" };
    const { rock } = both(map({ mounds: [mounds[0]!], halls: [hall] }));
    const [dx, dz] = shiftOf(new Lattice(map({ mounds, halls: [hall] })));
    const south = facets(rock)
      .flat()
      .filter(([x, , z]) => x - dx > 4.5 && x - dx < 9.5 && z - dz > 9);
    expect(south.length).toBeGreaterThan(20);
    south.forEach(([, , z]) => expect(z - dz).toBeLessThan(10 + HALF));
  });

  it("tient dans le budget sur une grande carte de collines", () => {
    const hills = (
      [
        ...[[16, 16, 9, 7, 3.8] as const, [60, 14, 8, 8, 3] as const],
        ...[[40, 40, 10, 7, 2] as const, [14, 58, 7, 11, 1] as const],
        ...[[64, 60, 9, 9, -2] as const, [38, 68, 7, 5, 3] as const],
      ] as const
    ).map(([x, z, w, d, high]): Mound => ({ x, z, w, d, high }));
    for (const reach of [1, 3]) {
      const { all } = both({
        ...{ ...bare, ground: { x: 0, z: 0, w: 80, d: 80 }, mounds: hills },
        soft: around(hills, reach, 80, 80),
      });
      const triangles = all.reduce((sum, one) => sum + one.index.length / 3, 0);
      expect(triangles).toBeGreaterThan(12_799);
      expect(triangles).toBeLessThan(16_000);
    }
  });
});
