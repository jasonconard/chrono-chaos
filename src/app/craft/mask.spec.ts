import { packed, unpacked } from "./mask";

describe("un masque de cases", () => {
  it("s'écrit en quelques lettres et se relit à l'identique", () => {
    const cells = new Uint8Array(6400);
    cells.fill(1, 100, 180).fill(6, 300, 302);
    const text = packed(cells);
    expect(text).toBe("100a80b120a2g6098a");
    expect(unpacked(text, 6400, 6)).toEqual(cells);
  });

  it("se lit à plat s'il est abîmé, coupé, ou d'une autre taille", () => {
    const flat = new Uint8Array(20);
    for (const text of [
      "",
      "5b",
      "25b",
      "20",
      "b20",
      "10b10?",
      "20h",
      "-1b21a",
    ]) {
      expect(unpacked(text, 20, 6)).toEqual(flat);
    }
    expect(unpacked(undefined, 20, 6)).toEqual(flat);
  });
});
