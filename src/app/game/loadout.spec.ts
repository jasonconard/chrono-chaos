import { DEFAULT_SET, readSet } from "../sim/armory";
import {
  Loadout,
  drawSet,
  fitSet,
  loadLoadout,
  putWeapon,
  saveLoadout,
} from "./loadout";

describe("personnage et armes choisis", () => {
  beforeEach(() => localStorage.clear());

  const usual = { made: null, guests: [] as string[] };

  it("part du cow-boy et des armes d'origine", () => {
    expect(loadLoadout()).toEqual({
      ...usual,
      cast: "cowboy",
      set: DEFAULT_SET,
      map: "town",
    });
  });

  it("retrouve ce qui a été choisi, y compris le hasard", () => {
    const set = ["katana", "kalash", "sawed", "bow", "dynamite"] as const;
    const hana: Loadout = { ...usual, cast: "hana", set, map: "castle" };
    saveLoadout(hana);
    expect(loadLoadout()).toEqual(hana);
    saveLoadout({ ...hana, cast: null, map: null });
    expect(loadLoadout()).toEqual({ ...hana, cast: null, map: null });
    const own = { ...hana, made: "a", guests: ["b", "c"] };
    saveLoadout(own);
    expect(loadLoadout()).toEqual(own);
  });

  it("écarte ce qui est abîmé", () => {
    localStorage.setItem(
      "fps-loadout",
      '{"cast":"intrus","set":["canon"],"made":3,"guests":[4,"d"]}',
    );
    expect(loadLoadout()).toEqual({
      ...{ made: null, guests: ["d"] },
      cast: "cowboy",
      set: DEFAULT_SET,
      map: "town",
    });
    localStorage.setItem("fps-loadout", "{");
    expect(loadLoadout().cast).toBe("cowboy");
  });
});

describe("composer le set", () => {
  const set = ["katana", "kalash", "sawed", "bow", "dynamite"] as const;

  it("met une arme à la place choisie", () => {
    expect(putWeapon(set, 1, "pan")[1]).toBe("pan");
    expect(putWeapon(set, 1, "pan")).toHaveLength(5);
  });

  it("échange deux armes déjà prises, sans doublon", () => {
    expect(putWeapon(set, 0, "bow")).toEqual([
      ...["bow", "kalash", "sawed", "katana", "dynamite"],
    ]);
  });

  it("en tire cinq différentes au hasard", () => {
    for (let i = 0; i < 20; i++) {
      expect(new Set(drawSet(() => i / 20)).size).toBe(5);
    }
  });
});

describe("set conseillé d'une carte", () => {
  it("suit la carte tant qu'on n'a rien composé", () => {
    const tower = fitSet(DEFAULT_SET, "tower");
    expect(tower).toContain("sniper");
    expect(readSet([...tower])).toEqual(tower);
    expect(fitSet(tower, "alley")).toContain("molotov");
    expect(readSet([...fitSet(tower, "alley")])).not.toBeNull();
    expect(fitSet(tower, "town")).toEqual(DEFAULT_SET);
    expect(fitSet(tower, null)).toEqual(DEFAULT_SET);
  });

  it("garde celui qu'on a composé", () => {
    const mine = putWeapon(DEFAULT_SET, 2, "pan");
    expect(fitSet(mine, "tower")).toBe(mine);
  });
});
