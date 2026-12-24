import { Quaternion } from "three/webgpu";
import type { Block } from "../sim/room";
import { LOST, LostHead } from "./lost-head";

const DT = 1 / 60;
const box = (
  min: [number, number, number],
  max: [number, number, number],
  more: Partial<Block> = {},
): Block => ({ min, max, ...more }) as Block;
const FLOOR = box([-20, -1, -20], [20, 0, 20]);

/** La lance vers les x positifs, et la suit jusqu'au bout */
function follow(blocks: readonly Block[], dt = DT) {
  const head = new LostHead();
  head.launch(0, 1.6, 0, new Quaternion(), 1, 0, () => 0.5);
  const path: { x: number; y: number; z: number }[] = [];
  const knocks: number[] = [];
  for (let i = 0; i < 10 / dt && head.live; i++) {
    const knock = head.step(dt, blocks);
    if (knock > 0) {
      knocks.push(knock);
    }
    const { x, y, z } = head.at;
    path.push({ x, y, z });
  }
  return { head, path, knocks };
}

describe("la tête perdue", () => {
  it("saute, rebondit de moins en moins haut, puis roule au loin", () => {
    const { path, knocks } = follow([FLOOR]);
    expect(Math.max(...path.map(({ y }) => y))).toBeGreaterThan(1.9);
    expect(knocks.length).toBeGreaterThanOrEqual(2);
    expect(knocks.at(-1)!).toBeLessThan(knocks[0]!);
    const last = path.at(-1)!;
    expect(last.x).toBeGreaterThan(1.2);
    expect(last.y).toBeCloseTo(LOST.radius, 1);
  });

  it("disparaît avant que le corps ne resserve (3,2 s)", () => {
    const { path, head } = follow([FLOOR]);
    expect(path.length * DT).toBeLessThan(3.2);
    expect(path.length * DT).toBeGreaterThan(2.4);
    expect(head.live).toBe(false);
    expect(head.size).toBe(0);
  });

  it("ne traverse ni le sol ni les murs, même quand l'image saccade", () => {
    const wall = box([1, 0, -5], [1.4, 3, 5]);
    for (const dt of [DT, 0.1]) {
      const { path } = follow([FLOOR, wall], dt);
      for (const { x, y } of path) {
        expect(y).toBeGreaterThan(LOST.radius - 0.03);
        expect(x).toBeLessThan(1 - LOST.radius + 0.03);
      }
    }
  });

  it("dévale un escalier ou une rampe", () => {
    const ramp = box([-1, -2, -5], [6, 0, 5], { rise: "x-" });
    const { path } = follow([box([-20, -3, -20], [20, -2, 20]), ramp]);
    expect(path.at(-1)!.y).toBeLessThan(-0.3);
  });

  it("roule dans le sens de sa course", () => {
    const { head } = follow([FLOOR]);
    // (l'axe : à l'horizontale, en travers)
    expect(Math.abs(head.spin.z)).toBeGreaterThan(Math.abs(head.spin.x));
    expect(head.spin.z).toBeLessThanOrEqual(0);
  });

  it("ne bouge plus tant qu'on ne la relance pas", () => {
    const head = new LostHead();
    expect(head.live).toBe(false);
    expect(head.step(DT, [FLOOR])).toBe(0);
  });
});
