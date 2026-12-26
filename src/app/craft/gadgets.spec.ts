import type {
  Blueprint,
  Gadget,
  GadgetKind,
  Hall,
  Place,
  Where,
} from "./blueprint";
import {
  type Tip,
  addGadget,
  moveGadget,
  removeGadget,
  troubleOf,
  tryGadget,
  turnGadget,
} from "./gadgets";
import { Lattice } from "./lattice";
import { RESSORTS } from "./sample-works";

const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });
const plan = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 30, d: 30 },
  ...more,
});
const at = (x: number, z: number, level = 0): Where => ({ x, z, level });
const add = (from: Blueprint, kind: GadgetKind, spot: Where) =>
  addGadget(from, new Lattice(from), kind, spot);
/** Le même geste, quand il doit réussir : la carte, et le mécanisme posé */
const added = (from: Blueprint, kind: GadgetKind, spot: Where) => {
  const done = add(from, kind, spot);
  if ("refused" in done) {
    throw new Error(done.refused);
  }
  return { plan: done.plan, one: done.plan.gadgets![done.picked.at]! };
};
const move = (from: Blueprint, rank: number, tip: Tip, spot: Where) =>
  moveGadget(from, new Lattice(from), rank, tip, spot);
const trouble = (from: Blueprint, gadget: Gadget) =>
  troubleOf(from, new Lattice(from), gadget);
const far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);

/** Une salle de 10 × 8, une terrasse dessus, une porte au sud */
const BAR = plan({
  halls: [
    room(4, 4, 10, 8, {
      top: "terrace",
      walls: { s: [{ at: 4, kind: "door" }] },
    }),
  ],
});

describe("accrocher un bouton ou une cible", () => {
  it("va au mur le plus proche, et regarde la salle", () => {
    const { one } = added(BAR, "button", at(7.1, 5));
    expect(one).toEqual({ id: 1, kind: "button", x: 7, z: 4.175, to: "s" });
    // (de l'autre côté du même mur, on est dehors)
    const { one: out } = added(BAR, "button", at(7, 3));
    expect(out).toMatchObject({ x: 7, z: 3.825, to: "n" });
    expect(added(BAR, "target", at(13.2, 7)).one).toMatchObject({
      ...{ x: 13.825, z: 7, to: "w" },
    });
  });

  it("part du mur lui-même, quand le doigt est dessus", () => {
    expect(added(BAR, "button", at(7, 4.05)).one.to).toBe("s");
    expect(added(BAR, "button", at(7, 3.95)).one.to).toBe("n");
  });

  it("refuse au milieu d'une salle, et ne se met pas dans une porte", () => {
    expect(add(BAR, "button", at(9, 8))).toEqual({ refused: "wall" });
    const { one } = added(BAR, "button", at(9, 11.4));
    expect(Math.abs(one.x - 9)).toBeGreaterThan(1);
    expect(one).toMatchObject({ z: 11.825, to: "n" });
  });

  it("refuse le vide : personne n'appuierait là", () => {
    const high = plan({ halls: [room(4, 4, 6, 6, { level: 1 })] });
    expect(added(high, "button", at(6, 5, 1)).one).toMatchObject({ level: 1 });
    const out = tryGadget(
      ...([high, new Lattice(high)] as const),
      { id: 1, kind: "button", x: 6, z: 3, level: 1 },
      ...(["start", at(6, 3.9, 1)] as const),
    );
    expect(out.gadget.to === "n" && out.refused === null).toBe(false);
  });

  it("tient dans une cage d'ascenseur, là où la cabine s'arrête", () => {
    const shaft = room(4, 4, 2, 2, {
      ...{ tall: 2, walls: { s: "arch" }, upper: { s: "none" } },
    });
    const bare = plan({ halls: [shaft, room(4, 6, 4, 4, { level: 1 })] });
    const button = { id: 2, kind: "button", x: 5.825, z: 5, level: 1, to: "w" };
    expect(trouble(bare, button as Gadget)).toBe("wall");
    const cabin = { id: 1, kind: "platform", x: 5, z: 5 } as const;
    const end = { x: 5, z: 5, level: 1 };
    const lift = { ...bare, gadgets: [{ ...cabin, end }] };
    expect(trouble(lift, button as Gadget)).toBeNull();
    const low = { ...bare, gadgets: [{ ...cabin, end: { x: 5, z: 7 } }] };
    expect(trouble(low, button as Gadget)).toBe("wall");
  });

  it("tient aussi à un bâtiment, à un plateau, à un meuble assez haut", () => {
    const town = plan({ houses: [{ id: "saloon", x: 6, z: 6 }] });
    const { one, plan: next } = added(town, "button", at(5.6, 12));
    expect(one.to).toBe("w");
    expect(trouble(next, one)).toBeNull();
    const cliff = plan({ mounds: [{ x: 10, z: 10, w: 6, d: 6, high: 3 }] });
    const { one: rock, plan: hill } = added(cliff, "button", at(9.4, 13));
    expect(rock.to).toBe("w");
    expect(rock.x).toBeCloseTo(10, 1);
    expect(trouble(hill, rock)).toBeNull();
    // (un comptoir est trop bas)
    const bar = plan({ things: [{ piece: "comptoir", x: 10, z: 10 }] });
    expect(add(bar, "button", at(10, 11))).toEqual({ refused: "wall" });
  });

  it("n'en met pas deux au même endroit", () => {
    const one = added(BAR, "button", at(7, 5)).plan;
    expect(add(one, "button", at(7.1, 5))).toEqual({ refused: "taken" });
    expect(add(one, "button", at(5.5, 5))).toHaveProperty("plan");
  });
});

