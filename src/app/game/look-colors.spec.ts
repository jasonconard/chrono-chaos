import { describe, expect, it } from "vitest";
import { TINTS, isHex } from "../sim/look";
import { PALETTES, hexOf, notchesOf } from "./look-colors";

const all = Object.values(PALETTES);

describe("les palettes", () => {
  it("couvrent les couleurs du corps et les tissus", () => {
    expect(Object.keys(PALETTES).sort()).toEqual([...TINTS, "tissu"].sort());
  });

  it("n'ont que des couleurs enregistrables, sans doublon, chacune avec un nom", () => {
    for (const palette of all) {
      const colors = palette.map(([hex]) => hex);
      expect(colors.every(isHex)).toBe(true);
      expect(new Set(colors).size).toBe(colors.length);
      expect(new Set(palette.map(([, name]) => name)).size).toBe(colors.length);
    }
  });

  it("tiennent en six lignes de quatre", () => {
    expect(all.every(({ length }) => length >= 12 && length <= 24)).toBe(true);
  });
});

describe("une couleur libre, par crans", () => {
  it("donne la couleur de ses trois crans", () => {
    expect(hexOf({ hue: 0, vivid: 100, light: 50 })).toBe("#ff0000");
    expect(hexOf({ hue: 120, vivid: 100, light: 25 })).toBe("#008000");
    expect(hexOf({ hue: 200, vivid: 0, light: 50 })).toBe("#808080");
  });

  it("retrouve les crans d'une couleur", () => {
    expect(notchesOf("#ff0000")).toEqual({ hue: 0, vivid: 100, light: 50 });
    expect(notchesOf("#0000ff")).toEqual({ hue: 240, vivid: 100, light: 50 });
  });

  it("tombe toujours sur un cran des jauges", () => {
    for (const [hex] of all.flat()) {
      const { hue, vivid, light } = notchesOf(hex);
      expect(hue % 10).toBe(0);
      expect(hue).toBeLessThanOrEqual(350);
      expect(vivid % 5).toBe(0);
      expect(light % 5).toBe(0);
      expect(light).toBeGreaterThanOrEqual(5);
      expect(light).toBeLessThanOrEqual(95);
    }
  });

  it("reste proche de la couleur de départ", () => {
    for (const [hex] of all.flat()) {
      const near = hexOf(notchesOf(hex));
      for (const at of [1, 3, 5]) {
        const gap =
          parseInt(hex.slice(at, at + 2), 16) -
          parseInt(near.slice(at, at + 2), 16);
        expect(Math.abs(gap)).toBeLessThan(26);
      }
    }
  });
});
