import { type Blueprint, type Hall, POINTS, type Place } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { Lattice } from "./lattice";
import {
  type PointChoice,
  addPoint,
  movePoint,
  removePoint,
  standing,
} from "./points";
import { SAMPLES } from "./samples";

const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });
const plan = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
  ...more,
});
const at = (x: number, z: number, level = 0) => ({ x, z, level });
const add = (from: Blueprint, choice: PointChoice, spot = at(10, 10)) =>
  addPoint(from, new Lattice(from), choice, spot);
/** Le même geste, quand il doit réussir */
const added = (from: Blueprint, choice: PointChoice, spot = at(10, 10)) => {
  const done = add(from, choice, spot);
  if ("refused" in done) {
    throw new Error(done.refused);
  }
  return done;
};
const AREA = { kind: "area" } as const;
const SPAWN = { kind: "spawn" } as const;

describe("poser un point de jeu", () => {
  it("le range au bon endroit, au quart de case, et le choisit", () => {
    const first = added(plan(), SPAWN, at(4.1, 6.9));
    expect(first.plan.spawns).toEqual([{ x: 4, z: 7 }]);
    expect(first.picked).toEqual({ kind: "spawn", at: 0 });
    const second = added(first.plan, SPAWN, at(12.38, 3));
    expect(second.plan.spawns[1]).toEqual({ x: 12.5, z: 3 });
    expect(second.picked).toEqual({ kind: "spawn", at: 1 });
    const arm = added(plan(), { kind: "arm", slot: 4 });
    expect(arm.plan.arms).toEqual([{ x: 10, z: 10, slot: 4 }]);
    const kit = added(plan(), { kind: "kit", gives: "armor" });
    expect(kit.plan.kits).toEqual([{ x: 10, z: 10, gives: "armor" }]);
    const gate = added(plan(), { kind: "gate" });
    expect(gate.plan.gates).toEqual([{ x: 10, z: 10 }]);
  });

  it("donne aux zones et aux bases la première place libre", () => {
    let one = plan();
    for (const x of [3, 10, 17]) {
      one = added(one, AREA, at(x, 10)).plan;
    }
    expect(one.areas!.map(({ rank }) => rank)).toEqual([0, 1, 2]);
    expect(add(one, AREA, at(10, 3))).toEqual({ refused: "most" });
    one = removePoint(one, { kind: "area", at: 1 });
    expect(one.areas!.map(({ rank }) => rank)).toEqual([0, 2]);
    const back = added(one, AREA, at(10, 3));
    expect(back.plan.areas!.map(({ rank }) => rank)).toEqual([0, 2, 1]);
    expect(back.picked).toEqual({ kind: "area", at: 2 });

    let two = plan();
    for (const x of [3, 17]) {
      two = added(two, { kind: "base" }, at(x, 10)).plan;
    }
    expect(two.bases!.map(({ camp }) => camp)).toEqual([0, 1]);
    expect(add(two, { kind: "base" })).toEqual({ refused: "most" });
  });

  it("refuse dehors, sur un escalier, et trop près du même", () => {
    const house = plan({
      halls: [room(2, 2, 10, 6, { top: "terrace" })],
      flights: [{ x: 4, z: 9, to: "e" }],
    });
    expect(add(house, SPAWN, at(25, 3))).toEqual({ refused: "outside" });
    expect(add(house, SPAWN, at(15, 3, 1))).toEqual({ refused: "outside" });
    expect(add(house, SPAWN, at(6, 10))).toEqual({ refused: "outside" });
    const one = added(house, SPAWN, at(15, 3)).plan;
    expect(add(one, SPAWN, at(15.3, 3.2))).toEqual({ refused: "taken" });
    expect(add(one, SPAWN, at(15.5, 3))).toHaveProperty("plan");
    // (une arme au même endroit ne gêne pas)
    expect(add(one, { kind: "arm", slot: 2 }, at(15, 3))).toHaveProperty(
      "plan",
    );
  });

  it("sort d'un meuble ou d'un mur, sans changer de salle", () => {
    const bar = plan({
      halls: [room(2, 2, 6, 6), room(8, 2, 6, 6)],
      things: [
        { piece: "table-jeu", x: 5, z: 5 },
        // (quatre comptoirs côte à côte : pas de place à moins d'un mètre)
        ...[14, 14.8, 15.6, 16.4].map((z) => ({ piece: "comptoir", x: 10, z })),
      ],
    });
    const lattice = new Lattice(bar);
    const free = standing(bar, lattice);
    const { spawns } = added(bar, SPAWN, at(5.4, 5)).plan;
    const [spot] = spawns;
    expect(free({ ...spot!, level: 0 })).toBe(true);
    expect(Math.hypot(spot!.x - 5.4, spot!.z - 5)).toBeLessThanOrEqual(1);
    expect(add(bar, SPAWN, at(10, 15.2))).toEqual({ refused: "taken" });
    // Contre le mur entre les deux salles : on reste du côté touché
    for (const [x, side] of [
      [7.95, 2],
      [8.05, 8],
    ] as const) {
      const [near] = added(bar, SPAWN, at(x, 3)).plan.spawns;
      expect(near!.x).toBeGreaterThan(side);
      expect(near!.x).toBeLessThan(side + 6);
      expect(free({ ...near!, level: 0 })).toBe(true);
    }
  });

  it("tient compte d'un objet ajouté ou retiré depuis", () => {
    const empty = plan();
    expect(added(empty, SPAWN).plan.spawns).toEqual([{ x: 10, z: 10 }]);
    const full = { ...empty, things: [{ piece: "tonneau", x: 10, z: 10 }] };
    expect(added(full, SPAWN).plan.spawns).not.toEqual([{ x: 10, z: 10 }]);
  });

  it("n'en laisse pas poser plus que prévu", () => {
    let one = plan();
    for (let k = 0; k < POINTS.gate.most; k++) {
      one = added(one, { kind: "gate" }, at(2 + 2 * k, 5)).plan;
    }
    expect(add(one, { kind: "gate" }, at(10, 12))).toEqual({
      refused: "most",
    });
  });
});

