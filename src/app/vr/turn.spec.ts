import { STEP_ANGLE, Turner } from "./turn";

describe("tourner au stick", () => {
  it("un cran par poussée, vers la droite en négatif", () => {
    const turner = new Turner(false);
    expect(turner.step(0.9, 0.01)).toBeCloseTo(-STEP_ANGLE);
    expect(turner.step(1, 0.01)).toBe(0);
    // (relâché à moitié ne suffit pas)
    expect(turner.step(0.5, 0.01)).toBe(0);
    expect(turner.step(0.9, 0.01)).toBe(0);
    turner.step(0.1, 0.01);
    expect(turner.step(-0.9, 0.01)).toBeCloseTo(STEP_ANGLE);
  });

  it("d'un trait, selon le temps passé", () => {
    const turner = new Turner(true);
    expect(turner.step(1, 0.1)).toBeCloseTo(2 * turner.step(1, 0.05));
    expect(turner.step(1, 0.1)).toBeLessThan(0);
    expect(turner.step(0.05, 0.1)).toBe(0);
  });
});
