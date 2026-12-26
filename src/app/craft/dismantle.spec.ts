import { Floor, fillPoints, lonelyIn } from "./auto";
import {
  type Blueprint,
  type Hall,
  type House,
  type Side,
  flightRect,
  isDoorway,
  isOpening,
} from "./blueprint";
import { inspect, isCramped } from "./check";
import { type Dismantled, dismantle } from "./dismantle";
import { dressOf } from "./dresses";
import { addGadget } from "./gadgets";
import { GROUND, Lattice, inside } from "./lattice";
import { HOUSES, houseRect, housed } from "./house-list";
import { addHouse, settleHouse } from "./houses";
import { objectOf } from "./objects";
import { blockedBy } from "./obstacles";
import { readBlueprint } from "./read";
import { MOST_THINGS } from "./settle-thing";
import { holds } from "./stairs";
import { ridersOf, rootsOf } from "./things";

const GROUND_RECT = { x: 0, z: 0, w: 40, d: 40 };
const plan = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Rue", halls: [], spawns: [], arms: [] },
  ground: GROUND_RECT,
  ...more,
});
const TURNS = [0, 1, 2, 3] as const;
const house = (id: string, turn: 0 | 1 | 2 | 3 = 0, more = {}): House => ({
  ...{ id, x: 12, z: 12 },
  ...(turn ? { turn } : {}),
  ...more,
});

const done = (map: Blueprint, at = 0): Dismantled => {
  const made = dismantle(map, at);
  if ("refused" in made) {
    throw new Error(`Refusé : ${made.refused}`);
  }
  return made;
};
const again = (map: Blueprint) => JSON.parse(JSON.stringify(map)) as unknown;

/** Les passages du rez-de-chaussée vers dehors : leur milieu, et leur côté */
function exits(map: Blueprint, level: number) {
  const lattice = new Lattice(map);
  const indoors = (i: number, j: number) => {
    const cell = lattice.cell(level, i, j);
    const hall = cell && cell.hall !== GROUND && lattice.halls[cell.hall];
    return !!hall && !hall.roof && !dressOf(hall).outside;
  };
  const { x, z, w, d } = lattice.bounds;
  const found: { x: number; z: number; to: Side }[] = [];
  for (const axis of ["x", "z"] as const) {
    const [rows, long] = axis === "x" ? [d, w] : [w, d];
    for (let row = 0; row <= rows; row++) {
      let [from, side]: [number | null, Side | null] = [null, null];
      for (let k = 0; k <= long; k++) {
        const [i, j] = axis === "x" ? [x + k, z + row] : [x + row, z + k];
        const [a, b] = [
          axis === "x" ? indoors(i, j - 1) : indoors(i - 1, j),
          indoors(i, j),
        ];
        const { kind } = lattice.edge(level, axis, i, j);
        const open = a !== b && (kind === "none" || isDoorway(kind));
        const to: Side = axis === "x" ? (a ? "s" : "n") : a ? "e" : "w";
        if (from !== null && (!open || to !== side)) {
          const middle = (axis === "x" ? x : z) + (from + k) / 2;
          found.push(
            axis === "x"
              ? { x: middle, z: z + row, to: side! }
              : { x: x + row, z: middle, to: side! },
          );
          from = null;
        }
        if (open && from === null) {
          [from, side] = [k, to];
        }
      }
    }
  }
  return found;
}

/** Ce qui est plein et touche un mur, une porte ou un autre meuble */
function stuck(map: Blueprint): string[] {
  const lattice = new Lattice(map);
  const { things = [] } = map;
  const roots = rootsOf(things);
  return things.flatMap((one, k) => {
    const pile = [k, roots[k]!, ...ridersOf(map, roots[k]!)];
    const why = blockedBy(lattice, one, new Set(pile));
    return why ? [`${one.piece} ${one.x}, ${one.z} : ${why}`] : [];
  });
}

/** Ce qui devrait avoir les pieds par terre ou sur un meuble, et n'a rien dessous */
function floating(map: Blueprint): string[] {
  const { things = [] } = map;
  const roots = rootsOf(things);
  return things.flatMap(({ piece, x, z, y = 0, scale = 1 }, k) => {
    const { hold, box } = objectOf(piece)!;
    const foot = y + Math.min(0, box[1] * scale);
    return (hold === "floor" || hold === "top") &&
      roots[k] === k &&
      Math.abs(foot) > 0.12
      ? [`${piece} ${x}, ${z} : ${foot}`]
      : [];
  });
}

