import { HudState, sameHud } from "./hud-state";

const state: HudState = {
  ...{ paused: false, device: "touch", locked: false, firing: false },
  ...{ ammo: 6, magazine: 6, reloading: false, downs: 0, mark: null },
};

describe("sameHud", () => {
  it("ne signale rien tant que rien ne change", () => {
    expect(sameHud(state, { ...state })).toBe(true);
  });

  it("voit une balle en moins", () => {
    expect(sameHud(state, { ...state, ammo: 5 })).toBe(false);
  });
});
