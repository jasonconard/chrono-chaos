import type { Hall } from "../craft/blueprint";
import { buildRoom, shiftOf } from "../craft/build-room";
import { houseRect } from "../craft/house-list";
import { GROUND, Lattice } from "../craft/lattice";
import { SAMPLES } from "../craft/samples";
import type { Block } from "../sim/room";
import { coverOf, topAt } from "./rain-cover";

const box = (
  min: Block["min"],
  max: Block["max"],
  more: Partial<Block> = {},
): Block => ({ ...{ look: "wall", min, max }, ...more });

describe("ce qui abrite de la pluie", () => {
  it("retient le plus haut de chaque endroit, et le sol ailleurs", () => {
    const cover = coverOf([
      box([-10, -0.4, -10], [10, 0, 10]),
      box([0, 0, 0], [2, 1, 2]),
      box([1, 3, 0], [2, 3.4, 2]),
    ]);
    expect(topAt(cover, 0.5, 1)).toBeCloseTo(1);
    expect(topAt(cover, 1.5, 1)).toBeCloseTo(3.4);
    expect(topAt(cover, -4, 1)).toBeCloseTo(0);
    // (loin de la carte : le désert)
    expect(topAt(cover, 60, -45)).toBe(0);
  });

  it("descend au fond d'une fosse, mais pas dans une cave", () => {
    const ground = box([-10, -4, -10], [0, 0, 10], { soil: true });
    const cover = coverOf([
      ground,
      box([0, -4, -10], [4, -3, 10], { soil: true }),
      box([-8, -3.4, -8], [-4, -3, -4]),
    ]);
    expect(topAt(cover, 2, 1)).toBeCloseTo(-3);
    expect(topAt(cover, -6, -6)).toBe(0);
    expect(topAt(cover, 40, 0)).toBe(0);
  });

  it("suit la pente d'un toit", () => {
    const cover = coverOf([box([0, 3, 0], [4, 5, 4], { rise: "x+" })]);
    expect(topAt(cover, 1, 2)).toBeCloseTo(3.5);
    expect(topAt(cover, 3, 2)).toBeCloseTo(4.5);
  });

  it("laisse passer entre les barreaux, et ignore les bords de la carte", () => {
    const cover = coverOf([
      box([0, 0, 0], [1, 0.95, 1], { open: true }),
      box([2, 0, 0], [3, 1.25, 1], { edge: "fence" }),
      box([-1, -0.4, -1], [4, 0, 2]),
    ]);
    expect(topAt(cover, 0.5, 0.5)).toBe(0);
    expect(topAt(cover, 2.5, 0.5)).toBe(0);
  });

  for (const [id, plan] of Object.entries(SAMPLES)) {
    it(`${id} : jamais d'eau sous un toit, toujours sous le ciel`, () => {
      const lattice = new Lattice(plan);
      const cover = coverOf(buildRoom(plan, lattice).blocks);
      const [dx, dz] = shiftOf(lattice);
      const { x, z, w, d } = lattice.bounds;
      const wrong: number[][] = [];
      const street: number[] = [];
      for (let j = z; j < z + d; j++) {
        for (let i = x; i < x + w; i++) {
          const cell = lattice.cell(0, i, j);
          const hall: Hall | undefined = cell
            ? lattice.halls[cell.hall]
            : undefined;
          const high = hall?.tall === 2 && hall.top !== "open";
          const roofed = lattice.roofed(0, i, j) || high;
          const home = lattice.houseAt(0, i, j) !== null;
          for (const [a, b] of [
            ...([
              [0.3, 0.3],
              [0.5, 0.5],
              [0.7, 0.7],
            ] as const),
          ]) {
            const top = topAt(cover, i + a + dx, j + b + dz);
            if (roofed && top < 3) {
              wrong.push([i, j, top]);
            }
            if (cell?.hall === GROUND && !roofed && !home) {
              // (sur un terrain sculpté, le sol monte et descend)
              street.push(top - lattice.relief.heightAt(i + 0.5, j + 0.5));
            }
          }
        }
      }
      expect(wrong).toEqual([]);
      // (dans la rue, seuls les objets arrêtent l'eau : le plus haut est un bec de gaz)
      expect(Math.max(...street)).toBeLessThan(4.8);
      const dry = street.filter((top) => top > 0.05);
      expect(dry.length / street.length).toBeLessThan(0.1);
    });
  }

  it("abrite l'intérieur des bâtiments", () => {
    const plan = SAMPLES.rue;
    const lattice = new Lattice(plan);
    const cover = coverOf(buildRoom(plan, lattice).blocks);
    const [dx, dz] = shiftOf(lattice);
    for (const house of plan.houses ?? []) {
      const { x, z, w, d } = houseRect(house);
      const top = topAt(cover, x + w / 2 + dx, z + d / 2 + dz);
      expect(top, house.id).toBeGreaterThan(3);
    }
  });
});
