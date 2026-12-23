import { DEFAULTS } from "../game/settings";
import { mix } from "./mix";

describe("mixage", () => {
  it("garde aux réglages d'origine le son d'avant les réglages", () => {
    const { master, effects, cries, ambience } = mix(DEFAULTS);
    expect(master).toBeCloseTo(0.55, 6);
    expect(effects).toBeCloseTo(1, 6);
    expect(cries).toBeCloseTo(1, 6);
    expect(ambience).toBeCloseTo(1, 6);
  });

  it("coupe tout à zéro", () => {
    const silent = mix({ volume: 0, effects: 0, cries: 0, ambience: 0 });
    expect(silent).toEqual({ master: 0, effects: 0, cries: 0, ambience: 0 });
  });
});
