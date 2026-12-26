import type { Blueprint, Gadget, Hall, Thing, Wire } from "./blueprint";
import { Lattice } from "./lattice";
import { RESSORTS } from "./sample-works";
import {
  type Target,
  isLinked,
  lampGroups,
  lampsWith,
  link,
  servedBy,
  tidied,
} from "./wires";

const room = (x: number, z: number, more: Partial<Hall> = {}): Hall => ({
  ...{ x, z, w: 6, d: 6, dress: "saloon" },
  ...more,
});
const lamp = (x: number, z: number, more: Partial<Thing> = {}): Thing => ({
  ...{ piece: "lanterne", x, z, y: 2.6 },
  ...more,
});
const button = (id: number): Gadget => ({
  ...{ id, kind: "button", x: 3 + id, z: 2.175, to: "s" },
});
/** Trois salles de deux lampes, deux lampes dehors, cinq boutons et une porte */
const MAP: Blueprint = {
  ...{ version: 1, name: "essai", spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 30 },
  halls: [room(2, 2), room(10, 2), room(18, 2, { top: "terrace" })],
  things: [
    ...[2, 10, 18].flatMap((x) => [lamp(x + 2, 4), lamp(x + 4, 6)]),
    ...[lamp(5, 20), lamp(9, 20)],
    { piece: "tonneau", x: 3, z: 7 },
  ],
  gadgets: [
    ...[1, 2, 3, 4, 5].map(button),
    { id: 6, kind: "door", x: 5, z: 8, to: "s" },
  ],
};
const linked = (plan: Blueprint, from: number, to: Target): Blueprint => {
  const done = link(plan, new Lattice(plan), from, to);
  if ("refused" in done) {
    throw new Error(done.refused);
  }
  return done.plan;
};
const circuits = ({ things }: Blueprint) =>
  things!.map(({ circuit = 0 }) => circuit);
const clean = (before: Blueprint, after: Blueprint) =>
  tidied(before, after, () => new Lattice(after));

describe("tirer un fil", () => {
  it("relie un bouton à une porte, et le retire la seconde fois", () => {
    const one = linked(MAP, 1, { gadget: 6 });
    expect(one.wires).toEqual([{ from: 1, to: 6 }]);
    expect(isLinked(one, new Lattice(one), 1, { gadget: 6 })).toBe(true);
    expect(isLinked(one, new Lattice(one), 2, { gadget: 6 })).toBe(false);
    expect(linked(one, 1, { gadget: 6 }).wires).toEqual([]);
  });

  it("commande toutes les lampes de la salle ; dehors, celle-là seule", () => {
    const lattice = new Lattice(MAP);
    expect(lampsWith(MAP, lattice, 1)).toEqual([0, 1]);
    expect(lampsWith(MAP, lattice, 6)).toEqual([6]);
    expect(lampGroups(MAP, lattice)).toEqual([
      ...[[0, 1], [2, 3], [4, 5], [6], [7]],
    ]);
    const one = linked(MAP, 1, { lamp: 1 });
    expect(one.wires).toEqual([{ from: 1, lamps: 1 }]);
    expect(circuits(one)).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 0]);
    const two = linked(one, 1, { lamp: 7 });
    expect(circuits(two)).toEqual([1, 1, 0, 0, 0, 0, 0, 2, 0]);
    expect(servedBy(two, 1)).toMatchObject({ gadgets: [], lamps: 3 });
  });

  it("s'ajoute au circuit de la salle, puis rend les lampes au dernier fil", () => {
    const one = linked(MAP, 1, { lamp: 0 });
    const two = linked(one, 2, { lamp: 1 });
    expect(two.wires).toEqual([
      { from: 1, lamps: 1 },
      { from: 2, lamps: 1 },
    ]);
    const less = linked(two, 1, { lamp: 0 });
    expect(circuits(less).slice(0, 2)).toEqual([1, 1]);
    const none = linked(less, 2, { lamp: 0 });
    expect(none.wires).toEqual([]);
    expect(circuits(none).every((circuit) => circuit === 0)).toBe(true);
  });

  it("n'a que trois circuits, et quatre-vingts fils", () => {
    let map = MAP;
    [0, 2, 4].forEach((at, k) => (map = linked(map, k + 1, { lamp: at })));
    const lattice = new Lattice(map);
    expect(link(map, lattice, 4, { lamp: 6 })).toEqual({ refused: "circuits" });
    // (celles d'une salle déjà commandée, si)
    expect(link(map, lattice, 4, { lamp: 0 })).toHaveProperty("plan");
    // (neuf boutons, dix portes, et tous les fils des huit premiers)
    const full: Blueprint = {
      ...MAP,
      gadgets: [
        ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(button),
        ...Array.from({ length: 10 }, (_, k): Gadget => ({
          ...{ id: 11 + k, kind: "door", x: 5, z: 8, to: "s" },
        })),
      ],
      wires: Array.from({ length: 80 }, (_, k): Wire => ({
        ...{ from: 1 + Math.floor(k / 10), to: 11 + (k % 10) },
      })),
    };
    expect(link(full, new Lattice(full), 9, { gadget: 11 })).toEqual({
      refused: "wires",
    });
  });

  it("met les lampes d'une terrasse à part de la salle dessous", () => {
    const roof = {
      ...MAP,
      things: [...MAP.things!, lamp(20, 5, { level: 1 })],
    };
    expect(lampsWith(roof, new Lattice(roof), 4)).toEqual([4, 5]);
    expect(lampsWith(roof, new Lattice(roof), 9)).toEqual([9]);
  });
});

