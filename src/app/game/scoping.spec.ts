import { Scoping } from "./scoping";

/** Le plus grand écart du viseur en trois secondes */
function drift(aimed: number, low: boolean): number {
  const scoping = new Scoping();
  let [yaw, most] = [0, 0];
  for (let i = 0; i < 180; i++) {
    yaw += scoping.step(1 / 60, aimed, low).yaw;
    most = Math.max(most, Math.abs(yaw));
  }
  return most;
}

describe("lunette", () => {
  it("flotte un peu, bien moins accroupi, et pas du tout sans viser", () => {
    expect(drift(1, false)).toBeGreaterThan(0.003);
    expect(drift(1, true)).toBeLessThan(drift(1, false) / 2);
    expect(drift(0, false)).toBe(0);
  });
});
