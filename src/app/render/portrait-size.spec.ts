import { describe, expect, it } from "vitest";
import { MOST_PORTRAIT, squeeze } from "./portrait-size";

describe("le poids d'un portrait", () => {
  it("garde la meilleure qualité quand elle tient", () => {
    const tries: number[][] = [];
    const small = squeeze((scale, quality) => {
      tries.push([scale, quality]);
      return "data:image/webp;base64,abc";
    });
    expect(small).toBe("data:image/webp;base64,abc");
    expect(tries).toEqual([[1, 0.86]]);
  });

  it("baisse la qualité, puis la taille, jusqu'à tenir", () => {
    const weigh = (scale: number, quality: number) =>
      "x".repeat(Math.round(100_000 * scale * scale * quality));
    const kept = squeeze(weigh);
    expect(kept.length).toBeLessThanOrEqual(MOST_PORTRAIT);
    expect(kept.length).toBeGreaterThan(MOST_PORTRAIT / 3);
  });

  it("renonce plutôt que de dépasser", () => {
    expect(squeeze(() => "x".repeat(MOST_PORTRAIT + 1))).toBe("");
  });
});
