import type { Blueprint, Gadget, Pick } from "./blueprint";
import { doubled } from "./carried";
import { copyHouse, moveHouse, removeHouse } from "./houses";
import { reshape } from "./reshape";
import { RESSORTS } from "./sample-works";
import { type Outcome, lift, place, turned } from "./stamp";
import { resize } from "./tune";
import { troubleOf } from "./gadgets";
import { Lattice } from "./lattice";
import { swept } from "./wires";

const hallAt = (at: number): Pick => ({ kind: "hall", at });
const done = (outcome: Outcome): Blueprint => {
  if ("refused" in outcome) {
    throw new Error(outcome.refused);
  }
  return outcome.plan;
};
/** Les mécanismes, rangés par numéro, sans les réglages vides */
const listed = ({ gadgets = [] }: Blueprint): Gadget[] =>
  [...gadgets]
    .sort((a, b) => a.id - b.id)
    .map((one) => JSON.parse(JSON.stringify(one)) as Gadget);
const one = (plan: Blueprint, id: number): Gadget =>
  listed(plan).find((gadget) => gadget.id === id)!;
const copied = (plan: Blueprint) => {
  const { stamp, at } = lift(plan, hallAt(0));
  return doubled(plan, stamp, at);
};
const troubles = (plan: Blueprint) => {
  const lattice = new Lattice(plan);
  return listed(plan).flatMap((gadget) => {
    const trouble = troubleOf(plan, lattice, gadget);
    return trouble ? [[gadget.id, trouble]] : [];
  });
};
/** La carte d'essai, sur un terrain assez grand pour y bouger le saloon */
const WIDE: Blueprint = {
  ...RESSORTS,
  ground: { x: 0, z: 0, w: 60, d: 60 },
};

describe("déplacer une salle équipée", () => {
  const { stamp, rest, at } = lift(WIDE, hallAt(0));

  it("emporte ses mécanismes, et laisse ceux du dehors", () => {
    // (les trois portes, le bouton du dehors, celui du dedans et celui du lustre ; puis le
    // lustre qui tombe, l'ordinateur, et la caméra de la façade)
    expect(stamp.gadgets!.map(({ id }) => id)).toEqual([
      ...[1, 2, 3, 4, 7, 8, 16, 18, 19],
    ]);
    expect(rest.gadgets!.map(({ id }) => id)).toEqual([
      ...[5, 6, 9, 10, 11, 12, 13, 14, 15, 17, 20],
    ]);
    // (les fils attendent : rien n'est encore posé)
    expect(rest.wires).toEqual(WIDE.wires);
  });

  it("revient à sa place sans rien perdre", () => {
    const back = done(place(rest, stamp, at));
    expect(listed(back)).toEqual(listed(WIDE));
    expect(back.wires).toEqual(WIDE.wires);
  });

  it("emmène les arrivées qu'elle contient, et laisse les autres dehors", () => {
    const next = done(place(rest, stamp, { x: 30, z: 30, level: 0 }));
    expect(one(next, 1)).toEqual({
      ...{ id: 1, kind: "door", x: 35, z: 38, to: "s" },
    });
    // Le tremplin reste dehors, et vise toujours le toit
    expect(one(next, 10)).toEqual({
      ...{ id: 10, kind: "spring", x: 16, z: 18 },
      end: { x: 37, z: 35, level: 1 },
    });
    // La plateforme est dehors, d'un bout à l'autre
    expect(one(next, 9)).toEqual(one(WIDE, 9));
    // Un mécanisme de la salle dont l'arrivée est dehors la garde où elle est
    const inside: Blueprint = {
      ...WIDE,
      gadgets: [
        {
          ...{ id: 20, kind: "portal", x: 8, z: 8, to: "n" },
          end: { x: 20, z: 15, to: "s" },
        },
      ],
      wires: [],
    };
    const own = lift(inside, hallAt(0));
    expect(
      one(done(place(own.rest, own.stamp, { x: 30, z: 30, level: 0 })), 20),
    ).toEqual({
      ...{ id: 20, kind: "portal", x: 35, z: 35, to: "n" },
      end: { x: 20, z: 15, to: "s" },
    });
  });

  it("les tourne avec elle", () => {
    const next = done(place(rest, turned(stamp), { x: 30, z: 30, level: 0 }));
    // (10 × 8 : après un quart de tour, le sud est à l'ouest)
    expect(one(next, 1)).toMatchObject({ x: 30, z: 35, to: "w" });
    expect(one(next, 8)).toMatchObject({ x: 31.5, z: 30.175, to: "s" });
    expect(one(next, 10).end).toEqual({ x: 33, z: 37, level: 1 });
    expect(one(next, 11).end).toEqual({ x: 32, z: 32, level: 1, to: "w" });
    const [gone, fine] = [troubles(next), [1, 2, 3, 4, 7, 8]];
    expect(gone.filter(([id]) => fine.includes(id as number))).toEqual([]);
    const round = [1, 2, 3, 4].reduce((now) => turned(now), stamp);
    expect(listed(done(place(rest, round, at)))).toEqual(listed(WIDE));
  });
});

