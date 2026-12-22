import { Haptics, PATTERNS, toWeb } from "./haptics";

describe("vibrations", () => {
  it("alterne vibration et silence pour le navigateur", () => {
    const steps = [
      [30, 1],
      [20, 0.5],
      [40, 0],
      [10, 1],
    ] as const;
    expect(toWeb(steps)).toEqual([50, 40, 10]);
  });

  it("commence par un temps nul quand le motif débute par un silence", () => {
    expect(
      toWeb([
        [160, 0],
        [12, 1],
      ]),
    ).toEqual([0, 160, 12]);
  });

  it("finit le rechargement avec l'animation", () => {
    const total = PATTERNS.reload.reduce((sum, [ms]) => sum + ms, 0);
    expect(total).toBeGreaterThan(1170);
    expect(total).toBeLessThan(1500);
  });

  it("se tait quand le réglage est coupé", () => {
    const played: unknown[] = [];
    const haptics = new Haptics((steps) => played.push(steps));
    haptics.play("shot");
    haptics.on = false;
    haptics.play("shot");
    expect(played).toEqual([PATTERNS.shot]);
  });
});
