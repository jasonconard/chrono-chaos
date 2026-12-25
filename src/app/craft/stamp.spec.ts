import type { Blueprint, Flight, Hall, Pick } from "./blueprint";
import { type Axis, Lattice } from "./lattice";
import { SAMPLES } from "./samples";
import { GUSTAVE } from "./sample-small";
import { holds } from "./stairs";
import { type Outcome, type Stamp, lift, place, turned } from "./stamp";

const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });
const plan = (
  halls: readonly Hall[],
  more: Partial<Blueprint> = {},
): Blueprint => ({
  ...{ version: 1, name: "essai", halls, spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 30, d: 30 },
  ...more,
});
const stairs = (flight: Partial<Flight> = {}): Stamp => ({
  ...{ halls: [], spawns: [], arms: [], w: 2, d: 6 },
  flights: [{ x: 0, z: 0, to: "n", ...flight }],
});
const hallAt = (at: number): Pick => ({ kind: "hall", at });
const done = (outcome: Outcome): Blueprint => {
  if ("refused" in outcome) {
    throw new Error(outcome.refused);
  }
  return outcome.plan;
};

/** Les raccords d'une ligne du rez-de-chaussée, d'un bout à l'autre de la carte */
function kindsOf(outcome: Outcome, axis: Axis, at: number): string[] {
  const lattice = new Lattice(done(outcome));
  const { x, z, w, d } = lattice.bounds;
  return Array.from({ length: axis === "x" ? w : d }, (_, k) => {
    const [i, j] = axis === "x" ? [x + k, at] : [at, z + k];
    return lattice.edge(0, axis, i, j).kind;
  });
}

describe("décoller et reposer une salle", () => {
  const { stamp, rest, at } = lift(GUSTAVE, hallAt(1));

  it("emporte ce qu'elle contient, et rien d'autre", () => {
    expect(at).toEqual({ x: 14, z: 3, level: 0 });
    expect([stamp.w, stamp.d]).toEqual([6, 6]);
    expect([
      ...[stamp.things?.length, stamp.arms.length, stamp.spawns.length],
    ]).toEqual([6, 1, 1]);
    expect(stamp.arms).toEqual([{ x: 2.5, z: 1.5, slot: 3 }]);
    expect(rest.halls).toHaveLength(3);
    expect(rest.things).toHaveLength(GUSTAVE.things!.length - 6);
  });

  it("revient à sa place sans rien perdre", () => {
    const back = place(rest, stamp, at);
    expect(back).toMatchObject({ picked: { kind: "hall", at: 3 } });
    const { halls, things } = done(back);
    expect(halls[3]).toEqual(GUSTAVE.halls[1]);
    expect(new Set(things)).toEqual(new Set(GUSTAVE.things));
    expect(kindsOf(back, "z", 14)).toEqual(
      kindsOf({ plan: GUSTAVE, picked: hallAt(1) }, "z", 14),
    );
  });

  it("se décolle et se repose dans toutes les cartes d'essai, sans rien perdre", () => {
    // (l'étage 0 s'écrit ou non)
    const sort = (list: readonly { level?: number }[] = []) =>
      list
        .map((one) => JSON.stringify({ ...one, level: one.level || undefined }))
        .sort();
    for (const sample of Object.values<Blueprint>(SAMPLES)) {
      sample.halls.forEach((_, k) => {
        const { stamp, rest, at } = lift(sample, hallAt(k));
        const back = done(place(rest, stamp, at));
        const { halls, flights, things, signs, spawns, arms, kits } = back;
        expect(sort(flights)).toEqual(sort(sample.flights));
        expect(sort(things)).toEqual(sort(sample.things));
        expect(sort(signs)).toEqual(sort(sample.signs));
        expect(sort(kits)).toEqual(sort(sample.kits));
        expect(halls).toHaveLength(sample.halls.length);
        expect(spawns).toHaveLength(sample.spawns.length);
        expect(arms).toHaveLength(sample.arms.length);
      });
    }
  });

  it("refuse une place prise, ou hors de la carte", () => {
    expect(place(rest, stamp, { ...at, x: 13 })).toEqual({
      refused: "occupied",
    });
    expect(place(rest, stamp, { ...at, x: 21 })).toEqual({
      refused: "outside",
    });
    expect(place(rest, stamp, { ...at, level: 4 })).toEqual({
      refused: "outside",
    });
    expect(place(rest, stamp, { ...at, level: -2 })).toEqual({
      refused: "outside",
    });
    // (sans terrain, la carte reste de 80 m au plus)
    const bare = { ...rest, ground: undefined };
    expect(place(bare, stamp, { ...at, x: 75 })).toEqual({
      refused: "outside",
    });
  });

  it("s'ouvre sur ce qu'elle touche, et se referme dès qu'elle s'éloigne", () => {
    expect(kindsOf(place(rest, stamp, at), "z", 14)).toContain("arch");
    // éloignée d'un mètre, elle n'est plus reliée au bar
    expect(
      kindsOf(place(rest, stamp, { ...at, x: 15 }), "z", 14),
    ).not.toContain("arch");
  });

  it("emporte les étages d'un grand hall, sa terrasse et ses enseignes", () => {
    const tower = plan(
      [
        room(4, 4, 6, 6, { tall: 2, top: "terrace" }),
        room(4, 10, 6, 6, { dress: "porch" }),
        room(10, 4, 6, 6),
      ],
      {
        things: [
          { piece: "lustre-roue", x: 6, z: 6, level: 1, y: 1 },
          { piece: "tonneau", x: 5, z: 5, level: 2 },
          { piece: "tonneau", x: 12, z: 6 },
        ],
        signs: [
          // Sur la façade, sous le porche ; dedans ; puis dans la salle d'à côté
          { image: "bar", x: 7, z: 10.2, y: 2, to: "s", wide: 1, high: 1 },
          { image: "keys", x: 9.8, z: 7, y: 2, to: "w", wide: 1, high: 1 },
          { image: "soif", x: 10.2, z: 7, y: 2, to: "e", wide: 1, high: 1 },
        ],
        props: [
          { kind: "bottle", x: 5, z: 5, y: 5, size: [0.1, 0.3, 0.1] },
          { kind: "bottle", x: 12, z: 5, y: 1, size: [0.1, 0.3, 0.1] },
        ],
      },
    );
    const { stamp } = lift(tower, hallAt(0));
    expect(stamp.things).toEqual([
      { piece: "lustre-roue", x: 2, z: 2, level: 1, y: 1 },
      { piece: "tonneau", x: 1, z: 1, level: 2 },
    ]);
    expect(stamp.signs?.map(({ image }) => image)).toEqual(["bar", "keys"]);
    expect(stamp.props).toHaveLength(1);
    // Reposée un étage plus haut, tout monte avec elle
    const up = done(
      place(plan([]), { ...stamp, signs: undefined }, { x: 0, z: 0, level: 1 }),
    );
    expect(up.things?.map(({ level }) => level)).toEqual([2, 3]);
    expect(up.props?.[0]?.y).toBeCloseTo(8.8);
  });
});

