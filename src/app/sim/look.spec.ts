import { describe, expect, it } from "vitest";
import { BODIES, figureOf, Look, readLook, sizeOf, undeadOf } from "./look";

const LOOK: Look = {
  body: "femme",
  pieces: {
    ...{ visage: "visage-victoria", yeux: "yeux-victoria" },
    ...{ sourcils: "sourcils-victoria", nez: "nez-victoria" },
    ...{ bouche: "bouche-victoria", coiffure: "coiffure-carre" },
    ...{ haut: "haut-blouson", bas: "bas-jupe", jambes: "jambes-voile" },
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

  it("garde sa course, et oublie celle qui n'existe pas", () => {
    const quick: Look = { ...LOOK, gait: "ninja" };
    expect(readLook(JSON.parse(JSON.stringify(quick)))).toEqual(quick);
    expect(readLook({ ...LOOK, gait: "crabe" })).toEqual(LOOK);
  });

  it("garde la pose et l'humeur, et oublie celles qui n'existent pas", () => {
    const proud: Look = { ...LOOK, pose: "fiere", mood: "joie" };
    expect(readLook(JSON.parse(JSON.stringify(proud)))).toEqual(proud);
    const odd = readLook({ ...LOOK, pose: "volante", mood: 3 });
    expect(odd).toEqual(LOOK);
    expect(Object.keys(odd!)).not.toContain("pose");
  });

  it("garde une tenue complète, qui peut manquer", () => {
    const pieces = { ...LOOK.pieces, tenue: "tenue-saloon" };
    expect(readLook({ ...LOOK, pieces })).toEqual({ ...LOOK, pieces });
  });

  it("rend son collant à une jupe enregistrée avant que les jambes se choisissent", () => {
    const { jambes, ...old } = LOOK.pieces;
    expect(jambes).toBeDefined();
    const fabrics = { bas: ["#111111", "#222222"] } as const;
    const skirt = readLook({ ...LOOK, pieces: old, fabrics });
    expect(skirt?.pieces.jambes).toBe("jambes-collant");
    expect(skirt?.fabrics.jambes?.[0]).toBe("#222222");
    const breeches = { ...old, bas: "bas-bouffant" };
    const malo = readLook({ ...LOOK, pieces: breeches, fabrics });
    expect(malo?.fabrics.jambes?.[0]).toBe("#f2ecdc");
    const pieces = { ...old, bas: "bas-bermuda" };
    expect(readLook({ ...LOOK, pieces })?.pieces.jambes).toBe("jambes-nues");
  });

  it("garde sa silhouette, dans les bornes des jauges", () => {
    const shape = { taille: 5, ventre: -3 };
    expect(readLook({ ...LOOK, shape })?.shape).toEqual(shape);
    const odd = { taille: 90, ventre: 0, bras: 1.4, tete: "x", aile: 2 };
    expect(readLook({ ...LOOK, shape: odd })?.shape).toEqual({
      ...{ taille: 5, bras: 1 },
    });
    expect(readLook({ ...LOOK, shape: { bras: 0 } })).toEqual(LOOK);
    expect(readLook({ ...LOOK, shape: { bras: NaN } })).toEqual(LOOK);
  });

  it("grandit ou rapetisse de 8 % au plus", () => {
    expect(sizeOf()).toBe(1);
    expect(sizeOf({ taille: 5 })).toBeCloseTo(1.08);
    expect(sizeOf({ taille: -5 })).toBeCloseTo(0.92);
  });

  it("ajoute ses jauges à la carrure de son corps", () => {
    expect(figureOf(LOOK)).toEqual({});
    expect(figureOf({ ...LOOK, shape: { bras: 2 } })).toEqual({ bras: 2 });
    const { build } = BODIES.costaude;
    const look = { ...LOOK, body: "costaude" as const, shape: { bras: -2 } };
    expect(figureOf(look)).toEqual({ ...build, bras: build.bras - 2 });
    expect(sizeOf(figureOf(look))).toBeLessThan(1);
    expect(readLook(look)).toEqual(look);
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

describe("un personnage créé mort-vivant", () => {
  const wearing = (pieces: Look["pieces"]): Look => ({
    ...LOOK,
    pieces: { ...LOOK.pieces, ...pieces },
  });

  it("ne l'est que par ses pièces : un teint vert ne suffit pas", () => {
    const green = { ...LOOK.colors, peau: "#8fa07c" };
    expect(undeadOf({ ...LOOK, colors: green })).toBeNull();
    expect(undeadOf(LOOK)).toBeNull();
  });

  it("devient zombie par une plaie, un regard ou un vêtement", () => {
    expect(undeadOf(wearing({ yeux: "yeux-vides" }))).toBe("zombie");
    expect(undeadOf(wearing({ visage: "visage-recousu" }))).toBe("zombie");
    expect(undeadOf(wearing({ bas: "bas-lambeaux" }))).toBe("zombie");
  });

  it("devient mutant par son bras ou son dos, même avec un visage de zombie", () => {
    const eyes = { yeux: "yeux-vides" };
    expect(undeadOf(wearing({ ...eyes, haut: "haut-bras-mutant" }))).toBe(
      "mutant",
    );
    expect(undeadOf(wearing({ haut: "haut-champignons", ...eyes }))).toBe(
      "mutant",
    );
  });

  it("ne compte pas un haut caché sous une tenue complète", () => {
    const hidden = { haut: "haut-bras-mutant", tenue: "tenue-gouvernante" };
    expect(undeadOf(wearing(hidden))).toBeNull();
  });
});
