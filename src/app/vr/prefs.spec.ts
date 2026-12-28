import { PREFS, loadPrefs, savePrefs } from "./prefs";

describe("les réglages du casque", () => {
  beforeEach(() => localStorage.clear());

  it("commence par le plus confortable", () => {
    expect(loadPrefs()).toEqual(PREFS);
    expect(PREFS).toEqual({ seated: false, smooth: false, vignette: true });
  });

  it("se souvient, et ignore ce qui est abîmé", () => {
    savePrefs({ seated: true, smooth: true, vignette: false });
    expect(loadPrefs().seated).toBe(true);
    localStorage.setItem("fps-casque", '{"seated":3,"smooth":true}');
    expect(loadPrefs()).toEqual({ ...PREFS, smooth: true });
    localStorage.setItem("fps-casque", "{");
    expect(loadPrefs()).toEqual(PREFS);
  });
});
