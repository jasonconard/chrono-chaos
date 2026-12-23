import { ARENAS } from "./arenas";
import { MAP_IDS, drawMap, knownMap } from "./maps";

describe("les cartes", () => {
  it("ont chacune leur arène", () => {
    expect(MAP_IDS.map((id) => ARENAS[id].id)).toEqual(MAP_IDS);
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
