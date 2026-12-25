import { type Blueprint, type Hall, STOREY, type Thing } from "./blueprint";
import { Lattice } from "./lattice";
import { OBJECTS } from "./objects";
import type { Ray } from "./pick";
import { GUSTAVE } from "./sample-small";
import {
  addThing,
  moveThing,
  removeThing,
  ridersOf,
  swapThing,
  thingAt,
  topAt,
} from "./things";

const room: Hall = {
  ...{ x: 10, z: 10, w: 8, d: 6, dress: "saloon" },
  walls: { s: "door", n: "wall", e: "wall", w: "wall" },
};
const bottle = (x: number, z: number, y = 1.16) => ({
  ...{ kind: "bottle" as const, x, y: y + 0.15, z },
  size: [0.1, 0.3, 0.2] as const,
});
/** Un comptoir, son chat sur un registre, une bouteille ; et ce qui n'est pas dessus */
const things: readonly Thing[] = [
  { piece: "comptoir", x: 14, z: 13 },
  { piece: "registre-hotel", x: 13, z: 13, y: 1.16 },
  { piece: "chat", x: 13.4, z: 13, y: 1.26, turn: 30 },
  { piece: "lanterne", x: 14, z: 13, y: 2.6 },
  { piece: "crachoir", x: 14, z: 12.9 },
  { piece: "bougie", x: 17, z: 13, y: 1.16 },
];
const plan: Blueprint = {
  ...{ version: 1, name: "essai", halls: [room], things },
  ...{ ground: { x: 0, z: 0, w: 30, d: 30 }, spawns: [], arms: [] },
  props: [bottle(15, 13), bottle(15, 13, 0), bottle(17, 13)],
};
const pieces = ({ things = [] }: Blueprint) => things.map((one) => one.piece);

describe("ce qui est posé sur un meuble", () => {
  it("se trouve de proche en proche, objets et bouteilles", () => {
    expect(ridersOf(plan, 0)).toEqual({ things: [1, 2], props: [0] });
    expect(ridersOf(plan, 1)).toEqual({ things: [2], props: [] });
    expect(ridersOf(plan, 3)).toEqual({ things: [], props: [] });
    // Le chat de Gustave dort sur le comptoir, 8 cm trop haut
    const { things: some = [] } = GUSTAVE;
    const bar = some.findIndex(({ piece }) => piece === "comptoir");
    const on = ridersOf(GUSTAVE, bar).things.map((at) => some[at]!.piece);
    expect(on).toEqual(["chat"]);
  });

  it("le suit quand on le déplace", () => {
    const next = moveThing(plan, 0, { ...things[0]!, x: 13, z: 12, y: 0.1 });
    expect(next.things![1]).toMatchObject({ x: 12, z: 12, y: 1.26 });
    expect(next.things![2]).toMatchObject({ x: 12.4, z: 12, y: 1.36 });
    expect(next.things!.slice(3)).toEqual(things.slice(3));
    expect(next.props![0]).toMatchObject({ x: 14, z: 12, y: 1.41 });
    expect(next.props!.slice(1)).toEqual(plan.props!.slice(1));
    expect(pieces(next)).toEqual(pieces(plan));
  });

  it("tourne avec lui, et change d'étage avec lui", () => {
    const next = moveThing(plan, 0, { ...things[0]!, turn: 90, level: 1 });
    // (90° envoient le nord à l'ouest : l'ouest va au sud)
    expect(next.things![1]).toMatchObject({ x: 14, z: 14, turn: 90, level: 1 });
    expect(next.things![2]).toMatchObject({ x: 14, z: 13.6, turn: 120 });
    const { x, y, z, size, turn } = next.props![0]!;
    expect([x, y, z]).toEqual([14, 5.11, 12]);
    expect(size).toEqual([0.2, 0.3, 0.1]);
    expect(turn).toBeCloseTo(Math.PI / 2);
    // Un tour complet ramène tout
    let back = plan;
    for (const angle of [90, 180, 270, 0]) {
      back = moveThing(back, 0, { ...things[0]!, turn: angle });
    }
    expect(back.things).toMatchObject(
      things.map(({ piece, x, z }) => ({ piece, x, z })),
    );
    expect(back.props![0]!.size).toEqual(plan.props![0]!.size);
  });

  it("garde le circuit d'une lampe", () => {
    const lit = {
      ...plan,
      things: [
        { piece: "lanterne", x: 12, z: 12, y: 2.6, circuit: 2 as const },
      ],
    };
    const to = { piece: "lanterne", x: 13, z: 12, y: 2.6 };
    expect(moveThing(lit, 0, to).things).toEqual([{ ...to, circuit: 2 }]);
  });

  it("s'en va avec lui", () => {
    const next = removeThing(plan, 0);
    expect(pieces(next)).toEqual(["lanterne", "crachoir", "bougie"]);
    expect(next.props).toEqual(plan.props!.slice(1));
    expect(pieces(removeThing(plan, 1))).not.toContain("chat");
  });

  it("change de hauteur avec le meuble qui le remplace, ou tombe à côté", () => {
    const at = { x: 14, z: 13 };
    // (le piano a son dos à l'est : à 90°, il est au nord, comme celui du comptoir)
    const candle = { piece: "bougie", x: 14.3, z: 13, y: 1.16 };
    const lit = { ...plan, things: [things[0]!, candle] };
    const taller = moveThing(lit, 0, { piece: "piano", ...at, turn: 90 });
    expect(taller.things![1]).toMatchObject({ x: 14.3, z: 13, y: 1.3 });
    // Un tonneau est bien plus court : le registre tombe, et le chat qui dort dessus
    const short = moveThing(plan, 0, { piece: "tonneau", ...at });
    expect(short.things![1]!.y ?? 0).toBe(0);
    expect(short.things![2]!.y ?? 0).toBe(0);
    expect(short.props![0]!.y).toBeCloseTo(0.15, 3);
  });

  it("garde le rang de tous les objets, quoi qu'on mette à la place", () => {
    // (ce qui est dessus peut être avant lui dans la liste)
    const mixed = { ...plan, things: [...things.slice(1), things[0]!] };
    for (const { id } of OBJECTS) {
      const next = moveThing(mixed, 5, { piece: id, x: 15, z: 12, turn: 90 });
      expect(pieces(next)).toEqual([...pieces(mixed).slice(0, 5), id]);
      expect(next.props).toHaveLength(plan.props!.length);
      const { things: all = [], props = [] } = next;
      const low = [...all.map(({ y = 0 }) => y), ...props.map(({ y }) => y)];
      expect(low.filter((y) => !Number.isFinite(y) || y < 0)).toEqual([]);
    }
  });
});

