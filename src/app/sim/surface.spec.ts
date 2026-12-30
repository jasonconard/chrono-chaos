import { UP, type Vec, carry } from "./surface";

const close = (a: Vec, b: Vec) => {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
  expect(a.z).toBeCloseTo(b.z, 6);
};
const SIDES: readonly Vec[] = [
  UP,
  { x: 0, y: -1, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 0, z: -1 },
];

describe("tenir droite sur une surface", () => {
  it("met sa tête du côté où la surface regarde", () => {
    SIDES.forEach((n) => close(carry(n, UP), n));
  });

  it("revient d'où l'on vient", () => {
    const v = { x: 0.3, y: -1.2, z: 2 };
    SIDES.forEach((n) => close(carry(n, carry(n, v), true), v));
  });
});
