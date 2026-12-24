import { describe, expect, it } from "vitest";
import { dye, type Pixels } from "./dye";

const pixel = (...rgb: [number, number, number]): Pixels => ({
  data: new Uint8ClampedArray([...rgb, 255]),
  ...{ width: 1, height: 1 },
});

describe("la teinture d'une pièce", () => {
  it("multiplie la peinture par les couleurs choisies", () => {
    const target = new Uint8Array(4);
    // (la peinture est rangée à moitié de sa valeur)
    const paint = pixel(128, 128, 128);
    dye(paint, [pixel(255, 0, 0)], [[200, 100, 50]], target, 1, [0, 0, 1, 1]);
    expect([...target]).toEqual([201, 100, 50, 255]);
  });

  it("pose un décalque par-dessus la peau, selon sa couverture", () => {
    const over = (cover: number) => {
      const target = new Uint8Array([200, 100, 0, 255]);
      const paint = pixel(128, 128, 128);
      const mask = pixel(255, cover, 0);
      dye(paint, [mask], [[0, 0, 100]], target, 1, [0, 0, 1, 1], 1);
      return [...target];
    };
    expect(over(0)).toEqual([200, 100, 0, 255]);
    expect(over(255)).toEqual([0, 0, 100, 255]);
    expect(over(51)).toEqual([160, 80, 20, 255]);
  });
});
