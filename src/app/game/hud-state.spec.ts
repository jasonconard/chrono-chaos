import { HudState, sameHud } from "./hud-state";

const state: HudState = {
  ...{ paused: false, device: "touch", locked: false, firing: false },
  ...{ weapon: "revolver", other: null, draw: "none", drawTime: 0 },
  ...{
    ammo: 6,
    magazine: 6,
    melee: false,
    reloading: false,
    mark: null,
    alive: true,
  },
  ...{ health: 100, score: 0, goal: 10, rival: 0, left: 180 },
  ...{ stance: "stand", shelter: false, online: null },
  ...{ hurt: null, notice: null, ranks: null },
};

describe("sameHud", () => {
  it("ne signale rien tant que rien ne change", () => {
    expect(sameHud(state, { ...state })).toBe(true);
  });

  it("voit une balle en moins", () => {
    expect(sameHud(state, { ...state, ammo: 5 })).toBe(false);
  });
});
