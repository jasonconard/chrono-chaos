import { ABOVE, STRIDE, SUN, direct } from "./bake";
import type { Blueprint } from "./blueprint";
import { shiftOf } from "./build-room";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { reliefOf } from "./relief";
import { Tracer } from "./tracer";
import { assemble } from "./workshop";

const kit = readKit(kitOnDisk());
const plan: Blueprint = {
  ...{ version: 1, name: "Mesa", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 24 },
  mounds: [
    { x: 6, z: 6, w: 8, d: 8, high: 3 },
    { x: 24, z: 6, w: 10, d: 10, high: -3 },
  ],
  ramps: [{ x: 14, z: 8, w: 6, d: 3, to: "w" }],
};

describe("une carte sculptée, prête à dessiner", () => {
  const { shade, zones, ground, rock, of } = assemble(plan, kit, () => 0);
  const relief = reliefOf(plan);
  const [dx, dz] = shiftOf(new Lattice(plan));

  it("éclaire tous ses maillages, la roche en dernier", () => {
    expect(of.map(({ length }) => length)).toEqual(
      [...zones, ground, rock!].map(({ count }) => count),
    );
  });

  it("porte l'ombre de ses falaises et de ses pentes, et rien de plus haut qu'elles", () => {
    const { places, index } = shade;
    let [cliffs, slopes] = [0, 0];
    for (let t = 0; t < index.length; t += 3) {
      const p = [0, 1, 2].map((k) => {
        const at = 3 * index[t + k]!;
        return [places[at]! - dx, places[at + 1]!, places[at + 2]! - dz];
      });
      const [x, y, z] = [0, 1, 2].map((k) =>
        p.reduce((sum, one) => sum + one[k]! / 3, 0),
      ) as [number, number, number];
      // (la clôture du bord n'en est pas)
      if (x < 1 || z < 1 || x > 39 || z > 23) {
        continue;
      }
      const near = [-0.1, 0.1].flatMap((a) =>
        [-0.1, 0.1].map((b) => relief.heightAt(x + a, z + b)),
      );
      expect(y).toBeLessThan(Math.max(...near) + 0.02);
      // L'aire vue de dessus (positive vers le haut), et les deux autres
      const [u, v] = [1, 2].map((k) =>
        p[k]!.map((n, axis) => n - p[0]![axis]!),
      );
      const area = (m: number, n: number) => u![m]! * v![n]! - u![n]! * v![m]!;
      const [wide, up, deep] = [area(1, 2), area(2, 0), area(0, 1)];
      const flank = Math.hypot(wide, deep) / 2;
      cliffs += flank > 3 * Math.abs(up) ? flank : 0;
      slopes += flank > 0.1 * up && flank < up ? up / 2 : 0;
    }
    // (4 côtés de 8 et de 10 m sur 3 de haut, moins ceux de la rampe)
    expect(cliffs).toBeGreaterThan((4 * 8 + 4 * 10) * 3 * 0.9);
    expect(slopes).toBeCloseTo(6 * 3, 0);
  });

  it("met le soleil sur les plateaux et l'ombre au pied des falaises", () => {
    const { samples, blocks } = assemble(plan, kit, () => 0);
    const { count } = samples;
    const tracer = new Tracer(blocks);
    // Un soleil à l'est, à mi-hauteur
    const sun = [Math.SQRT1_2, Math.SQRT1_2, 0] as const;
    const first = direct(samples, tracer, [], sun, 0, count);
    /** Le soleil et le ciel du sol, près de ce point de la grille */
    const at = (x: number, y: number, z: number, side = 1) => {
      const found: [number, number][] = [];
      for (let i = 0; i < count; i++) {
        const near =
          Math.abs(samples.places[3 * i]! - dx - x) < 0.3 &&
          Math.abs(samples.places[3 * i + 1]! - y) < 0.3 &&
          Math.abs(samples.places[3 * i + 2]! - dz - z) < 0.3;
        if (near && samples.normals[3 * i + side]! > 0.9) {
          found.push([first[STRIDE * i + SUN]!, first[STRIDE * i + ABOVE]!]);
        }
      }
      expect(found.length).toBeGreaterThan(0);
      return found[0]!;
    };
    expect(at(9, 3, 10)[0]).toBeGreaterThan(0.6);
    expect(at(28, -3, 10)[0]).toBeGreaterThan(0.6);
    // (la butte fait 3 m d'ombre à l'ouest, la fosse aussi au pied de son bord est)
    expect(at(4, 0, 12)[0]).toBe(0);
    expect(at(2, 0, 12)[0]).toBeGreaterThan(0.6);
    expect(at(32, -3, 10)[0]).toBe(0);
    // Un flanc au soleil n'est pas pris dans ses propres blocs
    const [lit, sky] = at(14, 2, 13, 0);
    expect(lit).toBeGreaterThan(0.5);
    expect(sky).toBe(1);
  });
});

