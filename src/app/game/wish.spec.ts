import { DEFAULT_SET } from "../sim/armory";
import { type Loadout, setOf } from "./loadout";
import { FIRST_RULES, advised } from "./match-rules";
import { adopted, readWish, sameWish, withMap, withMode } from "./wish";

const loadout: Loadout = {
  ...{ cast: "cowboy", made: null, troop: null, set: DEFAULT_SET },
  ...{ map: "town", mine: "ravin", invented: false },
};

describe("l'envie d'un invité", () => {
  it("se lit même à moitié ; vide ou inconnue, il n'y en a pas", () => {
    expect(readWish("manor", "zones")).toEqual({ map: "manor", mode: "zones" });
    expect(readWish("manor", null)).toEqual({ map: "manor", mode: null });
    expect(readWish(null, "virus")).toEqual({ map: null, mode: "virus" });
    expect(readWish("lune", "belote")).toBeNull();
    expect(readWish(null, null)).toBeNull();
    // (un nom hérité de l'objet n'est pas un mode)
    expect(readWish(null, "toString")).toBeNull();
    expect(readWish("castle", "horde")).toEqual({ map: "castle", mode: null });
  });

  it("emmène la Horde là où elle est", () => {
    const wish = withMode({ map: "castle", mode: null }, "horde");
    expect(wish).toEqual({ map: "manor", mode: "horde" });
    expect(withMode({ map: null, mode: null }, "horde").map).toBeNull();
    expect(withMap(wish, "town")).toEqual({ map: "town", mode: null });
    expect(withMap(wish, null)).toEqual({ map: null, mode: "horde" });
  });

  it("se compare", () => {
    const wish = { map: "town", mode: null } as const;
    expect(sameWish(wish, { ...wish })).toBe(true);
    expect(sameWish(wish, { ...wish, mode: "solo" })).toBe(false);
    expect(sameWish(null, wish)).toBe(false);
  });

  it("change la carte, son set conseillé et le mode de l'hôte", () => {
    const wish = { map: "alley", mode: "teams" } as const;
    const next = adopted(wish, loadout, FIRST_RULES);
    expect(next.loadout).toEqual({
      ...loadout,
      ...{ map: "alley", mine: null, set: setOf("alley") },
    });
    expect(next.rules).toEqual(advised("teams"));
  });

  it("ne touche pas à ce qu'elle ne demande pas", () => {
    const mine = { ...FIRST_RULES, goal: 50 } as const;
    expect(adopted({ map: "tower", mode: null }, loadout, mine).rules).toEqual(
      mine,
    );
    const mode = adopted({ map: null, mode: "virus" }, loadout, mine);
    expect(mode.loadout).toEqual(loadout);
    expect(mode.rules).toEqual({ ...mine, mode: "virus" });
  });

  it("quitte la Horde pour une carte où elle ne vient pas", () => {
    const next = adopted(
      { map: "castle", mode: null },
      loadout,
      advised("horde"),
    );
    expect(next.rules).toEqual(advised("solo"));
    const horde = adopted({ map: null, mode: "horde" }, loadout, FIRST_RULES);
    expect(horde.loadout.map).toBe("manor");
  });
});
