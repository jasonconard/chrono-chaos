import { CASTS, WATCHMEN } from "../sim/cast";
import type { Look } from "../sim/look";
import { HANDS, SLEEVES, handsOf } from "./hand-styles";

const LOOK: Look = {
  body: "femme",
  pieces: { haut: "haut-veste" },
  colors: {
    ...{ peau: "#c08060", cheveux: "#000000", iris: "#000000" },
    ...{ levres: "#000000", paupieres: "#000000" },
  },
  fabrics: {},
};
const sheet = () => ["#112233", "#445566"] as const;

describe("mains de chacun", () => {
  it("chaque personnage a les siennes, en couleurs lisibles", () => {
    for (const id of [...CASTS, ...WATCHMEN]) {
      for (const one of [HANDS[id], HANDS[id].left ?? HANDS[id]]) {
        const { hand, nail, cloth, trim, arm } = one;
        for (const hex of [hand, nail, cloth, trim, arm]) {
          expect(hex).toMatch(/^#[0-9a-f]{6}$/);
        }
      }
    }
  });

  it("un personnage créé garde sa peau, et la manche de son haut", () => {
    const hands = handsOf(LOOK, sheet);
    expect(hands).toMatchObject({ kind: "nue", sleeve: "veste" });
    expect(hands).toMatchObject({ hand: "#c08060", cloth: "#112233" });
  });

  it("ses propres couleurs passent avant celles de la pièce", () => {
    const fabrics = { haut: ["#aa0000", "#00aa00"] as const };
    expect(handsOf({ ...LOOK, fabrics }, sheet).cloth).toBe("#aa0000");
  });

  it("une tenue complète remplace le haut, et ses gants cachent la peau", () => {
    const pieces = { haut: "haut-veste", tenue: "tenue-chevalier" };
    const hands = handsOf({ ...LOOK, pieces }, sheet);
    expect(hands).toMatchObject({ kind: "robot", sleeve: "armure" });
    expect(hands.hand).not.toBe("#c08060");
  });

  it("ses pièces de mort-vivant lui donnent des mains de mort-vivant", () => {
    const pieces = { haut: "haut-lambeaux" };
    expect(handsOf({ ...LOOK, pieces }, sheet).kind).toBe("mort");
  });

  it("une pièce inconnue laisse le bras nu", () => {
    const pieces = { haut: "constructor" };
    expect(handsOf({ ...LOOK, pieces }, () => undefined).sleeve).toBe("nu");
  });

  it("les pièces des yōkai ont leurs manches", () => {
    const sleeveOf = (pieces: Look["pieces"]) =>
      handsOf({ ...LOOK, pieces }, sheet).sleeve;
    expect(sleeveOf({ haut: "haut-carapace" })).toBe("retroussee");
    expect(sleeveOf({ haut: "haut-cocon" })).toBe("retroussee");
    expect(sleeveOf({ tenue: "tenue-kimono" })).toBe("large");
    expect(sleeveOf({ tenue: "tenue-kimono-lys" })).toBe("large");
    expect(sleeveOf({ tenue: "tenue-employe" })).toBe("veste");
  });

  it("les manches parlent de pièces qui existent", async () => {
    const sheets = [
      await import("../../assets/parts/homme/pieces.json"),
      await import("../../assets/parts/femme/pieces.json"),
    ];
    const known = sheets.flatMap(({ pieces }) => Object.keys(pieces));
    const lost = Object.keys(SLEEVES).filter((id) => !known.includes(id));
    expect(lost).toEqual([]);
  });
});
