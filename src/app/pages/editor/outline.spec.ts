import { settle } from "../../craft/build-room";
import { outlineOf } from "./outline";

describe("la boîte d'un objet choisi", () => {
  it("tourne dans le même sens que ses collisions", () => {
    const box = [-2, 0, -0.3, 1, 1.2, 0.5] as const;
    for (const turn of [0, 90, 180, 270]) {
      const thing = { piece: "banc", x: 6, z: 4, y: 0.5, level: 1, turn };
      const { floor, low, high } = outlineOf(thing, box);
      const [min, max] = settle(box, thing);
      const xs = floor.map(([x]) => x);
      const zs = floor.map(([, z]) => z);
      expect(Math.min(...xs)).toBeCloseTo(min[0]);
      expect(Math.max(...xs)).toBeCloseTo(max[0]);
      expect(Math.min(...zs)).toBeCloseTo(min[2]);
      expect(Math.max(...zs)).toBeCloseTo(max[2]);
      expect([low, high]).toEqual([min[1], max[1]]);
    }
  });
});
