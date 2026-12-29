import { ARENAS } from "./arenas";
import { DRAFTS, MAP_IDS, drawMap, knownMap } from "./maps";

describe("les cartes", () => {
  it("ont chacune leur arène", () => {
    expect(MAP_IDS.map((id) => ARENAS[id].id)).toEqual(MAP_IDS);
  });

  it("cachent celles en chantier, sans les refuser", () => {
    for (const id of DRAFTS) {
      expect(MAP_IDS).not.toContain(id);
      expect(knownMap(id)).toBe(id);
      expect(ARENAS[id].id).toBe(id);
    }
  });

  it("se tirent au sort sans jamais en oublier une", () => {
    const drawn = Array.from({ length: 60 }, (_, seed) => drawMap(seed));
    expect(new Set(drawn).size).toBe(MAP_IDS.length);
    expect(drawMap(12)).toBe(drawMap(12));
  });

  it("refusent un nom inconnu", () => {
    expect(knownMap("castle")).toBe("castle");
    expect(knownMap("toString")).toBeNull();
    expect(knownMap(3)).toBeNull();
  });
});