describe("ajouter et remplacer", () => {
  it("ajoute à la fin, et choisit ce qu'on vient de poser", () => {
    const { plan: next, picked } = addThing(plan, { piece: "sac", x: 1, z: 1 });
    expect(picked).toEqual({ kind: "thing", at: things.length });
    expect(next.things!.at(-1)!.piece).toBe("sac");
    expect(addThing({ ...plan, things: undefined }, things[0]!).picked.at).toBe(
      0,
    );
  });

  it("remplace un meuble au même endroit, dos au même mur", () => {
    const sofa = {
      ...plan,
      things: [{ piece: "canape", x: 17.425, z: 13, turn: 270 }],
    };
    const lattice = new Lattice(sofa);
    const swapped = swapThing(sofa, lattice, 0, "armoire");
    // (l'armoire a son dos à l'ouest)
    expect(swapped).toMatchObject({ refused: null, thing: { turn: 180 } });
    expect(swapped.thing.x).toBeCloseTo(17.825 - 0.28, 3);
    expect(Math.abs(swapped.thing.z - 13)).toBeLessThan(0.05);
    // Au milieu de la pièce, il y reste
    const table = {
      ...plan,
      things: [{ piece: "table-jeu", x: 13.7, z: 13.2 }],
    };
    const round = swapThing(table, new Lattice(table), 0, "table-tonneau");
    expect(round).toMatchObject({ refused: null, thing: { x: 13.7, z: 13.2 } });
  });
});

describe("toucher un objet", () => {
  /** Un regard penché de 45° vers le nord, qui passe par ce point */
  const north = (x: number, y: number, z: number): Ray => ({
    from: [x, y + 20, z + 20],
    way: [0, -Math.SQRT1_2, -Math.SQRT1_2],
  });
  const table: Blueprint = {
    ...plan,
    things: [
      { piece: "table-jeu", x: 14, z: 13 },
      { piece: "bougie", x: 14, z: 13.1, y: 0.9 },
      { piece: "tonneau", x: 14, z: 13, level: 1 },
      { piece: "sac", x: 11, z: 12, turn: 45 },
    ],
  };

  it("prend la bougie avant la table", () => {
    expect(thingAt(table, north(14, 1, 13.1), 0)).toBe(1);
    expect(thingAt(table, north(13.5, 0.9, 13), 0)).toBe(0);
    expect(thingAt(table, north(11, 0.2, 12), 0)).toBe(3);
    expect(thingAt(table, north(12.4, 0, 12), 0)).toBeNull();
    expect(thingAt(table, north(14, STOREY + 0.5, 13), 1)).toBe(2);
  });

  it("dit où le doigt touche le dessus d'un meuble", () => {
    const spot = topAt(table, north(13.7, 0.9, 13.2), 0)!;
    expect([spot.x, spot.z]).toEqual([
      ...[expect.closeTo(13.7, 5), expect.closeTo(13.2, 5)],
    ]);
    expect(topAt(table, north(12, 0.9, 13.2), 0)).toBeNull();
  });
});