describe("fermer un passage", () => {
  it("prend la porte la plus proche, en travers du mur", () => {
    const { one } = added(BAR, "gate", at(9, 13));
    expect(one).toEqual({ id: 1, kind: "gate", x: 9, z: 12, to: "s" });
    expect(added(BAR, "door", at(8.6, 10.8)).one).toMatchObject({
      ...{ x: 9, z: 12, to: "s" },
    });
    expect(add(BAR, "door", at(5, 5))).toEqual({ refused: "doorway" });
  });

  it("n'en met qu'un par passage", () => {
    const { plan: one } = added(BAR, "door", at(9, 12));
    expect(add(one, "secret", at(9, 12))).toEqual({ refused: "closed" });
    expect(move(one, 0, "start", at(9, 12.4))).toHaveProperty("plan");
  });

  it("ferme aussi l'arche entre deux salles, depuis celle où l'on est", () => {
    const two = plan({ halls: [room(4, 4, 6, 6), room(10, 4, 6, 6)] });
    expect(added(two, "door", at(9.5, 7)).one).toMatchObject({
      ...{ x: 10, z: 7, to: "e" },
    });
    expect(added(two, "door", at(10.5, 7)).one.to).toBe("w");
  });
});

describe("poser au sol", () => {
  it("met une dalle à la demi-case, là où l'on tient debout", () => {
    expect(added(BAR, "plate", at(8.1, 8.4)).one).toEqual({
      ...{ id: 1, kind: "plate", x: 8, z: 8.5 },
    });
    expect(add(BAR, "plate", at(-3, 8))).toEqual({ refused: "outside" });
    expect(add(BAR, "plate", at(20, 8, 1))).toEqual({ refused: "outside" });
    const { plan: one } = added(BAR, "plate", at(8, 8));
    expect(add(one, "portal", at(8, 8))).toHaveProperty("plan");
    const { one: two } = added(one, "portal", at(8, 8));
    expect(far(two, { x: 8, z: 8 })).toBeGreaterThanOrEqual(1);
  });

  it("donne son arrivée à un téléporteur, tout près, et le tourne", () => {
    const { plan: next, one } = added(BAR, "portal", at(20, 20));
    expect(far(one, one.end!)).toBe(4);
    expect(trouble(next, one)).toBeNull();
    const spun = turnGadget(next, 0, "end").gadgets![0]!;
    expect(spun.to).toBe(one.to);
    expect(spun.end!.to).not.toBe(one.end!.to);
  });

  it("envoie un tremplin à 6 m devant, sans rien toucher", () => {
    const { plan: next, one } = added(BAR, "spring", at(20, 20));
    expect(one.end).toEqual({ x: 20, z: 14 });
    expect(trouble(next, one)).toBeNull();
    // (devant un mur, il en cherche un autre)
    const { one: near } = added(BAR, "spring", at(9, 14.5));
    expect(near.end!.z).toBeGreaterThan(12);
  });

  it("n'envoie pas à travers un mur : l'arc est refusé", () => {
    const { plan: next } = added(BAR, "spring", at(20, 8));
    expect(move(next, 0, "end", at(9, 8))).toEqual({ refused: "flight" });
    // (sur la terrasse, si)
    const up = move(next, 0, "end", at(11, 8, 1));
    expect(up).toHaveProperty("plan");
    expect((up as { plan: Blueprint }).plan.gadgets![0]!.end).toEqual({
      ...{ x: 11, z: 8, level: 1 },
    });
    // En main, il se voit quand même là où il irait
    const { gadget, refused } = tryGadget(
      ...([next, new Lattice(next), next.gadgets![0]!] as const),
      ...(["end", at(9, 8)] as const),
    );
    expect(gadget.end).toEqual({ x: 9, z: 8 });
    expect(refused).toBe("flight");
  });
});

