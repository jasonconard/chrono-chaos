import { describe, expect, it } from "vitest";
import sheets from "../../../assets/cast/visages.json";
import { CASTS } from "../../sim/cast";
import { MOVES } from "./airs";
import type { FaceSheet, SolidSheet } from "./flat-face";

const all = Object.entries(sheets) as unknown as [
  string,
  FaceSheet | SolidSheet,
][];
const skins = all.filter((one): one is [string, FaceSheet] => "oeil" in one[1]);
const solid = all.filter(
  (one): one is [string, SolidSheet] => "gestes" in one[1],
);

describe("les fiches des visages de la troupe", () => {
  it("sont toutes celles d'un personnage du jeu", () => {
    const known = CASTS as readonly string[];
    expect(all.length).toBeGreaterThan(60);
    expect(all.map(([id]) => id).filter((id) => !known.includes(id))).toEqual(
      [],
    );
  });

  it.each(skins)("%s : la paupière a de la peau où s'étirer", (_, sheet) => {
    const { oz, oh, cap } = sheet.oeil;
    // (au-delà de ce qui descend sans s'étirer : FIRM, skin.ts)
    expect(sheet.sourcils - oz - Math.min(oh, cap)).toBeGreaterThan(0.005);
    expect(sheet.bouche.mz).toBeLessThan(oz - 0.05);
    expect(sheet.peau.length % 2).toBe(0);
  });

  it("ont toutes les têtes de la troupe, sauf un visage lisse et un masque", () => {
    const still = ["personne", "rancune"];
    expect([...all.map(([id]) => id), ...still].sort()).toEqual(
      [...CASTS].sort(),
    );
  });

  it.each(solid)("%s : des gestes connus, et mesurés", (_, { gestes }) => {
    expect(Object.keys(gestes).length).toBeGreaterThan(4);
    for (const [move, geste] of Object.entries(gestes)) {
      expect(MOVES).toContain(move);
      const { sommets, ecarts } = geste;
      const count = sommets.reduce((sum, one, i) => sum + (i % 2 ? one : 0), 0);
      expect(ecarts).toHaveLength(count * 3);
      // (quelques centimètres au plus, sauf le bout des antennes)
      expect(Math.max(...ecarts.map(Math.abs))).toBeLessThan(1200);
    }
  });

  it.each(solid)("%s : regarde de côté et ouvre la bouche", (_, sheet) => {
    expect(sheet.gestes.gaze).toBeDefined();
    expect(sheet.gestes.jaw ?? sheet.bouche).toBeDefined();
  });

  it.each(solid)(
    "%s : une bouche peinte a sa peau et son échelle",
    (_, sheet) => {
      expect(!!sheet.peau).toBe(!!sheet.bouche);
      expect(!!sheet.tete).toBe(!!sheet.bouche);
    },
  );
});
