import { DEFAULTS, loadSettings, nextGyro, saveSettings } from "./settings";

describe("réglages", () => {
  beforeEach(() => localStorage.clear());

  it("part des valeurs d'origine", () => {
    expect(loadSettings()).toEqual(DEFAULTS);
  });

  it("retrouve ce qui a été choisi", () => {
    saveSettings({ gyro: "fast", haptics: false });
    expect(loadSettings()).toEqual({ gyro: "fast", haptics: false });
  });

  it("écarte ce qui est abîmé", () => {
    localStorage.setItem("fps-settings", '{"gyro":"turbo","haptics":3}');
    expect(loadSettings()).toEqual(DEFAULTS);
    localStorage.setItem("fps-settings", "{");
    expect(loadSettings()).toEqual(DEFAULTS);
  });

  it("fait le tour des vitesses du gyroscope", () => {
    expect(nextGyro("off")).toBe("soft");
    expect(nextGyro("fast")).toBe("off");
  });
});
