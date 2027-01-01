import { HudState, sameHud } from "./hud-state";

const state: HudState = {
  ...{
    paused: false,
    device: "touch",
    locked: false,
    walks: false,
    firing: false,
  },
  ...{ weapon: "revolver", other: null, draw: "none", drawTime: 0 },
  ...{
    ammo: 6,
    spare: 24,
    magazine: 6,
    melee: false,
    reloading: false,
    mark: null,
    alive: true,
  },
  ...{
    health: 100,
    armor: 0,
    peril: 0,
    score: 0,
    goal: 10,
    left: 180,
    played: 0,
  },
  ...{ place: 1, rival: "Rosa", rivalScore: 0 },
  ...{ stance: "stand", shelter: false, door: null, online: null },
  ...{ hurt: null, notice: null, ranks: null, finale: null },
  ...{ mode: "solo", watching: null },
};

describe("sameHud", () => {
  it("ne signale rien tant que rien ne change", () => {
    expect(sameHud(state, { ...state })).toBe(true);
  });

  it("voit une balle en moins", () => {
    expect(sameHud(state, { ...state, ammo: 5 })).toBe(false);
  });
});
