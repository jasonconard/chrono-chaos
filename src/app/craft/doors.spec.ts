import { STRIDE, type Samples } from "./bake";
import { type Doorway, HINGE, leavesOf, lightAround } from "./doors";

/** Des points de lumière, chacun avec sa part de ciel */
function samplesAt(points: readonly (readonly [number, number, number])[]) {
  const samples: Samples = {
    count: points.length,
    places: Float32Array.from(points.flat()),
    normals: new Float32Array(3 * points.length),
    coarse: new Uint8Array(points.length),
  };
  return samples;
}
const lightOf = (...skies: readonly number[]) => {
  const light = new Float32Array(STRIDE * skies.length);
  skies.forEach((sky, k) => light.set([sky, 2 * sky], STRIDE * k));
  return light;
};
const door: Doorway = { x: 4, y: 0, z: 4, along: "x" };

describe("les battants", () => {
  it("ferment le passage à deux, chacun sur son montant", () => {
    expect(leavesOf("x", 3, 4)).toEqual([
      { x: 4 - HINGE, z: 4, turn: 0 },
      { x: 4 + HINGE, z: 4, turn: 180 },
    ]);
    // (tourné comme un objet : à 90°, ce qui allait vers l'est va vers le nord)
    expect(leavesOf("z", 3, 4)).toEqual([
      { x: 3, z: 5 + HINGE, turn: 90 },
      { x: 3, z: 5 - HINGE, turn: 270 },
    ]);
  });

  it("prennent la lumière des murs d'à côté, des deux côtés", () => {
    const samples = samplesAt([
      ...([
        [4, 1, 3.5],
        [4, 1, 4.5],
        [12, 1, 4],
        [4, 5, 4],
      ] as const),
    ]);
    const light = lightAround([door], samples, lightOf(1, 0, 0.9, 0.9));
    expect(light).toHaveLength(STRIDE);
    expect(light[0]).toBeCloseTo(0.5);
    expect(light[1]).toBeCloseTo(1);
  });

  it("prennent celle du point le plus proche s'il n'y a rien autour", () => {
    const samples = samplesAt([
      [9, 1, 4],
      [20, 1, 4],
    ]);
    const other = { ...door, x: 18 };
    const light = lightAround([door, other], samples, lightOf(0.25, 0.75));
    expect([light[0], light[STRIDE]]).toEqual([0.25, 0.75]);
  });
});
