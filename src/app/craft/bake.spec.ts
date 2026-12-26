import type { Block } from "../sim/room";
import { STRIDE, type Samples, bounce, cacheOf, direct } from "./bake";
import type { Lamp } from "./lamps";
import { Tracer } from "./tracer";

const SUN = [0.5, 0.7, 0.5] as const;
const box = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "wall", min, max },
});
const lamp = (more: Partial<Lamp>): Lamp => ({
  ...{ x: 2.5, y: 2.4, z: 2.5, color: [1, 0.6, 0.3] },
  ...{ power: 2, reach: 9, circuit: 0, ...more },
});

/** Deux pièces fermées côte à côte, séparées par un mur, et un terrain plat à l'est */
const ROOMS = [
  box([-20, -0.4, -20], [40, 0, 30]),
  box([-0.35, 3, -0.35], [10.35, 3.4, 5.35]),
  box([-0.35, 0, -0.35], [0, 3, 5.35]),
  box([4.85, 0, 0], [5.15, 3, 5]),
  box([10, 0, -0.35], [10.35, 3, 5.35]),
  box([0, 0, -0.35], [10, 3, 0]),
  box([0, 0, 5], [10, 3, 5.35]),
];

const floor = (...points: (readonly [number, number])[]): Samples => ({
  count: points.length,
  places: Float32Array.from(points.flatMap(([x, z]) => [x, 0.03, z])),
  normals: Float32Array.from(points.flatMap(() => [0, 1, 0])),
  coarse: new Uint8Array(points.length),
});

function light(samples: Samples, lamps: readonly Lamp[], blocks = ROOMS) {
  const tracer = new Tracer(blocks);
  const first = direct(samples, tracer, lamps, SUN, 0, samples.count);
  const cache = cacheOf(samples, first);
  const last = bounce(samples, tracer, cache, first, 0, samples.count);
  return (i: number) => ({
    sky: last[STRIDE * i]!,
    circuits: [...last.subarray(STRIDE * i + 1, STRIDE * i + 5)],
    tone: [...last.subarray(STRIDE * i + 5, STRIDE * i + 8)],
  });
}

describe("la lumière calculée sur l'appareil", () => {
  it("n'éclaire que la pièce de la lampe, jamais à travers un mur", () => {
    const at = light(floor([2.5, 2.5], [4.5, 2.5], [5.5, 2.5], [9, 2.5]), [
      lamp({}),
    ]);
    expect(at(0).circuits[0]).toBeGreaterThan(0.5);
    expect(at(1).circuits[0]).toBeGreaterThan(0.1);
    expect(at(1).circuits[0]).toBeLessThan(at(0).circuits[0]!);
    expect(at(2).circuits[0]).toBe(0);
    expect(at(3).circuits[0]).toBe(0);
  });

  it("éclaire aussi un point posé sur la flamme", () => {
    const at = light(floor([2.5, 2.5]), [lamp({ y: 0.03 })]);
    expect(at(0).circuits[0]).toBeGreaterThan(0);
  });

  it("garde les circuits séparés, pour les éteindre un par un", () => {
    const at = light(floor([2.5, 2.5], [7.5, 2.5]), [
      lamp({ circuit: 1 }),
      lamp({ x: 7.5, circuit: 3 }),
    ]);
    const [lit] = at(0).circuits.slice(1);
    expect(lit).toBeGreaterThan(0.5);
    expect(at(0).circuits).toEqual([0, lit, 0, 0]);
    expect(at(1).circuits.slice(0, 3)).toEqual([0, 0, 0]);
    expect(at(1).circuits[3]).toBeCloseTo(lit!, 1);
  });

  it("voit tout le ciel dehors, et rien au fond d'une pièce fermée", () => {
    const at = light(floor([25, 2.5], [2.5, 2.5]), []);
    expect(at(0).sky).toBeCloseTo(1);
    expect(at(1).sky).toBe(0);
  });

  it("laisse entrer un peu de ciel par une porte, de moins en moins loin", () => {
    const open = [
      ...ROOMS.filter(({ max }) => max[0] !== 10.35 || max[1] === 3.4),
      box([10, 0, -0.35], [10.35, 3, 1.5]),
      box([10, 0, 3.5], [10.35, 3, 5.35]),
    ];
    const at = light(floor([9.4, 2.5], [6, 2.5], [2.5, 2.5]), [], open);
    expect(at(0).sky).toBeGreaterThan(at(1).sky);
    expect(at(1).sky).toBeGreaterThan(0);
    expect(at(2).sky).toBe(0);
  });

  it("donne le même résultat en une fois ou par morceaux", () => {
    const samples = floor([2.5, 2.5], [4, 1], [7, 3], [12, 2]);
    const tracer = new Tracer(ROOMS);
    const lamps = [lamp({}), lamp({ x: 7, circuit: 1 })];
    const whole = direct(samples, tracer, lamps, SUN, 0, 4);
    const parts = [
      ...direct(samples, tracer, lamps, SUN, 0, 1),
      ...direct(samples, tracer, lamps, SUN, 1, 4),
    ];
    expect([...whole]).toEqual(parts);
  });
});
