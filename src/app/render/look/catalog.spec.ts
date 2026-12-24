import { describe, expect, it } from "vitest";
import type { Look } from "../../sim/look";
import { type Catalog, choicesOf, type PartSheet, tileOf } from "./catalog";

const sheet = (id: string): [string, PartSheet] => {
  const famille = id.split("-")[0] as PartSheet["famille"];
  const plain = { nom: id, de: "bruno", canaux: [], triangles: 1, octets: 1 };
  return [id, { famille, ...plain }];
};
const catalogOf = (...ids: string[]): Catalog => ({
  texture: 1024,
  tuiles: { visage: [0, 0, 512, 512] },
  pieces: {
    ...Object.fromEntries(ids.map(sheet)),
    corps: { ...sheet("corps")[1], famille: "mains" },
  },
});
const look = (pieces: Look["pieces"]): Look => ({
  body: "homme",
  pieces,
  colors: {
    ...{ peau: "#ffffff", cheveux: "#000000", iris: "#00ff00" },
    ...{ levres: "#ff0000", paupieres: "#0000ff" },
  },
  fabrics: {},
});
const ids = (pieces: Look["pieces"], catalog: Catalog) =>
  choicesOf(look(pieces), catalog).map(({ id }) => id);

describe("les pièces d'un personnage", () => {
  const all = catalogOf("visage-a", "yeux-a", "yeux-b", "bouche-a", "barbe-a");

  it("peint la barbe sur la peau, puis les traits par-dessus", () => {
    expect(
      ids(
        {
          ...{ bouche: "bouche-a", yeux: "yeux-b" },
          ...{ barbe: "barbe-a", visage: "visage-a" },
        },
        all,
      ),
    ).toEqual(["corps", "visage-a", "barbe-a", "yeux-b", "bouche-a"]);
  });

  it("remplace un trait disparu par le premier, et une barbe par rien", () => {
    expect(
      ids({ visage: "visage-x", yeux: "yeux-x", barbe: "barbe-x" }, all),
    ).toEqual(["corps", "visage-a", "yeux-a", "bouche-a"]);
  });

  it("se passe des traits qu'un corps n'a pas", () => {
    const old = catalogOf("visage-a");
    expect(ids({ visage: "visage-a", nez: "nez-a" }, old)).toEqual([
      ...["corps", "visage-a"],
    ]);
  });

  it("place un trait là où sa fiche le dit, une autre pièce selon sa famille", () => {
    const eyes = { ...sheet("yeux-a")[1], tuile: [10, 20, 30, 40] as const };
    expect(tileOf(all, eyes)).toEqual([10, 20, 30, 40]);
    expect(tileOf(all, all.pieces["visage-a"]!)).toEqual([0, 0, 512, 512]);
  });
});
