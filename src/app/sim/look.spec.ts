import { describe, expect, it } from "vitest";
import { Look, readLook } from "./look";

const LOOK: Look = {
  body: "femme",
  pieces: {
    ...{ visage: "visage-victoria", yeux: "yeux-victoria" },
    ...{ sourcils: "sourcils-victoria", nez: "nez-victoria" },
    ...{ bouche: "bouche-victoria", coiffure: "coiffure-carre" },
    ...{ haut: "haut-blouson", bas: "bas-jupe" },
    chaussures: "chaussures-baskets",
  },
  colors: {
    ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
    ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
  },
  fabrics: { haut: ["#2f6f8f", "#f2efe6"] },
};

describe("l'apparence d'un personnage créé", () => {
  it("se relit telle quelle après un enregistrement", () => {
    expect(readLook(JSON.parse(JSON.stringify(LOOK)))).toEqual(LOOK);
  });

  it("rend ses traits à un visage enregistré avant qu'ils se choisissent", () => {
    const { yeux, sourcils, nez, bouche, ...old } = LOOK.pieces;
    expect([yeux, sourcils, nez, bouche]).not.toContain(undefined);
    expect(readLook({ ...LOOK, pieces: old })).toEqual(LOOK);
    const beard = readLook({
      ...{ ...LOOK, body: "homme" },
      pieces: { ...old, visage: "visage-lenny" },
    });
    expect(beard?.pieces).toMatchObject({
      ...{ yeux: "yeux-lenny", barbe: "barbe-lenny" },
    });
    // (rasé exprès : il le reste)
    const shaved = { ...beard!.pieces, barbe: undefined };
    expect(readLook({ ...beard!, pieces: shaved })?.pieces.barbe).toBe(
      undefined,
    );
  });

  it("garde la pose et l'humeur, et oublie celles qui n'existent pas", () => {
    const proud: Look = { ...LOOK, pose: "fiere", mood: "joie" };
    expect(readLook(JSON.parse(JSON.stringify(proud)))).toEqual(proud);
    const odd = readLook({ ...LOOK, pose: "volante", mood: 3 });
    expect(odd).toEqual(LOOK);
    expect(Object.keys(odd!)).not.toContain("pose");
  });

  it("oublie ce qu'elle ne connaît pas", () => {
    const more = { ...LOOK, extra: 1, pieces: { ...LOOK.pieces, aile: "x" } };
    expect(readLook(more)).toEqual(LOOK);
  });

  it("refuse un corps inconnu, une pièce manquante ou un chemin déguisé", () => {
    expect(readLook(null)).toBeNull();
    expect(readLook("femme")).toBeNull();
    expect(readLook({ ...LOOK, body: "robot" })).toBeNull();
    const { haut, ...naked } = LOOK.pieces;
    expect(haut).toBeDefined();
    expect(readLook({ ...LOOK, pieces: naked })).toBeNull();
    const sly = { ...LOOK.pieces, haut: "../cast/rosa" };
    expect(readLook({ ...LOOK, pieces: sly })).toBeNull();
  });

  it("refuse une couleur illisible, et ignore un tissu illisible", () => {
    const colors = { ...LOOK.colors, iris: "red" };
    expect(readLook({ ...LOOK, colors })).toBeNull();
    expect(readLook({ ...LOOK, fabrics: { haut: ["#2f6f8f"] } })).toEqual({
      ...LOOK,
      fabrics: {},
    });
  });
});
