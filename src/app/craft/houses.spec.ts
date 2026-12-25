import {
  type Blueprint,
  type Hall,
  type House,
  type Place,
  type Thing,
} from "./blueprint";
import { buildRoom } from "./build-room";
import { round } from "./contents";
import { HOUSES, MOST_HOUSES, houseRect, housed } from "./house-list";
import {
  addHouse,
  copyHouse,
  moveHouse,
  removeHouse,
  settleHouse,
} from "./houses";
import { Lattice } from "./lattice";
import { readBlueprint } from "./read";
import { MOST_THINGS } from "./settle-thing";
import { place } from "./stamp";

/** Un grand terrain, et ces choses-là */
const plan = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Rue", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 60, d: 50 },
  ...more,
});
const at = (x: number, z: number) => ({ x, z, level: 0 });
const settle = (
  map: Blueprint,
  id: string,
  x: number,
  z: number,
  turn: 0 | 1 | 2 | 3 = 0,
  own?: number,
) => settleHouse(new Lattice(map), id, at(x, z), turn, own);
const room: Hall = { x: 20, z: 20, w: 8, d: 6, dress: "saloon" };

/** Les mêmes objets, dans n'importe quel ordre, au millimètre */
const listed = (list: readonly object[] | undefined) =>
  (list ?? [])
    .map((one) =>
      JSON.stringify(
        Object.fromEntries(
          Object.entries(one)
            .filter(([, value]) => value !== undefined)
            .map(([key, value]) => [
              key,
              typeof value === "number" ? round(value) : value,
            ])
            .sort(([a], [b]) => (a! < b! ? -1 : 1)),
        ),
      ),
    )
    .sort();
/** Un tour complet compte pour rien (radians) */
const wound = (map: Blueprint) =>
  map.props?.map(({ turn = 0, ...prop }) => ({
    ...prop,
    turn: round(Math.cos(turn)) + round(Math.sin(turn)) * 10,
  }));
const same = (a: Blueprint, b: Blueprint) => {
  expect(a.houses).toEqual(b.houses);
  expect(listed(a.things)).toEqual(listed(b.things));
  expect(listed(wound(a))).toEqual(listed(wound(b)));
};

describe("poser un bâtiment", () => {
  it("met son milieu sous le doigt, sur la grille", () => {
    expect(settle(plan(), "saloon", 20.2, 20.3)).toEqual({
      ...{ house: { id: "saloon", x: 14, z: 14 }, refused: null },
    });
    // Tourné, son emprise l'est aussi
    const { house } = settle(plan(), "saloon", 20.2, 20.3, 1);
    expect(house).toEqual({ id: "saloon", x: 14, z: 14, turn: 1 });
    expect(houseRect(house)).toEqual({ x: 14, z: 14, w: 12, d: 13 });
  });

  it("se décale de deux cases au plus pour trouver sa place", () => {
    const map = plan({ halls: [room] });
    // Le doigt est trop près de la salle : il se met juste contre elle
    const { house, refused } = settle(map, "barn", 13, 23);
    expect(refused).toBeNull();
    expect(house).toEqual({ id: "barn", x: 8, z: 19 });
    expect(settle(map, "barn", 16, 23)).toEqual({
      ...{ house: { id: "barn", x: 9, z: 19 }, refused: null },
    });
    // En plein dessus, il reste sous le doigt, refusé
    expect(settle(map, "barn", 24, 23)).toEqual({
      ...{ house: { id: "barn", x: 19, z: 19 }, refused: "occupied" },
    });
  });

  it("reste sur le terrain", () => {
    // (à une case du bord, il y revient)
    expect(settle(plan(), "forge", 3, 3)).toEqual({
      ...{ house: { id: "forge", x: 0, z: 0 }, refused: null },
    });
    expect(settle(plan(), "forge", 0, 0).refused).toBe("outside");
    expect(
      settle(plan({ ground: undefined, halls: [room] }), "forge", 8, 8).refused,
    ).toBe("ground");
  });

  it("n'en garde pas plus que la carte n'en lit", () => {
    const houses = Array.from({ length: MOST_HOUSES }, (_, k): House => ({
      ...{ id: "forge", x: 8 * (k % 7), z: 8 * Math.floor(k / 7) },
    }));
    const full = plan({ houses });
    expect(readBlueprint(full)).not.toBeNull();
    expect(settle(full, "forge", 40, 45).refused).toBe("most");
    // (en déplacer un reste possible)
    expect(settle(full, "forge", 40, 45, 0, 3).refused).toBeNull();
  });

  it("compte aussi ses meubles", () => {
    const things = Array.from({ length: MOST_THINGS - 5 }, () => mark(50, 40));
    const map = plan({ things, houses: [{ id: "saloon", x: 2, z: 2 }] });
    expect(settle(map, "saloon", 30, 20).refused).toBe("most");
    expect(settle(map, "saloon", 30, 20, 0, 0).refused).toBeNull();
    const props = Math.max(...HOUSES.map((spec) => spec.props.length));
    expect(props * MOST_HOUSES).toBeLessThanOrEqual(500);
  });

  it("ne se gêne pas lui-même, mais gêne les autres", () => {
    const map = plan({ houses: [{ id: "bank", x: 10, z: 10 }] });
    expect(settle(map, "bank", 15, 16, 0, 0)).toEqual({
      ...{ house: { id: "bank", x: 11, z: 11 }, refused: null },
    });
    expect(settle(map, "bank", 15, 16).refused).toBe("occupied");
  });

  it("laisse libres les escaliers, et ce qu'il faut pour y monter", () => {
    const cave: Hall = { ...room, level: -1, w: 10, dress: "cellar" };
    // La cave seule passe dessous ; son escalier sort sur le terrain
    expect(settle(plan({ halls: [cave] }), "bank", 24, 24).refused).toBeNull();
    const flights = [{ x: 22, z: 22, level: -1, to: "e" as const }];
    const map = plan({ halls: [cave], flights });
    const { house } = settle(map, "forge", 32, 23);
    const { x } = houseRect(house);
    // (six cases de marches, puis deux pour en sortir)
    expect(settle(map, "forge", 24, 23).refused).toBe("occupied");
    expect(x).toBeGreaterThanOrEqual(22 + 6 + 2);
  });

  it("et une salle ne se touchent pas, même par le toit", () => {
    const map = addHouse(plan(), { id: "bank", x: 20, z: 20 });
    const stamp = {
      ...{ halls: [{ ...room, x: 0, z: 0 }], spawns: [], arms: [] },
      ...{ w: 8, d: 6 },
    };
    const refused = (level: number, x: number) =>
      place(map, stamp, { x, z: 22, level });
    expect(refused(0, 22)).toEqual({ refused: "occupied" });
    // Son fronton monte à 9 m
    expect(refused(1, 22)).toEqual({ refused: "occupied" });
    expect(refused(0, 29)).toHaveProperty("plan");
    const above = plan({ halls: [{ ...room, level: 1 }] });
    expect(settle(above, "bank", 24, 23).refused).toBe("occupied");
    // (la forge, elle, tient tout entière dessous)
    expect(settle(above, "forge", 24, 23).refused).toBeNull();
  });
});

