import { ALLEY } from "../sim/alley";
import { CATS, PERCHES, dash, glance } from "./alley-life";

/** À combien de mètres sous ce point se trouve le dessus d'un bloc */
const drop = (x: number, y: number, z: number): number =>
  Math.min(
    ...ALLEY.blocks
      .filter(
        ({ min, max, edge }) =>
          !edge && x > min[0] && x < max[0] && z > min[2] && z < max[2],
      )
      .map(({ max }) => Math.abs(y - max[1])),
  );

describe("ce qui vit à Bourbon Alley", () => {
  it("ne fait asseoir ni chat ni pigeon dans le vide", () => {
    for (const [x, y, z] of [...CATS, ...PERCHES]) {
      expect([x, z, drop(x, y, z) < 0.25]).toEqual([x, z, true]);
    }
  });

  it("fait courir un rat d'un trou à l'autre, puis attendre", () => {
    expect(dash(0, 0.5)).toEqual({ t: 0, way: 1 });
    expect(dash(0.25, 0.5).t).toBeCloseTo(0.5);
    expect(dash(0.75, 0.5)).toEqual({ t: 1, way: 1 });
    expect(dash(1.25, 0.5).t).toBeCloseTo(0.5);
    expect(dash(1.9, 0.5)).toEqual({ t: 0, way: -1 });
  });

  it("ne tord pas le cou des chats", () => {
    expect(glance(0, 5, 0)).toBeCloseTo(0);
    expect(glance(5, 5, 0)).toBeCloseTo(Math.PI / 4);
    expect(glance(0, -5, -0.1)).toBeCloseTo(-1.35);
    expect(glance(0, 5, 2 * Math.PI)).toBeCloseTo(0);
  });
});
