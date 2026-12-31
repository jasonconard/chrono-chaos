import { describe, expect, it } from "vitest";
import type { Catalog, PartSheet } from "../render/look/catalog";
import { piecesFor } from "../render/look/catalog";
import {
  BODY_IDS,
  FEATURES,
  GRAVE,
  SLOTS,
  type Slot,
  TINTS,
  isOptional,
  readLook,
  undeadOf,
} from "../sim/look";
import { PALETTES } from "./look-colors";
import { ODD, randomFace, randomLook, randomName } from "./look-random";
import { typedName } from "./look-draft";

/** Un hasard qui se répète, pour que l'essai soit toujours le même */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}
const pieces: Record<string, PartSheet> = Object.fromEntries(
  SLOTS.flatMap((famille) =>
    ["a", "b", "c"].map((id) => [
      `${famille}-${id}`,
      {
        ...{ famille, nom: id, de: "ada", triangles: 1, octets: 1 },
        canaux: ["tissu1", "tissu2"],
      } satisfies PartSheet,
    ]),
  ),
);
const catalog = { texture: 1, tuiles: {}, pieces } as unknown as Catalog;
const draws = Array.from({ length: 300 }, (_, i) =>
  randomLook("femme", catalog, seeded(i * 7919 + 1)),
);
const known = (key: keyof typeof PALETTES, hex: string) =>
  PALETTES[key].some(([color]) => color === hex);

describe("un personnage au hasard", () => {
  it("est toujours une apparence valable, faite de pièces qui existent", () => {
    for (const look of draws) {
      expect(readLook(look)).toEqual(look);
      for (const slot of SLOTS) {
        const piece = look.pieces[slot];
        const all = [...piecesFor(catalog, slot), undefined];
        expect(all).toContain(piece);
      }
    }
  });

  it("ne tire jamais au sort une pièce de mort-vivant", () => {
    const more = { ...catalog, pieces: { ...pieces } };
    for (const id of Object.keys(GRAVE)) {
      const famille = id.split("-")[0] as Slot;
      more.pieces[id] = { ...pieces[`${famille}-a`]!, famille };
    }
    for (let i = 1; i < 200; i++) {
      const look = randomLook("homme", more, seeded(i * 7919));
      expect(undeadOf(randomFace(look, more, seeded(i)))).toBeNull();
    }
  });

  it("ne tire jamais un trait effacé ni un bec : on les choisit", () => {
    const more = { ...catalog, pieces: { ...pieces } };
    for (const id of ODD) {
      const famille = id.split("-")[0] as Slot;
      more.pieces[id] = { ...pieces[`${famille}-a`]!, famille };
    }
    for (let i = 1; i < 200; i++) {
      const look = randomLook("homme", more, seeded(i * 7919));
      const again = randomFace(look, more, seeded(i));
      const worn = [look, again].flatMap((one) => Object.values(one.pieces));
      expect(worn.filter((id) => ODD.has(id))).toEqual([]);
    }
  });

  it("ses traits étranges sont des pièces qui existent, sur les deux corps", async () => {
    const homme = await import("../../assets/parts/homme/pieces.json");
    const femme = await import("../../assets/parts/femme/pieces.json");
    for (const id of ODD) {
      expect([id in homme.pieces, id in femme.pieces]).toEqual([true, true]);
    }
  });

  it("ne tire pas une pièce encore à gagner", () => {
    localStorage.clear();
    const more = { ...catalog, pieces: { ...pieces } };
    more.pieces["tenue-detective"] = { ...pieces["tenue-a"]! };
    const suits = () =>
      Array.from(
        { length: 60 },
        (_, i) => randomLook("homme", more, seeded(i * 7919 + 1)).pieces.tenue,
      );
    localStorage.setItem("fps-settings", '{"unlock":true}');
    expect(suits()).toContain("tenue-detective");
    localStorage.clear();
    expect(suits()).not.toContain("tenue-detective");
  });

  it("essaie toutes les pièces, avec et sans chapeau ni barbe", () => {
    for (const slot of SLOTS) {
      const seen = new Set(draws.map(({ pieces }) => pieces[slot]));
      expect(seen.size).toBe(isOptional(slot) ? 4 : 3);
    }
  });

  it("n'emploie que des couleurs des palettes", () => {
    for (const { colors, fabrics } of draws) {
      for (const tint of TINTS) {
        expect(known(tint, colors[tint])).toBe(true);
      }
      const worn = Object.values(fabrics).flat();
      expect(worn.every((hex) => known("tissu", hex))).toBe(true);
    }
  });

  it("ne maquille pas un homme, et garde des yeux humains", () => {
    const nude = ["#f0cdb4", "#c99a78", "#8a5a40"];
    for (let i = 1; i < 200; i++) {
      const { colors } = randomLook("homme", catalog, seeded(i * 7919));
      expect(nude).toContain(colors.paupieres);
      expect(["#e86fa0", "#c43a3a"]).not.toContain(colors.iris);
    }
  });

  it("accorde les vêtements : quatre couleurs au plus", () => {
    for (const { fabrics } of draws) {
      const colors = new Set(Object.values(fabrics).flat());
      expect(colors.size).toBeLessThanOrEqual(4);
      expect(fabrics.haut![0]).not.toBe(fabrics.bas![0]);
    }
  });

  it("varie", () => {
    const looks = new Set(draws.map((look) => JSON.stringify(look)));
    expect(looks.size).toBeGreaterThan(280);
  });

  it("se passe des chapeaux d'un corps qui n'en a pas", () => {
    const bare = Object.entries(pieces).filter(
      ([, { famille }]) => famille !== "chapeau",
    );
    const poor = { ...catalog, pieces: Object.fromEntries(bare) };
    for (let i = 1; i < 30; i++) {
      const look = randomLook("homme", poor, seeded(i));
      expect("chapeau" in look.pieces).toBe(false);
    }
  });
});

