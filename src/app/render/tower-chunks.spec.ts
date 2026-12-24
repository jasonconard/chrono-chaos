import { CHUNKS, SIGHT, chunkOf, sightOf } from "./tower-chunks";

describe("les morceaux de la tour", () => {
  it("range chaque étage à part, planchers compris", () => {
    // (le dessous d'une dalle est un plafond : celui de l'étage d'en bas)
    expect(chunkOf(0, 0, 0)).toBe(4);
    expect(chunkOf(0, 3.2, 0)).toBe(4);
    expect(chunkOf(0, 3.6, 0)).toBe(10);
    expect(chunkOf(-15, 8, -10)).toBe(12);
    expect(chunkOf(15, 12, 10)).toBe(CHUNKS - 1);
  });

  it("donne une case à chaque œil dans la tour, aucune dehors", () => {
    const { wide, deep, floors } = SIGHT;
    expect(sightOf(-19.9, 1.6, -14.9)).toBe(0);
    expect(sightOf(19.9, 8.8, 14.9)).toBe(wide * deep * floors.length - 1);
    expect(sightOf(25, 1.6, 0)).toBe(-1);
    expect(sightOf(0, -4, 0)).toBe(-1);
  });
});
