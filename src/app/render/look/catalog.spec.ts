import { describe, expect, it } from "vitest";
import { BODIES, GRAVE, type Look } from "../../sim/look";
import {
  type Catalog,
  choicesOf,
  isHidden,
  partsOf,
  type PartSheet,
  shapeOf,
  tileOf,
} from "./catalog";

const sheet = (id: string): [string, PartSheet] => {
  const famille = id.split("-")[0] as PartSheet["famille"];
  const plain = { nom: id, de: "bruno", canaux: [], triangles: 1, octets: 1 };
  return [id, { famille, ...plain }];
};
const catalogOf = (...ids: string[]): Catalog => ({
  texture: [1536, 1024],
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

describe("les costauds", () => {
  it("s'habillent dans la garde-robe des autres", () => {
    expect(partsOf("costaud")).toBe(partsOf("homme"));
    expect(partsOf("costaude")).toBe(partsOf("femme"));
  });

  it("gardent leur carrure sous un uniforme, sans la poitrine choisie", () => {
    const school = { ...sheet("tenue-ecole")[1], sage: true };
    const catalog = catalogOf("visage-a");
    const pieces = { ...catalog.pieces, "tenue-ecole": school };
    const one: Look = {
      ...look({ tenue: "tenue-ecole" }),
      ...{ body: "costaude", shape: { poitrine: 4, bras: 1 } },
    };
    const { build } = BODIES.costaude;
    expect(shapeOf(one, { ...catalog, pieces })).toEqual({
      ...{ ...build, bras: build.bras + 1 },
    });
  });
});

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

  it("ne montre les jambes que sous ce qui les découvre", () => {
    const plain = catalogOf("haut-a", "bas-a", "bas-b", "jambes-a", "jambes-b");
    const wardrobe: Catalog = {
      ...plain,
      pieces: {
        ...plain.pieces,
        "bas-b": { ...plain.pieces["bas-b"]!, jambes: true },
      },
    };
    const worn = { haut: "haut-a", jambes: "jambes-b" };
    const [trousers, skirt] = ["bas-a", "bas-b"].map((bas) => ({
      ...{ ...worn, bas },
    }));
    expect(ids(trousers!, wardrobe)).toEqual(["corps", "haut-a", "bas-a"]);
    expect(ids(skirt!, wardrobe)).toEqual([
      ...["corps", "haut-a", "bas-b", "jambes-b"],
    ]);
    expect(isHidden(look(trousers!), "jambes", wardrobe)).toBe(true);
    expect(isHidden(look(skirt!), "jambes", wardrobe)).toBe(false);
  });

  it("remplace le haut et le bas par une tenue, et ce qu'elle couvre", () => {
    const names = ["haut-a", "bas-a", "tenue-a", "tenue-b", "chaussures-a"];
    const plain = catalogOf(...names);
    const armour = {
      ...plain.pieces["tenue-b"]!,
      ...{ couvre: ["chaussures"] as const, sage: true },
    };
    const wardrobe = {
      ...plain,
      pieces: { ...plain.pieces, "tenue-b": armour },
    };
    const wearing = (tenue: string) => ({
      ...{ haut: "haut-a", bas: "bas-a", chaussures: "chaussures-a", tenue },
    });
    expect(ids(wearing("tenue-a"), wardrobe)).toEqual([
      ...["corps", "tenue-a", "chaussures-a"],
    ]);
    expect(ids(wearing("tenue-b"), wardrobe)).toEqual(["corps", "tenue-b"]);
    // (disparue du jeu : on retrouve ce qu'il y avait dessous)
    expect(ids(wearing("tenue-x"), wardrobe)).toEqual([
      ...["corps", "haut-a", "bas-a", "chaussures-a"],
    ]);
    const shape = { poitrine: 5, bras: 2 };
    const figure = (tenue: string) =>
      shapeOf({ ...look(wearing(tenue)), shape }, wardrobe);
    expect(figure("tenue-a")).toEqual(shape);
    // (un uniforme d'école reste sage)
    expect(figure("tenue-b")).toEqual({ bras: 2 });
  });

  it("place un trait là où sa fiche le dit, une autre pièce selon sa famille", () => {
    const eyes = { ...sheet("yeux-a")[1], tuile: [10, 20, 30, 40] as const };
    expect(tileOf(all, eyes)).toEqual([10, 20, 30, 40]);
    expect(tileOf(all, all.pieces["visage-a"]!)).toEqual([0, 0, 512, 512]);
  });
});

describe("les pièces de mort-vivant", () => {
  it("existent sur les deux corps, chacune dans sa famille", async () => {
    const { default: man } =
      await import("../../../assets/parts/homme/pieces.json");
    const { default: woman } =
      await import("../../../assets/parts/femme/pieces.json");
    for (const { pieces } of [man, woman]) {
      const known: Record<string, { famille: string }> = pieces;
      for (const id of Object.keys(GRAVE)) {
        expect(known[id]?.famille, id).toBe(id.split("-")[0]);
      }
    }
  });
});
