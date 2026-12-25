import { DEFAULTS } from "../game/settings";
import { fade, mix } from "./mix";

describe("mixage", () => {
  it("garde aux réglages d'origine le son d'avant les réglages", () => {
    const { master, effects, cries, ambience } = mix(DEFAULTS);
    expect(master).toBeCloseTo(0.55, 6);
    expect(effects).toBeCloseTo(1, 6);
    expect(cries).toBeCloseTo(1, 6);
    expect(ambience).toBeCloseTo(1, 6);
  });

  it("coupe tout à zéro", () => {
    const none = { effects: 0, cries: 0, ambience: 0, music: 0 };
    expect(mix({ volume: 0, ...none })).toEqual({ master: 0, ...none });
  });
});

describe("un bruit au loin", () => {
  it("perd la moitié de son volume à sa portée, et baisse toujours ensuite", () => {
    expect(fade(0)).toBe(1);
    expect(fade(7)).toBeCloseTo(0.5, 6);
    expect(fade(14)).toBeCloseTo(0.2, 6);
  });

  it("s'éteint plus tôt pour un pas dans l'eau que pour un coup de feu", () => {
    expect(fade(3.5, 3.5)).toBeCloseTo(0.5, 6);
    expect(fade(21, 3.5)).toBeLessThan(0.03);
  });
});