describe("déplacer et retirer un point de jeu", () => {
  const two = [at(3, 3), at(17, 17)].reduce(
    (from, spot) => added(from, AREA, spot).plan,
    plan(),
  );

  it("garde son rang et sa lettre", () => {
    const lattice = new Lattice(two);
    const pick = { kind: "area", at: 1 } as const;
    const done = movePoint(two, lattice, pick, at(12, 4.1));
    expect(done).toMatchObject({ picked: pick });
    const { areas } = (done as { plan: Blueprint }).plan;
    expect(areas).toEqual([
      { x: 3, z: 3, rank: 0 },
      { x: 12, z: 4, rank: 1 },
    ]);
    // (à peine déplacé, il ne se gêne pas lui-même)
    expect(movePoint(two, lattice, pick, at(17.25, 17))).toHaveProperty("plan");
    expect(movePoint(two, lattice, pick, at(3.2, 3))).toEqual({
      refused: "taken",
    });
    expect(movePoint(two, lattice, pick, at(30, 3))).toEqual({
      refused: "outside",
    });
  });

  it("ne retire que lui, et laisse le reste tranquille", () => {
    const left = removePoint(two, { kind: "area", at: 0 });
    expect(left.areas).toEqual([{ x: 17, z: 17, rank: 1 }]);
    expect(two.areas).toHaveLength(2);
    expect(removePoint(two, { kind: "hall", at: 0 })).toBe(two);
    expect(removePoint(two, { kind: "gate", at: 0 }).gates ?? []).toEqual([]);
  });
});

describe("les points dans l'arène", () => {
  const house = plan({
    halls: [room(2, 2, 10, 8, { top: "terrace" })],
    flights: [{ x: 3, z: 12, to: "e" }],
  });
  const place = (spot: Place, [dx, dz]: readonly [number, number]) => ({
    ...{ x: spot.x + dx, y: (spot.level ?? 0) * 3.8, z: spot.z + dz },
  });

  it("met les zones dans l'ordre des lettres, à l'étage aussi", () => {
    const full: Blueprint = {
      ...house,
      areas: [
        { x: 5, z: 5, level: 1, rank: 1 },
        { x: 15, z: 15, rank: 0 },
        { x: 5, z: 5, rank: 2 },
      ],
      bases: [
        { x: 18, z: 3, camp: 1 },
        { x: 3, z: 18, camp: 0 },
      ],
      gates: [{ x: 1, z: 1 }, at(6, 6, 1)],
    };
    const { areas, bases, hordes } = buildRoom(full);
    const shift = shiftOf(new Lattice(full));
    const [b, a, c] = full.areas!;
    expect(areas).toEqual([a!, b!, c!].map((one) => place(one, shift)));
    const [second, first] = full.bases!;
    expect(bases).toEqual([place(first!, shift), place(second!, shift)]);
    expect(hordes).toHaveLength(1);
    expect(hordes![0]).toMatchObject({ from: 1 });
    expect(hordes![0]!.spots).toEqual(
      full.gates!.map((one) => place(one, shift)),
    );
  });

  it("ne donne ni zones sans la première, ni une base seule", () => {
    const some = buildRoom({
      ...house,
      areas: [{ x: 5, z: 5, rank: 1 }],
      bases: [{ x: 5, z: 5, camp: 0 }],
      gates: [],
    });
    expect(some.areas).toBeUndefined();
    expect(some.bases).toBeUndefined();
    expect(some.hordes).toBeUndefined();
  });

  it("suit l'ambiance : on saute plus haut, et le sable se lève", () => {
    const usual = buildRoom(house);
    expect(usual).not.toHaveProperty("gravity");
    expect(usual).not.toHaveProperty("storms");
    const moon = buildRoom({ ...house, mood: { gravity: "low" } });
    expect(moon.gravity).toBeCloseTo(7, 0);
    // (d'un toit, un bot saute au sol)
    expect(moon.leap).toBeGreaterThan(3.8);
    const sand = buildRoom({ ...house, mood: { weather: "sand" } });
    expect(sand.storms).toBe(true);
    const rain = buildRoom({ ...house, mood: { weather: "rain" } });
    expect(rain.storms).toBeUndefined();
  });

  it("garde tout le monde dedans, même d'un toit et en apesanteur", () => {
    const { blocks } = buildRoom(house);
    const fences = blocks.filter(({ edge }) => edge === "fence");
    expect(fences).toHaveLength(4);
    // (quatre étages, un muret, et un saut de trois mètres)
    expect(Math.min(...fences.map(({ max }) => max[1]))).toBeGreaterThan(20);
    // Sans terrain, une chute dans le vide se termine
    expect(buildRoom(house).abyss).toBeUndefined();
    const cellar = room(0, 0, 8, 8, { level: -1, dress: "cellar" });
    const alone = buildRoom(plan({ ground: undefined, halls: [cellar] }));
    expect(alone.abyss).toBeLessThan(-3.8 - 1);
  });

  it("ne change rien aux cartes sans ces points", () => {
    for (const id of ["petite", "moyenne", "grande"] as const) {
      const { areas, bases, hordes } = buildRoom(SAMPLES[id]);
      expect([areas, bases, hordes]).toEqual([undefined, undefined, undefined]);
    }
  });
});
