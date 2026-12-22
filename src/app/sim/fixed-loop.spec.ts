import { FixedLoop, STEP } from "./fixed-loop";

describe("FixedLoop", () => {
  const run = (frames: number, hz: number) => {
    let ticks = 0;
    const loop = new FixedLoop(() => ticks++);
    for (let i = 0; i < frames; i++) {
      loop.advance(1 / hz);
    }
    return ticks;
  };

  it("fait 60 pas par seconde à 30, 60, 120 et 144 images par seconde", () => {
    for (const hz of [30, 60, 120, 144]) {
      expect(Math.abs(run(hz * 10, hz) - 600)).toBeLessThanOrEqual(1);
    }
  });

  it("donne toujours le même pas à la simulation", () => {
    const steps = new Set<number>();
    const loop = new FixedLoop((step) => steps.add(step));
    for (const elapsed of [0.004, 0.031, 0.017, 0.05]) {
      loop.advance(elapsed);
    }
    expect([...steps]).toEqual([STEP]);
  });

  it("rend la fraction du pas en cours", () => {
    const loop = new FixedLoop(() => undefined, 0.1);
    expect(loop.advance(0.05)).toBeCloseTo(0.5);
    expect(loop.advance(0.07)).toBeCloseTo(0.2);
  });

  it("abandonne le retard après une longue absence", () => {
    let ticks = 0;
    const loop = new FixedLoop(() => ticks++, 0.1, 5);
    expect(loop.advance(60)).toBe(0);
    expect(ticks).toBe(5);
    loop.advance(0.1);
    expect(ticks).toBe(6);
  });

  it("ignore une horloge qui recule", () => {
    let ticks = 0;
    const loop = new FixedLoop(() => ticks++, 0.1);
    loop.advance(-3);
    loop.advance(0.1);
    expect(ticks).toBe(1);
  });
});
