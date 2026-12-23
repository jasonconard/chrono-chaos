import { createSwing, stepSwing } from "./swing";

describe("une porte battante", () => {
  const run = (
    swing: ReturnType<typeof createSwing>,
    push: number,
    s: number,
  ) => {
    for (let t = 0; t < s; t += 1 / 60) {
      stepSwing(swing, push, 1 / 60);
    }
    return swing.angle;
  };

  it("s'ouvre du côté où l'on pousse", () => {
    expect(run(createSwing(), 1, 0.4)).toBeGreaterThan(0.6);
    expect(run(createSwing(), -1, 0.4)).toBeLessThan(-0.6);
  });

  it("revient en battant, puis s'arrête", () => {
    const swing = createSwing();
    run(swing, 1, 0.4);
    let least = 0;
    for (let i = 0; i < 60; i++) {
      least = Math.min(least, run(swing, 0, 1 / 60));
    }
    expect(least).toBeLessThan(-0.1);
    expect(Math.abs(run(swing, 0, 5))).toBeLessThan(0.02);
  });
});
