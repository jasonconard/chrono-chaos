import { FIRST_RULES, isAdvised, loadRules, saveRules } from "./match-rules";

describe("les règles d'une partie", () => {
  beforeEach(() => localStorage.clear());

  it("partent des conseillées", () => {
    expect(loadRules()).toEqual(FIRST_RULES);
    expect(isAdvised(loadRules())).toBe(true);
  });

  it("se retrouvent à la partie suivante", () => {
    const mine = { ...FIRST_RULES, goal: 20, time: 600, bots: 3, lethal: true };
    saveRules(mine);
    expect(loadRules()).toEqual(mine);
    expect(isAdvised(mine)).toBe(false);
  });

  it("écartent ce qui est abîmé", () => {
    localStorage.setItem(
      "fps-rules",
      '{"goal":-4,"time":"long","bots":99,"lethal":1,"kits":false}',
    );
    expect(loadRules()).toEqual({ ...FIRST_RULES, kits: false });
    localStorage.setItem("fps-rules", "{");
    expect(loadRules()).toEqual(FIRST_RULES);
  });
});