/** Les ouvertures demandées par le plan, que la grille ne fait pas, ou qu'à moitié */
function halved({ halls }: Blueprint, lattice: Lattice): string[] {
  return halls.flatMap(({ x, z, w, d, level = 0, walls = {} }, k) =>
    Object.entries(walls).flatMap(([side, wall]) =>
      (typeof wall === "string" ? [] : wall)
        .filter(({ kind }) => isOpening(kind))
        .flatMap(({ at, kind }) =>
          [0, 1]
            .filter((part) => {
              const i = at + part;
              const edge =
                side === "n" || side === "s"
                  ? lattice.edge(level, "x", x + i, side === "n" ? z : z + d)
                  : lattice.edge(level, "z", side === "w" ? x : x + w, z + i);
              return edge.kind !== kind || edge.part !== part;
            })
            .map((part) => `salle ${k}, ${side}, ${kind} ${at} : ${part}`),
        ),
    ),
  );
}

/** Tout ce qu'on attend d'un bâtiment démonté, où qu'il soit */
function check(map: Blueprint, at = 0): Dismantled {
  const before = map.houses![at]!;
  const made = done(map, at);
  const { plan: after, lost, changes } = made;
  const { things, doors } = housed(before);
  const level = before.level ?? 0;
  expect(after.houses ?? []).toEqual(map.houses!.filter((_, k) => k !== at));
  // Rien qui déborde
  const rect = houseRect(before);
  const fresh = after.halls.filter((one) => !map.halls.includes(one));
  const steps = (after.flights ?? []).filter(
    (one) => !map.flights?.includes(one),
  );
  for (const one of [...fresh, ...steps.map(flightRect)]) {
    expect(inside(one, rect)).toBe(true);
  }
  const lattice = new Lattice(after);
  expect(steps.every((one) => holds(lattice, one))).toBe(true);
  // Les mêmes portes, à une case près
  const found = exits(after, level);
  for (const door of doors) {
    const near = found.some(
      ({ x, z, to }) =>
        to === door.to &&
        Math.abs(x - door.x) <= 1 &&
        Math.abs(z - door.z) <= 1,
    );
    expect(near ? "" : `${door.x}, ${door.z}, ${door.to}`).toBe("");
  }
  // On va partout
  const floor = new Floor(after, lattice);
  expect(lonelyIn(floor)).toEqual([]);
  const ranks = after.halls.map((_, k) => k);
  expect(ranks.filter((k) => isCramped(floor, k))).toEqual([]);
  // Les meubles sont là, et rien n'est dans un mur
  expect(lost).toBeLessThanOrEqual(things.length / 10);
  expect(stuck(after)).toEqual([]);
  expect(floating(after)).toEqual([]);
  expect(halved(after, lattice)).toEqual([]);
  expect(changes.length).toBeGreaterThan(0);
  expect(changes.length).toBeLessThanOrEqual(3);
  expect(readBlueprint(again(after))).toEqual(again(after));
  return made;
}

const brokenIn = (map: Blueprint) =>
  inspect(fillPoints(map).plan).faults.filter(({ kind }) => kind === "broken");

