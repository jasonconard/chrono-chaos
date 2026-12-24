import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { describe, expect, it } from "vitest";
import { AIRS, airsOf, placeOf, type Traces } from "./airs";

const TRACES: Traces = {
  eye: {
    ...{ ox: 0.037, oz: 1.744, ow: 0.024, oh: 0.014 },
    ...{ cap: 0.012, ob: 0.014, tilt: 0 },
  },
  mouth: {
    ...{ mw: 0.025, mc: 3, ms: 0, lu: 0.005, ll: 0.008, dents: 0, mz: 1.677 },
  },
};
const COLUMNS = 25;
const ROWS = 41;

/** Un visage tout plat : une grille d'un point tous les 8 mm sur 5, de face */
function flat(): BufferGeometry {
  const places: number[] = [];
  const uvs: number[] = [];
  const order: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLUMNS; c++) {
      const x = (c - 12) * 0.008;
      const z = 1.63 + r * 0.005;
      places.push(x, z, 0.1);
      uvs.push((256 + x * 1800) / 512, (32 + (1.826 - z) * 1800) / 512);
      if (r && c) {
        const at = r * COLUMNS + c;
        order.push(at, at - 1, at - COLUMNS);
        order.push(at - 1, at - COLUMNS - 1, at - COLUMNS);
      }
    }
  }
  const face = new BufferGeometry();
  const floats = (values: number[], size: number) =>
    new BufferAttribute(new Float32Array(values), size);
  face.setAttribute("position", floats(places, 3));
  face.setAttribute("uv", floats(uvs, 2));
  face.setIndex(order);
  return face;
}

/** Un cil, sur la paupière du haut, accroché à un point de la grille */
function lash(row: number, column: number): BufferGeometry {
  const at = row * COLUMNS + column;
  const geometry = new BufferGeometry();
  const anchors = new Uint16Array([at, at, at, at]);
  const shares = new Uint16Array([65535, 0, 0, 0]);
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(3), 3),
  );
  geometry.setAttribute("_ancre", new BufferAttribute(anchors, 4));
  geometry.setAttribute("_part", new BufferAttribute(shares, 4));
  return geometry;
}

const head = flat();
const COUNT = ROWS * COLUMNS;
const { shifts, skin } = airsOf(
  head,
  [
    { geometry: lash(25, 16), lashes: true },
    { geometry: lash(5, 12), lashes: false },
  ],
  TRACES,
);
const up = (air: (typeof AIRS)[number], row: number, column: number) =>
  shifts[AIRS.indexOf(air)]![(row * COLUMNS + column) * 3 + 1]!;

describe("les mouvements d'un visage", () => {
  it("retrouve la place d'un point dans le dessin", () => {
    const { x, z } = placeOf(head.attributes["uv"]!, 3 * COLUMNS + 15);
    expect(x).toBeCloseTo(0.024);
    expect(z).toBeCloseTo(1.645);
  });

  it("ouvre la mâchoire sans bouger le haut du visage", () => {
    expect(up("jaw", 2, 12)).toBeLessThan(-0.005);
    expect(up("jaw", 12, 12)).toBeCloseTo(0);
    expect(up("jaw", 30, 12)).toBeCloseTo(0);
    expect(up("jaw", 2, 0)).toBeGreaterThan(-0.001);
  });

  it("relève un seul coin de la bouche à la fois", () => {
    const one = [up("smileL", 10, 9), up("smileL", 10, 15)];
    const other = [up("smileR", 10, 9), up("smileR", 10, 15)];
    expect(Math.max(...one)).toBeGreaterThan(0.003);
    expect(Math.min(...one)).toBeCloseTo(0);
    expect(other[0]).toBeCloseTo(one[1]!);
    expect(other[1]).toBeCloseTo(one[0]!);
  });

  it("fronce les sourcils sans toucher aux paupières", () => {
    expect(up("browTilt", 29, 14)).toBeLessThan(-0.002);
    expect(up("browUp", 29, 14)).toBeGreaterThan(0.004);
    expect(up("browUp", 24, 14)).toBeCloseTo(0);
  });

  it("baisse les cils avec la paupière, et eux seuls", () => {
    const eyes = [shifts[AIRS.indexOf("lidL")]!, shifts[AIRS.indexOf("lidR")]!];
    const [one, other] = eyes.map((shift) => shift[COUNT * 3 + 1]!);
    expect(Math.min(one!, other!)).toBeLessThan(-0.01);
    expect(Math.max(one!, other!)).toBeCloseTo(0);
    for (const shift of eyes) {
      expect(shift.subarray(0, COUNT * 3).every((value) => !value)).toBe(true);
    }
  });

  it("emporte la barbe avec le menton", () => {
    const jaw = shifts[AIRS.indexOf("jaw")]!;
    expect(jaw[(COUNT + 1) * 3 + 1]).toBeCloseTo(up("jaw", 5, 12));
  });

  it("ne dessine les paupières et la bouche que sur la peau", () => {
    expect(skin[0]).toBe(1);
    expect(skin[COUNT * 3]).toBe(0);
  });
});
