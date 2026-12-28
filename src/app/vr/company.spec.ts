import { fits } from "../craft/landing";
import { CASTLE } from "../sim/castle";
import type { Block } from "../sim/room";
import { TOWN } from "../sim/town";
import { COMPANY, guests, places } from "./company";

describe("du monde autour du visiteur", () => {
  it("neuf personnages différents, tous vivants", () => {
    expect(guests()).toHaveLength(COMPANY);
    expect(new Set(guests()).size).toBe(COMPANY);
  });

  for (const { id, blocks, spawns } of [TOWN, CASTLE]) {
    it(`les pose debout, près de lui et pas les uns sur les autres : ${id}`, () => {
      const { x, y, z } = spawns[0]!;
      const spots = places(blocks, { x, y, z });
      expect(spots.length).toBeGreaterThan(3);
      for (const spot of spots) {
        expect(fits(blocks, spot)).toBe(true);
        expect(Math.hypot(spot.x - x, spot.z - z)).toBeGreaterThan(1.5);
      }
      const near = spots.some((a, i) =>
        spots.some((b, j) => j > i && Math.hypot(a.x - b.x, a.z - b.z) < 1),
      );
      expect(near).toBe(false);
    });
  }

  it("jamais au-dessus du vide", () => {
    const ledge: Block = {
      ...{ min: [-1, -1, -9], max: [1, 0, 9] },
      look: "stone" as Block["look"],
    };
    const spots = places([ledge], { x: 0, y: 0, z: 0 });
    expect(spots.length).toBeGreaterThan(0);
    expect(spots.every(({ x }) => Math.abs(x) <= 1)).toBe(true);
  });
});
