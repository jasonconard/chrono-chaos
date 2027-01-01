import { MOST_BOTS, PREFS, loadPrefs, savePrefs } from "./prefs";

describe("les réglages du casque", () => {
  beforeEach(() => localStorage.clear());

  it("commence par le plus confortable", () => {
    expect(loadPrefs()).toEqual(PREFS);
    expect(PREFS).toMatchObject({
      seated: false,
      smooth: false,
      vignette: true,
    });
  });

  it("se souvient, et ignore ce qui est abîmé", () => {
    savePrefs({ seated: true, smooth: true, vignette: false, bots: 3 });
    expect(loadPrefs()).toMatchObject({ seated: true, bots: 3 });
    localStorage.setItem("fps-casque", '{"seated":3,"smooth":true,"bots":40}');
    expect(loadPrefs()).toEqual({ ...PREFS, smooth: true });
    savePrefs({ ...PREFS, bots: MOST_BOTS });
    expect(loadPrefs().bots).toBe(11);
    localStorage.setItem("fps-casque", "{");
    expect(loadPrefs()).toEqual(PREFS);
  });
});
