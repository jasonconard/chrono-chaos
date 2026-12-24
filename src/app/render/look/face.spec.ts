import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { describe, expect, it } from "vitest";
import { mold, perch } from "./face";

const floats = (...values: number[]) =>
  new BufferAttribute(new Float32Array(values), 3);
const words = (size: number, ...values: number[]) =>
  new BufferAttribute(new Uint16Array(values), size);

/** Deux triangles à plat, qui se touchent sur une couture : 1 et 3, 2 et 4 sont au même endroit */
function sheet(): BufferGeometry {
  const face = new BufferGeometry();
  const corners = [
    ...[0, 0, 0, 1, 0, 0, 0, 1, 0],
    ...[1, 0, 0, 0, 1, 0, 1, 1, 0],
  ];
  face.setAttribute("position", floats(...corners));
  face.setAttribute("uv", words(2, ...Array<number>(12).fill(0)));
  const welds = [0, 0, 1, 0, 2, 0, 1, 0, 2, 0, 5, 0];
  face.setAttribute("_soude", words(2, ...welds));
  face.setIndex([0, 1, 2, 3, 5, 4]);
  return face;
}

function shift(spot: number, ...by: number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", floats(...by));
  geometry.setAttribute("_sommet", words(2, spot, 0));
  return geometry;
}

describe("la forme d'un visage", () => {
  it("additionne les écarts des traits, sans toucher à la pièce chargée", () => {
    const face = sheet();
    const molded = mold(face, [shift(0, 0, 0, 0.5), shift(0, 0.25, 0, 0.5)]);
    const at = (geometry: BufferGeometry) =>
      Array.from(geometry.attributes["position"]!.array).slice(0, 3);
    expect(at(molded)).toEqual([0.25, 0, 1]);
    expect(at(face)).toEqual([0, 0, 0]);
  });

  it("donne la même normale des deux côtés d'une couture", () => {
    const normal = mold(sheet(), [shift(0, 0, 0, 0.5)]).attributes["normal"]!;
    const at = (i: number) => [
      ...[normal.getX(i), normal.getY(i), normal.getZ(i)],
    ];
    expect(at(1)).toEqual(at(3));
    expect(at(2)).toEqual(at(4));
    // (l'autre bout de la feuille est resté à plat)
    expect(at(5)).toEqual([0, 0, 1]);
    expect(at(1)[0]).toBeGreaterThan(0);
    expect(Math.hypot(...at(1))).toBeCloseTo(1);
  });

  it("garde un cil ou une moustache accroché à la peau qui bouge", () => {
    const posed = new BufferGeometry();
    posed.setAttribute("position", floats(0, 0, 0.1));
    posed.setAttribute("_ancre", words(4, 0, 1, 2, 0));
    posed.setAttribute("_part", words(4, 32768, 32767, 0, 0));
    const held = perch(posed, mold(sheet(), [shift(0, 0, 0, 1)]));
    const { array } = held.attributes["position"]!;
    expect(array[0]).toBeCloseTo(0.5, 3);
    expect(array[1]).toBeCloseTo(0, 3);
    expect(array[2]).toBeCloseTo(0.6, 3);
  });
});
