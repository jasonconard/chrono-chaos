import { Color } from "three/webgpu";
import { BRIGHT, TONE } from "../../craft/bake";
import type { Glow } from "../works/matter";
import { lightIn } from "./light";

/** Une carte qui donne partout la même lumière : du ciel, et une lampe du premier circuit */
function lit(sky: number, lamp: number, power = 1): Glow {
  return {
    nearby: {
      at: (_x: number, _y: number, _z: number, out: Float32Array) => {
        out.fill(0);
        out[0] = sky;
        out[1] = lamp * BRIGHT;
        out.set([1, 0.6, 0.2], TONE);
      },
    },
    power: [power, 1, 1, 1].map((value) => ({ value })),
    bright: 1,
  } as unknown as Glow;
}
const at = { x: 1, y: 1, z: 1 };
const read = (glow?: Glow) => lightIn(glow, at, new Color());

describe("la lumière d'une réaction", () => {
  it("suit le ciel, et une cave n'est pas tout à fait noire", () => {
    const [cave, day] = [read(lit(0, 0)), read(lit(1, 0))];
    expect(cave.r).toBeGreaterThan(0.1);
    expect(day.r).toBeGreaterThan(cave.r * 2);
    expect(day.r).toBeLessThanOrEqual(1);
  });

  it("prend la teinte d'une lampe, tant qu'elle a du courant", () => {
    const [on, off] = [read(lit(0, 0.5)), read(lit(0, 0.5, 0))];
    expect(on.r).toBeGreaterThan(on.b);
    expect(on.r).toBeGreaterThan(off.r);
    expect(off.r).toBeCloseTo(off.b);
  });

  it("ne dépasse jamais le blanc, et se passe de carte", () => {
    expect(read(lit(1, 9)).r).toBe(1);
    expect(read().r).toBeGreaterThan(0.5);
  });
});