describe("tourner", () => {
  const { stamp } = lift(GUSTAVE, hallAt(1));

  it("d'un quart de tour, dans le sens des aiguilles", () => {
    const { halls, things, w, d } = turned(stamp);
    expect(halls[0]!.walls).toEqual({
      ...{ s: "door", e: [{ at: 2, kind: "window" }] },
    });
    expect([w, d]).toEqual([6, 6]);
    // (la commode du coin nord-ouest passe au nord-est)
    expect(things![0]).toEqual({ piece: "commode", x: 4.4, z: 0.6, turn: 270 });
  });

  it("quatre fois, et tout est comme avant", () => {
    expect(turned(turned(turned(turned(stamp))))).toEqual(stamp);
    const bar = lift(GUSTAVE, hallAt(0)).stamp;
    const again = turned(turned(turned(turned(bar))));
    expect(again.halls).toEqual(bar.halls);
    expect(again.signs).toEqual(bar.signs);
  });

  it("garde chaque ouverture en face de ce qu'elle avait devant elle", () => {
    const long: Stamp = {
      ...{ halls: [], spawns: [], arms: [], w: 7, d: 4 },
      halls: [
        room(0, 0, 7, 4, {
          front: "s",
          walls: {
            s: [
              { at: 0, kind: "door" },
              { at: 3, kind: "rail", long: 3 },
            ],
            e: [{ at: 0, kind: "arch" }],
          },
        }),
      ],
    };
    const once = turned(long).halls[0]!;
    expect(once).toMatchObject({ x: 0, z: 0, w: 4, d: 7, front: "w" });
    expect(once.walls).toEqual({
      w: [
        { at: 0, kind: "door" },
        { at: 3, kind: "rail", long: 3 },
      ],
      s: [{ at: 2, kind: "arch" }],
    });
    expect(turned(turned(long)).halls[0]!.walls!.n).toEqual([
      { at: 1, kind: "rail", long: 3 },
      { at: 5, kind: "door" },
    ]);
  });
});

