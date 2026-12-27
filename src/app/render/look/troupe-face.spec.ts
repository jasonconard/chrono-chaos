import { describe, expect, it } from "vitest";
import sheets from "../../../assets/cast/visages.json";
import { CASTS } from "../../sim/cast";
import type { FaceSheet, LidSheet } from "./flat-face";

const all = Object.entries(sheets) as unknown as [
  string,
  FaceSheet | LidSheet,
][];
const skins = all.filter((one): one is [string, FaceSheet] => "oeil" in one[1]);
const lids = all.filter((one): one is [string, LidSheet] => "globes" in one[1]);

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

  it.each(lids)("%s : ses deux paupières se ferment", (_, sheet) => {
    const { globes, ferme } = sheet;
    const count = globes.reduce((sum, one, i) => sum + (i % 2 ? one : 0), 0);
    expect(ferme).toHaveLength(count * 3);
    // (vers le bas, de quelques centimètres au plus)
    expect(Math.min(...ferme)).toBeLessThan(-100);
    expect(Math.max(...ferme.map(Math.abs))).toBeLessThan(1200);
  });
});
