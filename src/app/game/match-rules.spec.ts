import {
  FIRST_RULES,
  advised,
  inMode,
  isAdvised,
  loadRules,
  saveRules,
  summary,
} from "./match-rules";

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

  it("se résument en une ligne, selon le mode", () => {
    const mine = { ...advised("solo"), goal: 20, time: 480 };
    expect(summary({ ...mine, time: 600 })).toBe("20 victimes, 10 min");
    expect(summary({ ...mine, time: 3600 })).toBe("20 victimes, 1 h");
    expect(summary({ ...mine, time: Infinity })).toBe(
      "20 victimes, sans limite",
    );
    expect(summary(advised("teams"))).toBe("4 contre 4, 20 victimes");
    expect(summary({ ...advised("survival"), lives: 1 })).toBe("1 vie chacun");
    expect(summary(advised("survival"))).toBe("3 vies chacun");
    expect(summary(advised("countdown"))).toBe("1:30 au départ, +20 s");
  });

  it("ont leurs conseils pour chaque mode", () => {
    expect(advised("solo")).toEqual(FIRST_RULES);
    expect(advised("teams")).toMatchObject({ mode: "teams", goal: 20 });
    expect(advised("survival")).toMatchObject({ lives: 3, time: 300 });
    expect(isAdvised(advised("teams"))).toBe(true);
    // (sans rien avoir touché, on prend ceux du nouveau mode ; sinon les siennes restent)
    expect(inMode(FIRST_RULES, "teams")).toEqual(advised("teams"));
    const mine = { ...FIRST_RULES, bots: 2 };
    expect(inMode(mine, "survival")).toEqual({ ...mine, mode: "survival" });
  });

  it("retiennent le mode, les vies et le tir allié", () => {
    const mine = { ...advised("survival"), lives: 5, friendly: true };
    saveRules(mine);
    expect(loadRules()).toEqual(mine);
    localStorage.setItem("fps-rules", '{"mode":"ligue","lives":-1}');
    expect(loadRules()).toEqual(FIRST_RULES);
  });

  it("vont jusqu'à une heure, ou sans limite", () => {
    for (const time of [3600, Infinity]) {
      saveRules({ ...FIRST_RULES, time });
      expect(loadRules().time).toBe(time);
    }
  });

  it("règlent le chrono et le gain d'un compte à rebours, sans durée", () => {
    expect(advised("countdown")).toMatchObject({ clock: 90, bonus: 20 });
    const mine = { ...advised("countdown"), clock: 300, bonus: 60 };
    saveRules(mine);
    expect(loadRules()).toEqual(mine);
    expect(isAdvised(mine)).toBe(false);
    expect(isAdvised({ ...advised("countdown"), time: 3600, goal: 5 })).toBe(
      true,
    );
    expect(isAdvised({ ...FIRST_RULES, clock: 300, bonus: 60 })).toBe(true);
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

  it("comptent des secondes au sablier, des points aux zones", () => {
    expect(advised("hourglass")).toMatchObject({ points: 60, time: 300 });
    expect(advised("zones")).toMatchObject({ points: 200, time: 300 });
    expect(advised("virus").time).toBe(180);
    expect(summary(advised("hourglass"))).toBe("60 s à tenir, 5 min");
    expect(summary(advised("zones"))).toBe("4 contre 4, 200 points");
    expect(summary(advised("virus"))).toBe("3 min à tenir");
    const mine = { ...advised("zones"), points: 300, goal: 5 };
    saveRules(mine);
    expect(loadRules()).toEqual(mine);
    expect(isAdvised(mine)).toBe(false);
    expect(isAdvised({ ...advised("virus"), points: 300, goal: 5 })).toBe(true);
    expect(isAdvised({ ...FIRST_RULES, points: 300 })).toBe(true);
  });

  it("comptent des butins au magot", () => {
    expect(advised("heist")).toMatchObject({ bags: 3, time: 300 });
    expect(summary(advised("heist"))).toBe("4 contre 4, 3 butins");
    expect(summary({ ...advised("heist"), bags: 1 })).toBe(
      "4 contre 4, 1 butin",
    );
    const mine = { ...advised("heist"), bags: 5, goal: 5, points: 300 };
    saveRules(mine);
    expect(loadRules()).toEqual(mine);
    expect(isAdvised(mine)).toBe(false);
    expect(isAdvised({ ...mine, bags: 3 })).toBe(true);
    expect(isAdvised({ ...FIRST_RULES, bags: 5 })).toBe(true);
  });
});