describe("démonter un bâtiment", () => {
  for (const { id } of HOUSES) {
    for (const turn of TURNS) {
      it(`${id}, ${turn} quart(s) de tour`, () => {
        const map = fillPoints(addHouse(plan(), house(id, turn))).plan;
        const { plan: after, picked } = check(map);
        expect(picked).toEqual({ kind: "hall", at: 0 });
        // Aucun défaut de plus
        const kinds = (one: Blueprint) =>
          inspect(one).faults.map(({ kind }) => kind);
        const known = kinds(map);
        expect(kinds(after).filter((kind) => !known.includes(kind))).toEqual(
          [],
        );
      });
    }
  }

  it("donne deux fois la même carte", () => {
    const map = addHouse(plan(), house("saloon", 1));
    expect(done(map)).toEqual(done(map));
  });

  for (const { id } of HOUSES) {
    it(`${id} : sans toucher à la salle d'à côté`, () => {
      for (const turn of TURNS) {
        const own = house(id, turn);
        const { x, z, w, d } = houseRect(own);
        // Une salle collée à chaque côté, avec une fenêtre au milieu et rien de réglé
        const near: Hall[] = [
          { x: x - 6, z, w: 6, d, dress: "saloon" },
          { x: x + w, z, w: 6, d, dress: "suite", walls: { w: "window" } },
          { x, z: z - 5, w, d: 5, dress: "barn", walls: { s: "wall" } },
          { x, z: z + d, w, d: 5, dress: "store" },
        ];
        for (const one of near) {
          const map = addHouse(plan({ halls: [one] }), own);
          const { plan: after } = done(map);
          const [old, now] = [new Lattice(map), new Lattice(after)];
          expect(after.halls[0]).toBe(one);
          // Chaque raccord de la voisine est le même qu'avant
          for (let k = 0; k < Math.max(one.w, one.d); k++) {
            for (const line of [0, one.d]) {
              const [i, j] = [one.x + Math.min(k, one.w - 1), one.z + line];
              expect(now.edge(0, "x", i, j).kind).toBe(
                old.edge(0, "x", i, j).kind,
              );
            }
            for (const line of [0, one.w]) {
              const [i, j] = [one.x + line, one.z + Math.min(k, one.d - 1)];
              expect(now.edge(0, "z", i, j).kind).toBe(
                old.edge(0, "z", i, j).kind,
              );
            }
          }
          expect(lonelyIn(new Floor(after))).toEqual(lonelyIn(new Floor(map)));
        }
      }
    });
  }

  it("sur un plateau d'un étage", () => {
    const mounds = [{ x: 6, z: 4, w: 26, d: 24, high: 3.8 as const }];
    const ramps = [{ x: 18, z: 28, w: 4, d: 8, to: "n" as const }];
    for (const { id } of HOUSES) {
      const map = plan({ mounds, ramps });
      const spot = { x: 19, z: 16, level: 1 };
      const { house: own, refused } = settleHouse(
        ...([new Lattice(map), id, spot, 1] as const),
      );
      expect(refused).toBeNull();
      expect(own.level).toBe(1);
      const { plan: after } = check(addHouse(map, own));
      expect(after.halls[0]!.level).toBe(1);
    }
  });

  it("garde les points, les armes et ce que le joueur a posé", () => {
    const own = addHouse(plan(), house("sheriff"));
    const map: Blueprint = {
      ...own,
      spawns: [
        { x: 2, z: 2 },
        { x: 16, z: 17 },
      ],
      arms: [{ x: 18, z: 16, slot: 2 }],
      // (près d'un mur, qui n'est plus au même endroit)
      kits: [{ x: 13.25, z: 15.5, gives: "health" }] as Blueprint["kits"],
      things: [
        ...own.things!,
        { piece: "cactus", x: 3, z: 30 },
        { piece: "vase", x: 18.6, z: 18.2, y: 1.22 },
      ],
    };
    const { plan: after, lost } = done(map);
    expect(lost).toBe(0);
    expect(after.spawns).toEqual(map.spawns);
    expect(after.arms).toEqual(map.arms);
    expect(after.kits?.length).toBe(1);
    const floor = new Floor(after);
    expect(floor.stands({ level: 0, ...after.kits![0]! })).toBe(true);
    expect(after.things).toContain(map.things!.at(-2)!);
    // Le vase est resté sur le bureau
    const desk = after.things!.findIndex(
      ({ piece }) => piece === "bureau-sherif",
    );
    const riders = ridersOf(after, desk).map((k) => after.things![k]!.piece);
    expect(riders.sort()).toEqual(["bouteille", "cafetiere", "lampe", "vase"]);
  });

  it("remet ses boutons au mur, avec leurs fils", () => {
    const own = addHouse(plan(), house("barber"));
    let map: Blueprint = { ...own, wires: [{ from: 1, lamps: 1 }] };
    for (const [kind, x, z] of [
      ...([["button", 14, 12.6] as const, ["plate", 30, 30] as const] as const),
    ]) {
      const spot = { x, z, level: 0 };
      const made = addGadget(...([map, new Lattice(map), kind, spot] as const));
      map = "plan" in made ? made.plan : map;
    }
    expect(brokenIn(map)).toEqual([]);
    const { plan: after } = done(map);
    expect(after.wires).toEqual(map.wires);
    const ids = (one: Blueprint) => one.gadgets?.map(({ id }) => id);
    expect(ids(after)).toEqual(ids(map));
    expect(brokenIn(after)).toEqual([]);
    expect(after.gadgets![0]).not.toEqual(map.gadgets![0]);
    expect(after.gadgets![1]).toBe(map.gadgets![1]);
  });

  it("dit pourquoi il ne peut pas", () => {
    const own = addHouse(plan(), house("bank"));
    const room = { x: 0, z: 0, w: 2, d: 2, dress: "saloon" };
    // Trop de salles, puis trop d'objets
    const halls = Array.from({ length: 199 }, (_, k): Hall => ({
      ...{ ...room, x: 2 * (k % 40), z: 40 + 2 * Math.floor(k / 40) },
    }));
    const wide = { x: 0, z: 0, w: 80, d: 80 };
    expect(dismantle({ ...own, ground: wide, halls }, 0)).toEqual({
      refused: "most",
    });
    const things = Array.from({ length: MOST_THINGS }, () => ({
      ...{ piece: "pierre", x: 2, z: 2 },
    }));
    expect(dismantle({ ...own, things }, 0)).toEqual({ refused: "most" });
  });
});