describe("un bâtiment et ce qu'il contient", () => {
  it.each(HOUSES)("$name arrive meublé, sans point de jeu", ({ id }) => {
    const house = { id, x: 10, z: 12 };
    const map = addHouse(plan(), house);
    expect(map.houses).toEqual([house]);
    expect(map.things).toEqual(housed(house).things);
    expect(map.props ?? []).toEqual(housed(house).props);
    expect([map.spawns, map.arms, map.kits]).toEqual([[], [], undefined]);
    // On relit la même carte
    const saved = JSON.parse(JSON.stringify(map)) as unknown;
    expect(readBlueprint(saved)).toEqual(saved);
    expect(() => buildRoom(map)).not.toThrow();
  });

  it("suit son bâtiment, où qu'il aille et quel que soit son sens", () => {
    for (const { id } of HOUSES) {
      for (const turn of [0, 1, 2, 3] as const) {
        const from: House = { id, x: 4, z: 5, ...(turn ? { turn } : {}) };
        const map = addHouse(plan(), from);
        for (const next of [0, 1, 2, 3] as const) {
          const to: House = {
            id,
            x: 31,
            z: 22,
            ...(next ? { turn: next } : {}),
          };
          same(moveHouse(map, 0, to), addHouse(plan(), to));
        }
      }
    }
  });

  it("emporte ce qu'on y a ajouté, et ne rend pas ce qu'on a retiré", () => {
    const from: House = { id: "saloon", x: 4, z: 5 };
    const full = addHouse(
      plan({ halls: [{ ...room, x: 30, z: 2 }], things: [mark(40, 40)] }),
      from,
    );
    const piano = full.things!.findIndex(({ piece }) => piece === "piano");
    const map: Blueprint = {
      ...full,
      things: [
        ...full.things!.filter((_, k) => k !== piano),
        ...[mark(8, 9), { ...mark(9, 9), level: 1 }, mark(20, 9)],
      ],
      spawns: [
        { x: 9, z: 10 },
        { x: 40, z: 40 },
      ],
      arms: [{ x: 7, z: 12, slot: 2 }],
      areas: [{ x: 8, z: 8, rank: 0 }],
    };
    const to: House = { id: "saloon", x: 24, z: 25, turn: 1 };
    const next = moveHouse(map, 0, to);
    const marks = next.things!.filter(({ piece }) => piece === "cactus");
    // (un quart de tour envoie (4, 4) en (12 - 4, 4))
    expect(marks.map(({ x, z, level = 0 }) => [x, z, level])).toEqual([
      ...[
        [40, 40, 0],
        [20, 9, 0],
      ],
      ...[
        [32, 29, 0],
        [32, 30, 1],
      ],
    ]);
    expect(next.things!.some(({ piece }) => piece === "piano")).toBe(false);
    expect(next.things!.length).toBe(map.things!.length);
    expect(next.spawns).toEqual([
      { x: 40, z: 40 },
      { x: 31, z: 30 },
    ]);
    expect(next.arms).toEqual([{ x: 29, z: 28, slot: 2 }]);
    expect(next.areas).toMatchObject([{ x: 33, z: 29 }]);
    // Il revient, sans le piano
    const back = moveHouse(next, 0, from);
    expect(listed(back.things)).toEqual(listed(map.things));
    expect(listed(back.spawns)).toEqual(listed(map.spawns));
  });

  it("se copie, sans les points de jeu", () => {
    const from: House = { id: "barber", x: 4, z: 5 };
    const map: Blueprint = {
      ...addHouse(plan(), from),
      spawns: [{ x: 9, z: 10 }],
      arms: [{ x: 7, z: 8, slot: 2 }],
      kits: [{ x: 8, z: 8, gives: "health" }],
    };
    const chair = map.things!.find(
      ({ piece }) => piece === "fauteuil-barbier",
    )!;
    const moved: Blueprint = {
      ...map,
      things: map.things!.map((one) =>
        one === chair ? { ...one, x: one.x + 1 } : one,
      ),
    };
    const to: House = { id: "barber", x: 30, z: 20, turn: 2 };
    const next = copyHouse(moved, 0, to);
    expect(next.houses).toEqual([from, to]);
    expect(next.things!.slice(0, map.things!.length)).toEqual(moved.things);
    expect(next.things!.length).toBe(2 * map.things!.length);
    expect(next.props?.length ?? 0).toBe(2 * (map.props?.length ?? 0));
    // (son fauteuil a bougé, dans la copie aussi)
    const chairs = next.things!.filter(({ piece }) => piece === chair.piece);
    const { w } = houseRect(from);
    expect(chairs[1]!.x).toBeCloseTo(to.x + w - (chair.x + 1 - from.x));
    expect(next.spawns).toEqual(map.spawns);
    expect(next.arms).toEqual(map.arms);
    expect(next.kits).toEqual(map.kits);
  });

  it("part avec lui quand on le supprime", () => {
    const empty = plan({ things: [mark(50, 40)], spawns: [{ x: 3, z: 40 }] });
    const one = addHouse(empty, { id: "church", x: 4, z: 5 });
    const two = addHouse(one, { id: "hotel", x: 20, z: 5, turn: 3 });
    const map = { ...two, spawns: [...two.spawns, { x: 7, z: 9 }] };
    const next = removeHouse(map, 0);
    same(next, addHouse(empty, { id: "hotel", x: 20, z: 5, turn: 3 }));
    expect(next.spawns).toEqual(empty.spawns);
    const last = removeHouse(next, 0);
    expect(last.houses ?? []).toEqual([]);
    expect(last.things).toEqual(empty.things);
  });
});