describe("copier une salle équipée", () => {
  it("donne des numéros neufs, et ne garde que les fils du dedans", () => {
    const { stamp, at } = lift(WIDE, hallAt(0));
    const twin = doubled(WIDE, stamp, at);
    expect(twin.gadgets!.map(({ id }) => id)).toEqual([
      ...[21, 22, 23, 24, 25, 26, 27, 28],
    ]);
    // (pas de second lustre)
    expect(twin.gadgets!.some(({ kind }) => kind === "lustre")).toBe(false);
    // (la cible et la dalle de la herse sont dehors, comme la caméra de la grange)
    expect(twin.wires).toEqual([
      { from: 22, to: 21 },
      { from: 23, to: 21 },
      { from: 26, lamps: 2 },
      { from: 27, to: 28 },
    ]);
    const next = done(place(WIDE, twin, { x: 30, z: 30, level: 0 }));
    expect(next.gadgets).toHaveLength(28);
    expect(next.wires).toHaveLength(13);
    expect(listed(next).slice(0, 20)).toEqual(listed(WIDE));
    const lamps = next.things!.filter(({ piece }) => piece === "lustre-roue");
    expect(lamps.map(({ circuit }) => circuit)).toEqual([1, 2]);
    expect(troubles(next)).toEqual([]);
  });

  it("n'emporte pas plus de figurants que la carte n'en accepte", () => {
    const crowd: Blueprint = {
      ...WIDE,
      things: [
        ...Array.from({ length: 6 }, (_, i) => ({
          ...{ piece: "vie/lucienne", x: 4.5 + i, z: 9 },
        })),
        { piece: "vie/poule", x: 6, z: 8 },
      ],
    };
    const { things } = copied(crowd);
    expect(things!.map(({ piece }) => piece)).toEqual([
      ...["vie/lucienne", "vie/lucienne", "vie/poule"],
    ]);
  });

  it("laisse ses lampes allumées quand les trois circuits sont pris", () => {
    const full: Blueprint = {
      ...WIDE,
      things: [
        ...WIDE.things!,
        { piece: "lanterne", x: 2, z: 20, y: 2, circuit: 2 },
        { piece: "lanterne", x: 2, z: 22, y: 2, circuit: 3 },
      ],
      wires: [...WIDE.wires!, { from: 13, lamps: 2 }, { from: 13, lamps: 3 }],
    };
    const twin = copied(full);
    expect(twin.wires).toHaveLength(3);
    expect(twin.wires!.some((wire) => "lamps" in wire)).toBe(false);
    expect(twin.things!.every(({ circuit }) => !circuit)).toBe(true);
  });

  it("garde ses distances avec une arrivée du dehors", () => {
    const lone: Blueprint = {
      ...{ ...WIDE, wires: [] },
      gadgets: [
        {
          ...{ id: 1, kind: "spring", x: 8, z: 8, level: 1 },
          end: { x: 20, z: 15 },
        },
      ],
    };
    const next = done(place(lone, copied(lone), { x: 30, z: 30, level: 0 }));
    expect(one(next, 2)).toMatchObject({
      ...{ x: 35, z: 35, level: 1, end: { x: 47, z: 42 } },
    });
  });

  it("s'arrête à quarante mécanismes : la copie vient sans les siens", () => {
    const many: Blueprint = {
      ...WIDE,
      gadgets: [
        ...WIDE.gadgets!,
        ...Array.from({ length: 25 }, (_, k) => ({
          ...{ id: 100 + k, kind: "plate" as const, x: 40 + (k % 5) * 2 },
          z: 40 + Math.floor(k / 5) * 2,
        })),
      ],
    };
    const twin = copied(many);
    expect(twin.gadgets).toEqual([]);
    expect(twin.wires).toEqual([]);
    expect(twin.things!.every(({ circuit }) => !circuit)).toBe(true);
  });
});

