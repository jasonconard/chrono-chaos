import { flight } from "./tower-life";

describe("les pigeons du chantier", () => {
  it("partent en trombe, planent, et reviennent se poser", () => {
    expect(flight(0)).toBe(0);
    expect(flight(0.8)).toBeGreaterThan(0.4);
    expect(flight(4)).toBe(1);
    expect(flight(7.7)).toBeLessThan(0.6);
    expect(flight(9)).toBe(0);
    expect(flight(1e9)).toBe(0);
  });
});
