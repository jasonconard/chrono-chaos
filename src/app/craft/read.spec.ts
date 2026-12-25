import type { Blueprint, Hall } from "./blueprint";
import { readBlueprint } from "./read";
import { SAMPLES } from "./samples";
import { GUSTAVE } from "./sample-small";
import { setFinish } from "./tune";

const again = (value: unknown): unknown => JSON.parse(JSON.stringify(value));
const hall: Hall = { x: 2, z: 2, w: 4, d: 4, dress: "saloon" };
const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Bar", spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
  halls: [hall],
};
/** La même carte, avec une salle changée */
const withHall = (change: object) => ({
  ...PLAN,
  halls: [{ ...hall, ...change }],
});

describe("lire une carte enregistrée", () => {
  it("rend les cartes d'essai telles quelles", () => {
    for (const sample of Object.values<Blueprint>(SAMPLES)) {
      expect(readBlueprint(again(sample))).toEqual(sample);
    }
  });

  it("garde les finitions, les objets à casser et une carte sans terrain", () => {
    const outcome = setFinish(PLAN, 0, "walls", "brick");
    const full = {
      ...("plan" in outcome ? outcome.plan : PLAN),
      ground: undefined,
      props: [
        ...[{ kind: "vase", x: 3, y: 1, z: 3, size: [0.2, 0.4, 0.2], turn: 1 }],
      ],
    };
    expect(readBlueprint(again(full))).toEqual(full);
  });

  it("garde les points de jeu et l'ambiance", () => {
    const full: Blueprint = {
      ...PLAN,
      areas: [
        { x: 3, z: 3, rank: 2 },
        { x: 8, z: 3, rank: 0 },
      ],
      bases: [{ x: 1.25, z: 9, camp: 1 }],
      gates: [{ x: 9, z: 9, level: 1 }],
      mood: { hour: "night", weather: "rain", tune: "none", arms: "castle" },
    };
    expect(readBlueprint(again(full))).toEqual(full);
    const odd = { ...full, mood: { hour: "midi", air: 3, gravity: "low" } };
    expect(readBlueprint(again(odd))!.mood).toEqual({ gravity: "low" });
    expect(readBlueprint({ ...PLAN, mood: "nuit" })).toEqual(PLAN);
  });

  it("refuse deux zones de même lettre, ou deux bases du même camp", () => {
    const spot = { x: 3, z: 3 };
    for (const more of [
      { areas: [0, 1, 1].map((rank) => ({ ...spot, rank })) },
      { areas: [{ ...spot, rank: 3 }] },
      { bases: [1, 1].map((camp) => ({ ...spot, camp })) },
      { gates: Array(9).fill(spot) },
    ]) {
      expect(readBlueprint({ ...PLAN, ...more })).toBeNull();
    }
  });

  it("refuse ce qui n'est pas une carte", () => {
    for (const value of [
      ...[null, undefined, {}, [], 3, "carte", { ...PLAN, version: 2 }],
      ...[
        { ...PLAN, halls: null },
        { ...PLAN, halls: [null] },
      ],
      ...[
        { ...PLAN, spawns: undefined },
        { ...PLAN, arms: {} },
      ],
    ]) {
      expect(readBlueprint(value)).toBeNull();
    }
  });

  it("refuse ce qui sort des limites", () => {
    const row = Array.from({ length: 201 }, (_, k) => ({
      ...{ ...hall, w: 2, d: 2 },
      ...{ x: 2 * (k % 40), z: 2 * Math.floor(k / 40) },
    }));
    const many = (count: number, one: object) => Array(count).fill(one);
    const spot = { x: 3, z: 3 };
    for (const value of [
      { ...PLAN, halls: row },
      ...[
        { ...PLAN, name: "" },
        { ...PLAN, name: "x".repeat(25) },
      ],
      ...[withHall({ x: 1.5 }), withHall({ x: NaN }), withHall({ x: "2" })],
      ...[withHall({ x: -1 }), withHall({ x: 78 }), withHall({ w: 1 })],
      ...[withHall({ level: 4 }), withHall({ level: 3, tall: 2 })],
      ...[withHall({ top: "dôme" }), withHall({ walls: { s: "trou" } })],
      withHall({ walls: { s: [{ at: 0.5, kind: "door" }] } }),
      { ...PLAN, ground: { x: 0, z: 0, w: 81, d: 20 } },
      { ...PLAN, spawns: many(61, spot) },
      { ...PLAN, arms: many(61, { ...spot, slot: 2 }) },
      { ...PLAN, arms: [{ ...spot, slot: 1 }] },
      { ...PLAN, kits: many(61, { ...spot, gives: "health" }) },
      { ...PLAN, kits: [{ ...spot, gives: "or" }] },
      { ...PLAN, spawns: [{ x: Infinity, z: 3 }] },
      { ...PLAN, things: many(2001, { ...spot, piece: "tonneau" }) },
      { ...PLAN, things: [{ x: 90, z: 3, piece: "tonneau" }] },
      { ...PLAN, flights: many(61, { ...spot, to: "n" }) },
      { ...PLAN, flights: [{ ...spot, to: "n", level: 3 }] },
      { ...PLAN, flights: [{ ...spot, to: "haut" }] },
    ]) {
      expect(readBlueprint(value)).toBeNull();
    }
    expect(readBlueprint({ ...PLAN, halls: row.slice(1) })).not.toBeNull();
  });

  it("refuse deux salles au même endroit, pas l'une sur l'autre", () => {
    const two = (more: object) =>
      readBlueprint({ ...PLAN, halls: [hall, { ...hall, x: 4, ...more }] });
    expect(two({})).toBeNull();
    expect(two({ level: 1 })).not.toBeNull();
    expect(
      readBlueprint({
        ...PLAN,
        halls: [
          { ...hall, tall: 2 },
          { ...hall, level: 1 },
        ],
      }),
    ).toBeNull();
  });

  it("retire ce qu'elle ne connaît pas, sans refuser la carte", () => {
    const read = readBlueprint({
      ...PLAN,
      secret: 1,
      halls: [
        {
          ...hall,
          dress: "constructor",
          finish: { walls: "or", floor: "tile" },
        },
      ],
      things: [
        { piece: "licorne", x: 3, z: 3 },
        { piece: "tonneau", x: 4, z: 4, secret: 1 },
      ],
      signs: [
        ...[{ image: "?", x: 3, z: 3, y: 1, to: "s", wide: 1, high: 1 }],
        ...[{ image: "bar", x: 3, z: 1.8, y: 1, to: "n", wide: 1, high: 1 }],
      ],
      props: [{ kind: "lune", x: 3, y: 1, z: 3, size: [1, 1, 1] }],
    });
    expect(read).not.toHaveProperty("secret");
    expect(read!.halls[0]).toEqual({ ...hall, finish: { floor: "tile" } });
    expect(read!.things).toEqual([{ piece: "tonneau", x: 4, z: 4 }]);
    expect(read!.things![0]).not.toHaveProperty("secret");
    expect(read!.signs?.map(({ image }) => image)).toEqual(["bar"]);
    expect(read!.props).toEqual([]);
  });

  it("ne garde aucun lien avec ce qu'elle a lu", () => {
    const from = again(GUSTAVE) as { halls: { x: number }[] };
    const read = readBlueprint(from)!;
    from.halls[0]!.x = 50;
    expect(read.halls[0]!.x).toBe(4);
  });
});