describe("un bâtiment équipé", () => {
  const town: Blueprint = {
    ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
    ground: { x: 0, z: 0, w: 60, d: 50 },
    houses: [{ id: "saloon", x: 6, z: 6 }],
    gadgets: [
      { id: 1, kind: "plate", x: 12.5, z: 12.5 },
      {
        ...{ id: 2, kind: "spring", x: 40, z: 40 },
        end: { x: 11, z: 11 },
      },
      { id: 3, kind: "plate", x: 45, z: 45 },
    ],
    wires: [{ from: 1, to: 2 }],
  };

  it("emporte les siens, et les arrivées qui sont chez lui", () => {
    const next = moveHouse(town, 0, { id: "saloon", x: 26, z: 6 });
    expect(one(next, 1)).toMatchObject({ x: 32.5, z: 12.5 });
    expect(one(next, 2)).toMatchObject({ x: 40, end: { x: 31, z: 11 } });
    expect(one(next, 3)).toMatchObject({ x: 45, z: 45 });
    expect(next.wires).toEqual(town.wires);
    const twin = copyHouse(town, 0, { id: "saloon", x: 26, z: 6 });
    expect(twin.gadgets).toHaveLength(4);
    expect(one(twin, 4)).toMatchObject({ x: 32.5, z: 12.5 });
    expect(one(twin, 2)).toEqual(town.gadgets![1]);
    expect(twin.wires).toEqual(town.wires);
    const none = swept(removeHouse(town, 0));
    expect(none.gadgets!.map(({ id }) => id)).toEqual([2, 3]);
    expect(none.wires).toEqual([]);
  });
});

describe("changer ce qui les porte", () => {
  it("tirer un mur emmène ce qui y est accroché", () => {
    const next = done(resize(WIDE, 0, "s", 2));
    expect(one(next, 1)).toMatchObject({ x: 8, z: 13 });
    expect(one(next, 2)).toMatchObject({ x: 6.5, z: 13.175 });
    expect(one(next, 3)).toMatchObject({ x: 9.5, z: 12.825 });
    expect(one(next, 4)).toEqual(one(WIDE, 4));
    expect(troubles(next)).toEqual([]);
  });

  it("un plateau d'un étage monte ce qui est dehors", () => {
    const next = reshape(WIDE, {
      mounds: [{ x: 14, z: 14, w: 16, d: 12, high: 3.8 }],
    });
    expect(one(next, 13)).toMatchObject({ x: 17.5, z: 22.5, level: 1 });
    expect(one(next, 12)).toMatchObject({ level: 1, end: { x: 28, level: 1 } });
    expect(one(next, 10)).toMatchObject({ level: 1, end: { x: 10, level: 1 } });
    expect(one(next, 6)).toEqual(one(WIDE, 6));
  });
});