describe("le terrain sous un bâtiment", () => {
  const house: House = { id: "saloon", x: 10, z: 10 };

  it("lui laisse la place : ce qui serait dans un mur ou un meuble s'en va", () => {
    const [counter] = housed(house).things.filter(
      ({ piece }) => piece === "comptoir",
    );
    const things = [
      mark(5, 5),
      // Dans le comptoir, dans le mur du fond, et au milieu de la pièce
      ...[mark(counter!.x, counter!.z), mark(14, 12.1), mark(17.5, 17.5)],
    ];
    const map = addHouse(plan({ things }), house);
    const marks = map.things!.filter(({ piece }) => piece === "cactus");
    expect(marks).toEqual([
      ...[mark(5, 5)],
      // (il monte sur le plancher)
      { ...mark(17.5, 17.5), y: 0.2 },
    ]);
  });

  it("garde ce qui était posé sur un meuble qui reste", () => {
    const table: Thing = { piece: "commode", x: 17.5, z: 17.5 };
    const things: Thing[] = [
      ...[table, { piece: "bougie", x: 17.5, z: 17.5, y: 1.12 }],
      // Celle-ci est dans le mur, et sa bougie avec elle
      { ...table, x: 14, z: 12 },
      { piece: "bougie", x: 14, z: 12, y: 1.12 },
    ];
    const count = (map: Blueprint, piece: string) =>
      map.things!.filter((one) => one.piece === piece).length;
    const own = addHouse(plan(), house);
    const map = addHouse(plan({ things }), house);
    expect(count(map, "commode") - count(own, "commode")).toBe(1);
    expect(count(map, "bougie") - count(own, "bougie")).toBe(1);
    expect(map.things!.slice(0, 2)).toMatchObject([{ y: 0.2 }, { y: 1.32 }]);
  });

  it("ne touche à rien quand le bâtiment ne bouge pas", () => {
    const map = addHouse(plan({ things: [mark(5, 5)] }), house);
    same(moveHouse(map, 0, house), map);
  });
});

/** Un cactus : il n'y en a dans aucun bâtiment */
function mark(x: number, z: number): Thing & Place {
  return { piece: "cactus", x, z };
}
