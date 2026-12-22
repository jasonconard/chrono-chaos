import {
  DEFAULTS,
  loadSettings,
  nextGyro,
  nextLevel,
  saveSettings,
} from "./settings";

describe("réglages", () => {
  beforeEach(() => localStorage.clear());

  it("part des valeurs d'origine", () => {
    expect(loadSettings()).toEqual(DEFAULTS);
  });

  it("retrouve ce qui a été choisi", () => {
    const chosen = { gyro: "fast", haptics: false, level: "hard" } as const;
    saveSettings(chosen);
    expect(loadSettings()).toEqual(chosen);
  });

  it("écarte ce qui est abîmé", () => {
    localStorage.setItem(
      "fps-settings",
      '{"gyro":"turbo","haptics":3,"level":"boss"}',
    );
    expect(loadSettings()).toEqual(DEFAULTS);
    localStorage.setItem("fps-settings", "{");
    expect(loadSettings()).toEqual(DEFAULTS);
  });

  it("garde les réglages d'avant l'arrivée de la difficulté", () => {
    localStorage.setItem("fps-settings", '{"gyro":"soft","haptics":false}');
    expect(loadSettings()).toEqual({
      ...{ gyro: "soft", haptics: false, level: "normal" },
    });
  });

  it("fait le tour des difficultés", () => {
    expect(nextLevel("normal")).toBe("hard");
    expect(nextLevel("hard")).toBe("easy");
  });

  it("fait le tour des vitesses du gyroscope", () => {
    expect(nextGyro("off")).toBe("soft");
    expect(nextGyro("fast")).toBe("off");
  });
});
