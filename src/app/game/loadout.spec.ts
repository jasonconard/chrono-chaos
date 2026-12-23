import { DEFAULT_SET } from "../sim/armory";
import { drawSet, loadLoadout, putWeapon, saveLoadout } from "./loadout";

describe("personnage et armes choisis", () => {
  beforeEach(() => localStorage.clear());

  it("part du cow-boy et des armes d'origine", () => {
    expect(loadLoadout()).toEqual({ cast: "cowboy", set: DEFAULT_SET });
  });

  it("retrouve ce qui a été choisi, y compris le hasard", () => {
    const set = ["katana", "kalash", "sawed", "bow", "dynamite"] as const;
    saveLoadout({ cast: "hana", set });
    expect(loadLoadout()).toEqual({ cast: "hana", set });
    saveLoadout({ cast: null, set });
    expect(loadLoadout().cast).toBeNull();
  });

  it("écarte ce qui est abîmé", () => {
    localStorage.setItem("fps-loadout", '{"cast":"intrus","set":["canon"]}');
    expect(loadLoadout()).toEqual({ cast: "cowboy", set: DEFAULT_SET });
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
