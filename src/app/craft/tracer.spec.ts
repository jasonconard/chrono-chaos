import type { Block } from "../sim/room";
import { Tracer } from "./tracer";

const box = (
  min: Block["min"],
  max: Block["max"],
  more: Partial<Block> = {},
): Block => ({ look: "wall", min, max, ...more });

describe("un rayon de lumière", () => {
  const wall = box([4, 0, -5], [4.35, 3, 5]);

  it("s'arrête sur un mur, et dit à quelle distance", () => {
    const tracer = new Tracer([wall]);
    expect(tracer.cast(0, 1, 0, 1, 0, 0, 20)).toBeCloseTo(4);
    expect(tracer.cast(0, 3.5, 0, 1, 0, 0, 20)).toBe(Infinity);
    expect(tracer.cast(0, 1, 0, 1, 0, 0, 3)).toBe(Infinity);
    expect(tracer.cast(8, 1, 0, -1, 0, 0, 20)).toBeCloseTo(3.65);
  });

  it("ne se laisse pas passer par les barreaux ni la clôture", () => {
    const rail = box([4, 0, -5], [4.1, 1, 5], { open: true });
    const fence = box([6, 0, -5], [6.5, 1, 5], { edge: "fence" });
    expect(new Tracer([rail, fence]).cast(0, 0.5, 0, 1, 0, 0, 20)).toBe(
      Infinity,
    );
  });

  it("passe au-dessus d'une rampe, et s'arrête dans sa pente", () => {
    const ramp = box([0, 0, 0], [4, 4, 2], { rise: "x+" });
    const tracer = new Tracer([ramp]);
    // À 3 m de haut, la rampe ne commence qu'à x = 3
    expect(tracer.cast(-2, 3, 1, 1, 0, 0, 20)).toBeCloseTo(5);
    // De haut en bas, au quart : le sol est à 1 m
    expect(tracer.cast(1, 10, 1, 0, -1, 0, 20)).toBeCloseTo(9);
  });

  it("sort du bloc d'où il part", () => {
    const tracer = new Tracer([box([0, 0, 0], [1, 1, 1]), wall]);
    expect(tracer.cast(0.5, 0.5, 0.5, 1, 0, 0, 20)).toBeCloseTo(3.5);
    expect(tracer.inside(0.5, 0.5, 0.5)).toBe(true);
    expect(tracer.inside(1.5, 0.5, 0.5)).toBe(false);
  });

  it("donne le même résultat qu'un essai sur tous les blocs", () => {
    const blocks = Array.from({ length: 60 }, (_, i) => {
      const [x, y, z] = [(i * 7) % 19, (i * 5) % 7, (i * 11) % 23];
      return box([x, y, z], [x + 1.3, y + 0.8, z + 2.1]);
    });
    const tracer = new Tracer(blocks);
    for (let i = 0; i < 200; i++) {
      const turn = i * 2.4;
      const up = ((i % 9) - 4) / 5;
      const flat = Math.sqrt(1 - up * up);
      const d = [Math.cos(turn) * flat, up, Math.sin(turn) * flat] as const;
      const o = [
        (i % 20) - 0.05,
        ((i * 3) % 8) + 0.03,
        (i % 25) - 0.07,
      ] as const;
      const far = Math.min(
        ...blocks.map((block) => new Tracer([block]).cast(...o, ...d, 60)),
      );
      expect(tracer.cast(...o, ...d, 60)).toBeCloseTo(far, 5);
    }
  });
});
