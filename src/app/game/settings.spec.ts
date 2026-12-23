import {
  DEFAULTS,
  Settings,
  aimGain,
  loadSettings,
  saveSettings,
} from "./settings";

describe("réglages", () => {
  beforeEach(() => localStorage.clear());

  it("part des valeurs d'origine", () => {
    expect(loadSettings()).toEqual(DEFAULTS);
    expect(DEFAULTS.gore).toBe(false);
  });

  it("retrouve ce qui a été choisi", () => {
    const chosen: Settings = {
      ...{ gyro: "fast", haptics: false, level: "hard", fps: true, gore: true },
      ...{ volume: 0, effects: 35, cries: 100, ambience: 15, aim: -10 },
    };
    saveSettings(chosen);
    expect(loadSettings()).toEqual(chosen);
  });

  it("écarte ce qui est abîmé", () => {
    localStorage.setItem(
      "fps-settings",
      '{"gyro":"turbo","haptics":3,"level":"boss","volume":"fort","cries":900,"ambience":-4,"aim":-40,"fps":1,"gore":"oui"}',
    );
    expect(loadSettings()).toEqual(DEFAULTS);
    localStorage.setItem("fps-settings", "{");
    expect(loadSettings()).toEqual(DEFAULTS);
  });

  it("garde les réglages d'une version plus ancienne", () => {
    localStorage.setItem("fps-settings", '{"gyro":"soft","haptics":false}');
    expect(loadSettings()).toEqual({
      ...DEFAULTS,
      ...{ gyro: "soft", haptics: false },
    });
  });

  it("va de la moitié au double pour la visée", () => {
    expect([-10, 0, 10].map(aimGain)).toEqual([0.5, 1, 2]);
  });
});