describe("les escaliers", () => {
  it("tiennent tous dans les cartes d'essai", () => {
    for (const sample of Object.values<Blueprint>(SAMPLES)) {
      const lattice = new Lattice(sample);
      expect(
        sample.flights?.filter((one) => !holds(lattice, one)) ?? [],
      ).toEqual([]);
    }
  });

  it("font une terrasse à la salle seule où on les pose", () => {
    const alone = plan([room(4, 4, 6, 10)]);
    const outcome = place(alone, stairs(), { x: 5, z: 6, level: 0 });
    expect(outcome).toMatchObject({ picked: { kind: "flight", at: 0 } });
    expect(done(outcome).halls[0]!.top).toBe("terrace");
    // (sous une autre salle, son toit ne change pas)
    const under = plan([room(4, 4, 6, 10), room(4, 4, 6, 10, { level: 1 })]);
    const inside = done(place(under, stairs(), { x: 5, z: 6, level: 0 }));
    expect(inside.halls).toEqual(under.halls);
  });

  it("montent aussi du dehors, sur le toit d'une salle", () => {
    const outside = place(plan([room(4, 4, 6, 6)]), stairs(), {
      ...{ x: 5, z: 10, level: 0 },
    });
    expect(done(outside).halls[0]!.top).toBe("terrace");
  });

  it("veulent deux cases libres au pied et à l'arrivée", () => {
    const alone = plan([room(4, 4, 6, 10)]);
    for (const z of [5, 7]) {
      expect(place(alone, stairs(), { x: 5, z, level: 0 })).toEqual({
        refused: "stairs",
      });
    }
    // Rien au-dessus où arriver
    expect(place(plan([]), stairs(), { x: 5, z: 6, level: 0 })).toEqual({
      refused: "stairs",
    });
    // À cheval sur deux salles, ou l'un sur l'autre
    const two = plan([room(4, 4, 6, 6), room(4, 10, 6, 6)]);
    expect(place(two, stairs(), { x: 5, z: 7, level: 0 })).toEqual({
      refused: "stairs",
    });
    const first = done(place(alone, stairs(), { x: 5, z: 6, level: 0 }));
    expect(place(first, stairs(), { x: 6, z: 6, level: 0 })).toEqual({
      refused: "stairs",
    });
  });

  it("ne se laissent pas boucher par une salle", () => {
    const first = done(
      place(plan([room(4, 4, 6, 10)]), stairs(), { x: 5, z: 6, level: 0 }),
    );
    const small: Stamp = {
      ...{ spawns: [], arms: [], w: 4, d: 3 },
      halls: [room(0, 0, 4, 3)],
    };
    // Son mur coupe l'arrivée en deux, ou passe au-dessus des marches
    for (const z of [2, 9]) {
      expect(place(first, small, { x: 4, z, level: 1 })).toEqual({
        refused: "stairs",
      });
    }
    // L'étage entier couvert : on arrive dans la nouvelle salle
    const big = { ...small, w: 6, d: 10, halls: [room(0, 0, 6, 10)] };
    expect(place(first, big, { x: 4, z: 4, level: 1 })).toHaveProperty("plan");
  });

  it("partent avec la salle du haut, et reviennent avec elle", () => {
    const house = plan([room(4, 4, 6, 10), room(4, 4, 6, 8, { level: 1 })], {
      flights: [{ x: 5, z: 6, to: "n" }],
      arms: [{ x: 8, z: 12, level: 1, slot: 2 }],
    });
    const { rest, stamp, at } = lift(house, hallAt(1));
    expect(rest.flights ?? []).toEqual([]);
    // (la terrasse d'à côté a disparu avec elle, et l'arme qui y était)
    expect(rest.arms).toEqual([]);
    const back = done(place(rest, stamp, at));
    expect(back.flights).toEqual(house.flights);
    expect(back.arms).toEqual(house.arms);
    // (une copie posée ailleurs ne les double pas)
    const copy = done(place(house, stamp, { x: 20, z: 20, level: 0 }));
    expect(copy.flights).toEqual(house.flights);
    expect(copy.arms).toEqual(house.arms);
  });

  it("emporte les points de jeu de la salle, et les rend", () => {
    const zone = { x: 6, z: 5, rank: 0 } as const;
    const house = plan([room(4, 4, 6, 4)], {
      areas: [zone, { x: 20, z: 20, rank: 1 }],
      bases: [{ x: 5, z: 5, camp: 1 }],
      gates: [{ x: 9, z: 7 }],
    });
    const { stamp, rest, at } = lift(house, hallAt(0));
    expect([rest.areas, rest.bases, rest.gates]).toEqual([
      ...[[{ x: 20, z: 20, rank: 1 }], [], []],
    ]);
    expect(turned(stamp).areas).toEqual([{ x: 3, z: 2, rank: 0 }]);
    const back = done(place(rest, stamp, { ...at, x: 10 }));
    expect(back.areas).toContainEqual({ ...zone, x: 12 });
    expect(back.bases).toEqual([{ x: 11, z: 5, camp: 1 }]);
    expect(back.gates).toEqual([{ x: 15, z: 7 }]);
  });

  it("suivent la salle où ils sont, et se décollent seuls", () => {
    const house = plan([room(4, 4, 6, 10, { top: "terrace" })], {
      flights: [{ x: 5, z: 6, to: "n" }],
    });
    const { stamp, rest } = lift(house, hallAt(0));
    expect(stamp.flights).toEqual([{ x: 1, z: 2, to: "n" }]);
    expect(rest.flights ?? []).toEqual([]);
    const moved = done(place(rest, turned(stamp), { x: 8, z: 8, level: 0 }));
    expect(moved.flights).toEqual([{ x: 10, z: 9, to: "e" }]);
    const alone = lift(house, { kind: "flight", at: 0 });
    expect(alone.at).toEqual({ x: 5, z: 6, level: 0 });
    expect(alone.stamp).toMatchObject({ w: 2, d: 6, halls: [] });
    expect(alone.rest.flights).toEqual([]);
  });
});
