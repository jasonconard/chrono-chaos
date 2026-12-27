import {
  type Ending,
  addEnding,
  addFeats,
  addStretch,
  editProfile,
  favourite,
  loadProfile,
  recordOf,
  titleOf,
} from "./profile";

const end = (more: Partial<Ending> = {}): Ending => ({
  ...{ cast: "rosa", won: true, mode: "solo", place: "town" },
  best: { kills: 7, streak: 3 },
  ...more,
});

describe("la fiche du joueur", () => {
  beforeEach(() => localStorage.clear());

  it("part de zéro, et retient ce qu'on y ajoute", () => {
    expect(loadProfile()).toMatchObject({ games: 0, wins: 0, kills: 0 });
    const arms = new Map([["revolver", 2] as const]);
    editProfile((from) => addStretch(from, { time: 60, kills: 3, arms }));
    editProfile((from) => addStretch(from, { time: 30, kills: 1, arms }));
    editProfile((from) => addEnding(from, end()));
    expect(loadProfile()).toMatchObject({
      ...{ games: 1, wins: 1, kills: 4, time: 90 },
      ...{ casts: { rosa: 1 }, arms: { revolver: 4 } },
    });
  });

  it("garde le meilleur de chaque mode et de chaque carte", () => {
    editProfile((from) => addEnding(from, end()));
    editProfile((from) =>
      addEnding(from, end({ won: false, best: { kills: 4, streak: 4 } })),
    );
    const mine = loadProfile();
    expect(recordOf(mine, "solo", "town")).toEqual({
      ...{ wins: 1, kills: 7, streak: 4 },
    });
    expect(recordOf(mine, "solo", "tower")).toBeNull();
    expect(recordOf(mine, "teams", "town")).toBeNull();
  });

  it("ne tient pas de record pour une épreuve", () => {
    const next = addEnding(loadProfile(), end({ place: null }));
    expect(next).toMatchObject({ games: 1, records: {} });
  });

  it("compte les succès, sauf « Figurant », et ne montre qu'un titre gagné", () => {
    editProfile((from) => addFeats(from, ["lynx", "extra"]));
    editProfile((from) => addFeats(from, ["lynx"]));
    const mine = loadProfile();
    expect(mine.feats).toEqual({ lynx: 2 });
    expect(titleOf({ ...mine, title: "lynx" })).toBe("lynx");
    expect(titleOf({ ...mine, title: "sniper" })).toBeNull();
    expect(titleOf(mine)).toBeNull();
  });

  it("trouve le préféré parmi ceux qui existent encore", () => {
    const all = { rosa: 2, parti: 9, goro: 3 };
    expect(favourite(all, (id) => id !== "parti")).toEqual({
      ...{ id: "goro", count: 3 },
    });
    expect(favourite({}, () => true)).toBeNull();
  });

  it("écarte ce qui est abîmé, et garde le reste", () => {
    const save = (value: unknown) =>
      localStorage.setItem("fps-profile", JSON.stringify(value));
    save({
      ...{ games: 3, wins: "x", kills: -4, time: null, title: 7 },
      ...{ casts: { rosa: 2, goro: "x" }, arms: 4, feats: null },
      records: { "solo.town": { kills: 5, streak: {} }, "solo.tower": null },
    });
    expect(loadProfile()).toEqual({
      ...{ games: 3, wins: 0, kills: 0, time: 0 },
      ...{ casts: { rosa: 2 }, arms: {}, feats: {} },
      records: {
        "solo.town": { wins: 0, kills: 5, streak: 0 },
        "solo.tower": { wins: 0, kills: 0, streak: 0 },
      },
    });
    for (const odd of ["{", "null", "[]", "3"]) {
      localStorage.setItem("fps-profile", odd);
      expect(loadProfile().games).toBe(0);
    }
  });
});