describe("garder les fils en ordre", () => {
  it("rend la même carte quand il n'y a rien à ranger", () => {
    expect(clean(RESSORTS, RESSORTS)).toBe(RESSORTS);
    const moved = { ...RESSORTS, spawns: [] };
    expect(clean(RESSORTS, moved)).toBe(moved);
    expect(clean(MAP, { ...MAP, name: "b" }).name).toBe("b");
  });

  it("retire un fil dont un bout n'est plus là", () => {
    const map = linked(linked(MAP, 1, { gadget: 6 }), 2, { lamp: 0 });
    const less = { ...map, gadgets: map.gadgets!.filter(({ id }) => id !== 1) };
    expect(clean(map, less).wires).toEqual([{ from: 2, lamps: 1 }]);
    // Sans ses lampes, le circuit se libère
    const dark = { ...map, things: map.things!.slice(2) };
    expect(clean(map, dark).wires).toEqual([{ from: 1, to: 6 }]);
    // Sans son bouton, les lampes restent allumées
    const alone = {
      ...map,
      gadgets: map.gadgets!.filter(({ id }) => id !== 2),
    };
    expect(circuits(clean(map, alone)).some((circuit) => circuit)).toBe(false);
  });

  it("donne à une lampe de plus le circuit de sa salle", () => {
    const map = linked(MAP, 1, { lamp: 0 });
    const more = (one: Thing) =>
      circuits(clean(map, { ...map, things: [...map.things!, one] })).at(-1);
    expect(more(lamp(6, 3))).toBe(1);
    expect(more(lamp(12, 3))).toBe(0);
    expect(more(lamp(3, 15))).toBe(0);
    // Une lampe commandée qu'on emmène ailleurs suit sa nouvelle salle
    const [first, ...rest] = map.things!;
    const away = { ...map, things: [{ ...first!, x: 13 }, ...rest] };
    expect(circuits(clean(map, away)).slice(0, 4)).toEqual([0, 1, 0, 0]);
    const out = { ...map, things: [{ ...first!, x: 13, z: 20 }, ...rest] };
    expect(circuits(clean(map, out)).slice(0, 2)).toEqual([1, 1]);
  });
});