describe("une barbe au hasard", () => {
  it("pousse une fois sur deux ou moins", () => {
    const many = Array.from({ length: 600 }, (_, i) =>
      randomLook("homme", catalog, seeded(i * 7919 + 1)),
    );
    const bearded = many.filter(({ pieces }) => pieces.barbe).length;
    expect(bearded).toBeGreaterThan(120);
    expect(bearded).toBeLessThanOrEqual(300);
  });
});

describe("un visage au hasard", () => {
  const face = ["visage", ...FEATURES] as const;

  it("change toujours la forme, essaie tous les traits, et ne touche à rien d'autre", () => {
    const seen = new Set<string>();
    draws.forEach((look, i) => {
      const next = randomFace(look, catalog, seeded(i * 7919 + 5));
      expect(next.pieces.visage).not.toBe(look.pieces.visage);
      face.forEach((slot) => seen.add(next.pieces[slot]!));
      const same = Object.fromEntries(
        face.map((slot) => [slot, look.pieces[slot]]),
      );
      expect({ ...next, pieces: { ...next.pieces, ...same } }).toEqual(look);
    });
    expect(seen.size).toBe(face.length * 3);
  });

  it("garde la seule forme d'un corps, et ses traits s'ils ne sont pas à part", () => {
    const only = catalog.pieces["visage-a"]!;
    const poor = { ...catalog, pieces: { "visage-a": only } };
    const look = { ...draws[0]!, pieces: { visage: "visage-a", nez: "nez-z" } };
    expect(randomFace(look, poor, seeded(1))).toEqual(look);
  });
});

describe("un nom au hasard", () => {
  it("s'enregistre tel quel, et change de celui d'avant", () => {
    let last = "";
    for (let i = 1; i < 200; i++) {
      const name = randomName(BODY_IDS[i % BODY_IDS.length]!, last, seeded(i));
      expect(typedName(name)).toBe(name);
      expect(name).not.toBe(last);
      last = name;
    }
  });
});
