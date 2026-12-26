import type { Blueprint, Hall } from "./blueprint";
import { readBlueprint } from "./read";
import { SAMPLES } from "./samples";
import { GUSTAVE } from "./sample-small";
import { MOST_THINGS } from "./settle-thing";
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
      things: [{ piece: "vase", x: 3, z: 3, y: 0.8, turn: 57 }],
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

  it("garde les mécanismes et leurs fils, à 40 et 80 près", () => {
    const plate = { kind: "plate", x: 9, z: 9 };
    const door = { kind: "door", x: 4, z: 6, to: "s" };
    const full = {
      ...PLAN,
      things: [{ piece: "lanterne", x: 3, z: 3, y: 2, circuit: 3 }],
      gadgets: [
        { ...plate, id: 4 },
        { ...door, id: 2 },
        {
          ...{ id: 9, kind: "portal", x: 9, z: 12, level: 1, to: "e" },
          end: { x: 12, z: 12, to: "w" },
        },
      ],
      wires: [
        { from: 4, to: 2 },
        { from: 4, lamps: 3 },
      ],
    };
    expect(readBlueprint(again(full))).toEqual(full);
    const many = (count: number) =>
      Array.from({ length: count }, (_, k) => ({ ...plate, id: k + 1 }));
    expect(readBlueprint({ ...PLAN, gadgets: many(40) })).not.toBeNull();
    for (const more of [
      { gadgets: many(41) },
      { gadgets: [{ ...plate, id: 1.5 }] },
      { gadgets: [{ ...plate, id: -1 }] },
      { gadgets: [plate] },
      { gadgets: [1, 1].map((id) => ({ ...plate, id })) },
      { gadgets: [{ ...plate, id: 1, x: "9" }] },
      { gadgets: [{ ...door, id: 1, to: "haut" }] },
      { gadgets: [{ ...plate, id: 1, kind: "spring" }] },
      { ...full, wires: Array(81).fill(full.wires[0]) },
      { ...full, wires: [{ from: "4", to: 2 }] },
      { gadgets: {} },
    ]) {
      expect(readBlueprint({ ...PLAN, ...more })).toBeNull();
    }
  });

  it("écarte un mécanisme inconnu et les fils qui ne mènent à rien", () => {
    const plate = { id: 1, kind: "plate", x: 9, z: 9 };
    const door = { id: 2, kind: "door", x: 4, z: 6, to: "s" };
    const read = readBlueprint({
      ...PLAN,
      gadgets: [plate, door, { ...plate, id: 3, kind: "catapulte" }],
      wires: [
        { from: 1, to: 2 },
        // (vers rien, d'un inconnu, à l'envers, en double, vers des lampes absentes)
        ...[
          { from: 1, to: 8 },
          { from: 3, to: 2 },
          { from: 2, to: 1 },
          { from: 1, to: 1 },
        ],
        ...[
          { from: 1, to: 2 },
          { from: 1, lamps: 2 },
          { from: 1, lamps: 7 },
          { from: 1, sound: "cloche" },
        ],
      ],
    });
    expect(read!.gadgets).toEqual([plate, door]);
    expect(read!.wires).toEqual([{ from: 1, to: 2 }]);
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
      { ...PLAN, things: many(MOST_THINGS + 1, { ...spot, piece: "tonneau" }) },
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
  });

  it("ne garde aucun lien avec ce qu'elle a lu", () => {
    const from = again(GUSTAVE) as { halls: { x: number }[] };
    const read = readBlueprint(from)!;
    from.halls[0]!.x = 50;
    expect(read.halls[0]!.x).toBe(4);
  });
});