describe("le haut d'un mur, dans l'épaisseur du plancher qui le couvre", () => {
  // Le saloon, sa rue au sud : son balcon fait 40 cm d'épaisseur, et le mur y monte
  const street: Blueprint = {
    ...{ version: 1, name: "Rue", halls: [], spawns: [], arms: [] },
    ground: { x: 0, z: 0, w: 24, d: 24 },
    houses: [{ id: "saloon", x: 6, z: 6 }],
  };
  const { places, index } = assemble(street, kit, () => 0).shade;
  type Point = readonly [number, number, number];
  const minus = (a: Point, b: Point): Point => [
    ...([a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const),
  ];
  const cross = (a: Point, b: Point): Point => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const at = (corner: number): Point => [
    ...(places.subarray(3 * corner, 3 * corner + 3) as unknown as Point),
  ];
  /** Comme la carte graphique : seules les faces qui tournent le dos au soleil comptent */
  const shaded = (from: Point, sun: Point): boolean => {
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at(index[t + k]!)) as [
        ...[Point, Point, Point],
      ];
      const n = cross(minus(b, a), minus(c, a));
      const facing = dot(n, sun);
      const far = dot(n, minus(a, from)) / facing;
      if (facing >= 0 || far < 1e-3) {
        continue;
      }
      const hit = sun.map((v, k) => from[k]! + far * v) as unknown as Point;
      const inside = [
        [a, b],
        [b, c],
        [c, a],
      ].every(([p, q]) => dot(cross(minus(q!, p!), minus(hit, p!)), n) >= 0);
      if (inside) {
        return true;
      }
    }
    return false;
  };

  it("reste à l'ombre, à toute heure", () => {
    // (le mur de la rue est à 10 m du haut du bâtiment ; la carte est centrée)
    const z = 6 + 10 - 12;
    for (const sun of [
      [-13, 10, 9],
      [-7, 15, 6],
      [9, 12, 10],
    ] as const) {
      for (const x of [-4, -1, 2, 4]) {
        for (const y of [3, 3.35, 3.45, 3.52]) {
          expect([sun, x, y, shaded([x, y, z + 0.03], sun)]).toEqual([
            ...[sun, x, y, true],
          ]);
        }
      }
    }
    // Le balcon garde son soleil, et le bas du toit de tôle, dessiné dans son bloc
    expect(shaded([0, 3.9, z + 1.2], [-7, 15, 6])).toBe(false);
    const roof = [1, 2, 3, 4, 5, 6, 7].map((back) =>
      shaded([0, 7.12, z - back], [-7, 15, 6]),
    );
    expect(roof).toContain(false);
  });
});

describe("l'angle de deux murs, côté ombre", () => {
  // Une salle fermée, sans toit ni fenêtre : ses murs y font de l'ombre, jusque dans l'angle
  const room: Blueprint = {
    ...{ version: 1, name: "Cour", spawns: [], arms: [] },
    halls: [{ x: 4, z: 4, w: 6, d: 6, dress: "saloon" }],
  };
  const { shade, blocks } = assemble(room, kit, () => 0);

  /** Les faces debout prises dans l'épaisseur des murs, et vers où elles regardent */
  const inner = (axis: 0 | 2): number[] => {
    const { places, index } = shade;
    const found: number[] = [];
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) =>
        Array.from(places.subarray(3 * index[t + k]!, 3 * index[t + k]! + 3)),
      ) as [number[], number[], number[]];
      const [u, v] = [b, c].map((p) => p.map((n, k) => n - a[k]!));
      const [m, n] = axis === 0 ? [1, 2] : [0, 1];
      const area = u![m]! * v![n]! - u![n]! * v![m]!;
      const flat = a[axis] === b[axis] && b[axis] === c[axis];
      const deep = blocks.some(
        ({ min, max }) =>
          max[1] - min[1] > 2 &&
          a[axis]! > min[axis] + 0.05 &&
          a[axis]! < max[axis] - 0.05 &&
          max[axis] - min[axis] < 0.5,
      );
      if (flat && deep && Math.abs(area) > 3) {
        found.push(Math.sign(area) * a[axis]!);
      }
    }
    return found;
  };

  it("a une face d'ombre dans l'épaisseur, tournée vers chaque côté", () => {
    for (const axis of [0, 2] as const) {
      const walls = blocks.filter(
        ({ min, max }) => max[1] - min[1] > 2 && max[axis] - min[axis] < 0.5,
      );
      expect(walls.length).toBeGreaterThan(0);
      const faces = inner(axis);
      for (const { min, max } of walls) {
        const [low, high] = [min[axis] + 0.1, max[axis] - 0.1];
        // (celle du côté bas regarde vers le bas, l'autre vers le haut)
        const seen = (at: number, way: number) =>
          faces.some(
            (one) =>
              Math.abs(Math.abs(one) - Math.abs(at)) < 1e-3 &&
              Math.sign(one) === Math.sign(at) * way,
          );
        expect([low, seen(low, -1)]).toEqual([low, true]);
        expect([high, seen(high, 1)]).toEqual([high, true]);
      }
    }
  });

  it("entre dans le mur voisin, sans dépasser dehors", () => {
    const { places } = shade;
    const west = Math.min(...blocks.map(({ min }) => min[0]));
    let least = Infinity;
    for (let c = 0; c < places.length; c += 3) {
      least = Math.min(least, places[c]!);
    }
    expect(least).toBeGreaterThanOrEqual(Math.fround(west) - 1e-4);
  });
});
