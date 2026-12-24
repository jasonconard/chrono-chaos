import { CAST, CASTS, drawCast } from "./fighter";

describe("tirage des personnages", () => {
  it("ne prend jamais deux fois le même", () => {
    for (let seed = 0; seed < 50; seed++) {
      const four = drawCast(seed, 4);
      expect(new Set(four).size).toBe(4);
      expect(four.every((cast) => CASTS.includes(cast))).toBe(true);
    }
  });

  it("donne le même résultat pour la même graine", () => {
    expect(drawCast(12, 4)).toEqual(drawCast(12, 4));
  });

  it("finit par faire venir tout le monde", () => {
    const seen = new Set(
      Array.from({ length: 200 }, (_, seed) => drawCast(seed, 3)).flat(),
    );
    expect(seen.size).toBe(CASTS.length);
  });

  it("garde les nouveaux venus dans la troupe", () => {
    for (const cast of ["noel", "alba", "anselme", "johnny"] as const) {
      expect(CASTS).toContain(cast);
      expect(CAST[cast].name).not.toBe("");
    }
  });
});

it("met de côté le personnage choisi par le joueur", () => {
  for (let seed = 0; seed < 40; seed++) {
    expect(drawCast(seed, 7, ["hana"])).not.toContain("hana");
  }
});
