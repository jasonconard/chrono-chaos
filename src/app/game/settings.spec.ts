import {
  DEFAULTS,
  Settings,
  aimGain,
  gyroGain,
  loadSettings,
  saveSettings,
} from "./settings";

describe("réglages", () => {
  beforeEach(() => localStorage.clear());

  it("part des valeurs d'origine", () => {
    expect(loadSettings()).toEqual(DEFAULTS);
    expect(DEFAULTS.gore).toBe(false);
  });

  it("garde un écart des yeux possible, 7 cm sinon", () => {
    expect(DEFAULTS.eyes).toBe(7);
    const kept = (eyes: number) => {
      localStorage.setItem("fps-settings", JSON.stringify({ eyes }));
      return loadSettings().eyes;
    };
    expect([kept(6.5), kept(0), kept(16), kept(-1)]).toEqual([6.5, 0, 7, 7]);
  });

  it("retrouve ce qui a été choisi", () => {
    const chosen: Settings = {
      ...{
        gyro: 11,
        haptics: false,
        level: "hard",
        fps: true,
        gore: true,
        stereo: true,
        eyes: 6.5,
        unlock: true,
        debug: true,
        fullscreen: false,
      },
      ...{ volume: 0, effects: 35, cries: 100, ambience: 15 },
      ...{ music: 5, aim: -10 },
    };
    saveSettings(chosen);
    expect(loadSettings()).toEqual(chosen);
  });

  it("écarte ce qui est abîmé", () => {
    localStorage.setItem(
      "fps-settings",
      '{"gyro":"turbo","haptics":3,"level":"boss","volume":"fort","cries":900,"ambience":-4,"music":101,"aim":-40,"fps":1,"gore":"oui"}',
    );
    expect(loadSettings()).toEqual(DEFAULTS);
    for (const gyro of [-1, 17, 2.5]) {
      localStorage.setItem("fps-settings", JSON.stringify({ gyro }));
      expect(loadSettings().gyro).toBe(DEFAULTS.gyro);
    }
    localStorage.setItem("fps-settings", "{");
    expect(loadSettings()).toEqual(DEFAULTS);
  });

  it("garde les réglages d'une version plus ancienne", () => {
    localStorage.setItem("fps-settings", '{"gyro":"soft","haptics":false}');
    expect(loadSettings()).toEqual({
      ...DEFAULTS,
      ...{ gyro: 4, haptics: false },
    });
    localStorage.setItem("fps-settings", '{"gyro":"fast"}');
    expect(gyroGain(loadSettings().gyro)).toBe(3);
  });

  it("éteint les essais avec « Debug », sauf ceux d'avant ce réglage", () => {
    localStorage.setItem("fps-settings", '{"debug":false,"fps":true}');
    expect(loadSettings()).toEqual(DEFAULTS);
    localStorage.setItem("fps-settings", '{"fps":true}');
    expect(loadSettings()).toMatchObject({ debug: true, fps: true });
  });

  it("va de la moitié au double pour la visée", () => {
    expect([-10, 0, 10].map(aimGain)).toEqual([0.5, 1, 2]);
  });

  it("va de rien à quatre fois le téléphone pour le gyroscope", () => {
    expect([0, 1, 4, 16].map(gyroGain)).toEqual([0, 0.25, 1, 4]);
  });
});
