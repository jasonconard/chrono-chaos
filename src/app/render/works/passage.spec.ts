import type { Form } from "./form";
import { paletteOf } from "./palette";
import { GAP, passage } from "./passage";

type Point = readonly [x: number, y: number, z: number];
const pointsOf = ({ places }: Form): Point[] =>
  Array.from(
    { length: places.length / 3 },
    (_, i) => [...places.slice(3 * i, 3 * i + 3)] as unknown as Point,
  );

describe("le caisson au-dessus d'une porte ou d'une herse", () => {
  it("déborde du mur, comme une poutre clouée dessus", () => {
    const all = pointsOf(passage(paletteOf("town")));
    const out = all.filter(([, , z]) => Math.abs(z) > GAP.wall);
    expect(Math.max(...out.map(([x]) => x))).toBeGreaterThan(GAP.half);
  });

  it("au château, il reste dans la pierre : l'arc ne le montre qu'au milieu", () => {
    const all = pointsOf(passage(paletteOf("castle")));
    const out = all.filter(([, , z]) => Math.abs(z) > GAP.wall);
    // (sa lampe seule en sort, au creux de l'arc)
    expect(out.length).toBeGreaterThan(0);
    expect(Math.max(...out.map(([x]) => Math.abs(x)))).toBeLessThan(0.1);
  });
});
