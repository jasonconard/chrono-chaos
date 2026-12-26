import type { Block } from "../sim/room";
import { AWAY, flywayOf } from "./flyway";

const solid = (...at: readonly number[]): Block => {
  const [x0, y0, z0, x1, y1, z1] = at as [
    ...[number, number, number],
    ...[number, number, number],
  ];
  return { min: [x0, y0, z0], max: [x1, y1, z1], look: "wall" };
};

/** Une chambre de 6 m de côté et de 3 m de haut, au milieu de l'arène */
const CHAMBER = [
  solid(-3.2, -0.2, -3.2, 3.2, 0, 3.2),
  solid(-3.2, 3, -3.2, 3.2, 3.2, 3.2),
  solid(-3.2, 0, -3.2, -3, 3, 3.2),
  solid(3, 0, -3.2, 3.2, 3, 3.2),
  solid(-3.2, 0, -3.2, 3.2, 3, -3),
  solid(-3.2, 0, 3, 3.2, 3, 3.2),
];
const at = (x: number, y: number, z: number, turn = 0) => ({ x, y, z, turn });

describe("par où un oiseau s'envole", () => {
  it("en plein air, droit devant lui et loin", () => {
    const way = flywayOf(at(0, 1, 0, Math.PI / 2), []);
    expect(way.dx).toBeCloseTo(AWAY.out);
    expect(way.dz).toBeCloseTo(0);
    expect(way.up).toBeCloseTo(AWAY.up);
    expect(way.wide).toBeCloseTo(AWAY.wide);
  });

  it("dans une salle, sans traverser ni murs ni plafond", () => {
    for (const [x, z] of [
      [0, 0],
      [2.7, 2.7],
      [-2.8, 0],
    ] as const) {
      for (let turn = 0; turn < 6; turn++) {
        const way = flywayOf(at(x, 0, z, turn), CHAMBER);
        expect(way.up).toBeGreaterThan(0.5);
        expect(way.up).toBeLessThan(2.8);
        for (const [far, side] of [
          [way.dx, way.dz],
          [way.dx + way.wide, way.dz + way.wide],
          [way.dx - way.wide, way.dz - way.wide],
        ] as const) {
          expect(Math.abs(x + far)).toBeLessThan(3);
          expect(Math.abs(z + side)).toBeLessThan(3);
        }
      }
    }
  });

  it("dos au mur, il part de l'autre côté", () => {
    const wall = [solid(-20, 0, 1, 20, 20, 1.4)];
    const way = flywayOf(at(0, 0, 0.6), wall);
    expect(way.dz).toBeLessThanOrEqual(0.2);
    expect(Math.hypot(way.dx, way.dz)).toBeGreaterThan(5);
  });
});