describe("poser une plateforme", () => {
  it("se cale sur la grille, et va 4 m plus loin", () => {
    const { plan: next, one } = added(BAR, "platform", at(21.3, 20.6));
    expect(one).toMatchObject({ x: 21, z: 21 });
    expect(far(one, one.end!)).toBe(4);
    expect(trouble(next, one)).toBeNull();
  });

  it("monte au bord de la terrasse d'à côté, si elle s'y prête", () => {
    const { plan: next, one } = added(BAR, "platform", at(15, 8));
    expect(one).toMatchObject({ x: 15, z: 8 });
    expect(one.end).toEqual({ x: 15, z: 8, level: 1 });
    expect(trouble(next, one)).toBeNull();
  });

  it("s'arrête au bord d'un sol, pas n'importe où dans le vide", () => {
    const { plan: next } = added(BAR, "platform", at(15, 8));
    expect(move(next, 0, "end", at(20, 8, 1))).toEqual({ refused: "edge" });
    expect(move(next, 0, "end", at(15, 10, 1))).toHaveProperty("plan");
  });

  it("refuse un trajet que quelque chose gêne", () => {
    const { plan: next } = added(BAR, "platform", at(20, 8));
    expect(move(next, 0, "end", at(9, 8))).toEqual({ refused: "ride" });
    const crate = {
      ...next,
      things: [{ piece: "comptoir", x: 24, z: 8 }],
    };
    expect(move(crate, 0, "end", at(27, 8))).toEqual({ refused: "ride" });
  });

  it("garde de quoi tenir debout sur elle", () => {
    // (sous le plancher d'une salle en l'air : 3,4 m, puis 1,2 m à l'étage)
    const low = plan({ mounds: [{ x: 10, z: 10, w: 6, d: 6, high: 2 }] });
    const { plan: next } = added(low, "platform", at(5, 12));
    expect(move(next, 0, "end", at(13, 13))).toHaveProperty(
      ...(["refused", "ride"] as const),
    );
  });
});

describe("les mécanismes d'une carte", () => {
  it("n'a rien à redire à la carte d'essai", () => {
    const lattice = new Lattice(RESSORTS);
    expect(
      RESSORTS.gadgets!.map((one) => [
        one.id,
        troubleOf(RESSORTS, lattice, one),
      ]),
    ).toEqual(RESSORTS.gadgets!.map(({ id }) => [id, null]));
  });

  it("dit ce qui a perdu son mur, sa porte, son sol ou son vol", () => {
    let map = added(BAR, "button", at(7, 5)).plan;
    map = added(map, "door", at(9, 12)).plan;
    map = added(map, "plate", at(8, 6, 1)).plan;
    map = added(map, "spring", at(20, 8)).plan;
    const [button, door, plate, spring] = map.gadgets!;
    const bare = { ...map, halls: [] };
    expect(trouble(bare, button!)).toBe("wall");
    expect(trouble(bare, door!)).toBe("doorway");
    expect(trouble(bare, plate!)).toBe("floor");
    const { x, z } = spring!.end!;
    const tower = room(Math.round((20 + x) / 2) - 1, 0, 3, 3);
    const walled = {
      ...map,
      halls: [...map.halls, { ...tower, z: Math.round((8 + z) / 2) - 1 }],
    };
    expect(trouble(walled, spring!)).toBe("flight");
    const away = { ...spring!, end: { x: 9, z: 8, level: 2 } };
    expect(trouble(map, away)).toBe("end");
  });

  it("donne des numéros neufs, quarante au plus, et retire les fils avec", () => {
    const many = {
      ...plan(),
      gadgets: Array.from({ length: 40 }, (_, k) => ({
        ...{ id: k + 1, kind: "plate" as const, x: 2, z: 2 },
      })),
    };
    expect(add(many, "plate", at(20, 20))).toEqual({ refused: "most" });
    const ids = added(RESSORTS, "plate", at(28, 15)).one.id;
    expect(ids).toBe(21);
    const less = removeGadget(RESSORTS, 0);
    expect(less.gadgets).toHaveLength(19);
    expect(less.wires!.some((wire) => "to" in wire && wire.to === 1)).toBe(
      false,
    );
    // (le bouton du lustre parti, le lustre reste allumé)
    const dark = removeGadget(RESSORTS, 7);
    expect(dark.wires!.some((wire) => "lamps" in wire)).toBe(false);
    expect(dark.things!.some(({ circuit }) => circuit)).toBe(false);
  });
});
