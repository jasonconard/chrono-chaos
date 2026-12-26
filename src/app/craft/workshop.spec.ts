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
