import { type Body, moveBody } from "../sim/collide";
import { Nav } from "../sim/nav";
import { castRay } from "../sim/ray";
import type { Block, Room } from "../sim/room";
import { setSpan } from "./bays";
import type { Blueprint, Cut, Hall } from "./blueprint";
import { CLEAR, FREE_WALL, HALF, STOREY } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { inspect } from "./check";
import { doorsOf } from "./doors";
import { entriesOf } from "./lanes";
import { Lattice } from "./lattice";
import { passagesOf } from "./modules";
import { blockedBy } from "./obstacles";
import { placePieces } from "./place-pieces";
import { readBlueprint } from "./read";
import { repair } from "./repair";
import { type Outcome, lift, place, turned } from "./stamp";
import { resize } from "./tune";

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
  ground: { x: 0, z: 0, w: 20, d: 20 },
  ...more,
});
const done = (outcome: Outcome): Blueprint => {
  if ("refused" in outcome) {
    throw new Error(outcome.refused);
  }
  return outcome.plan;
};
/** Deux salles côte à côte, de part et d'autre de la ligne x = 8 */
const pair = (cut: readonly Cut[], south: Hall["walls"] = { s: "door" }) =>
  plan([
    room(2, 4, 6, 6, { walls: south }),
    room(8, 4, 6, 6, { walls: { w: cut } }),
  ]);
const SWING = [{ at: 2, kind: "swing" }] as const;
const BARS = [{ at: 0, kind: "bars", long: 6 }] as const;

/** Un point de la carte, dans l'arène */
const worldly = (from: Blueprint) => {
  const [dx, dz] = shiftOf(new Lattice(from));
  return (x: number, z: number, y = 0) => ({ x: x + dx, y, z: z + dz });
};
/** Va tout droit vers l'est pendant deux secondes, et dit où l'on arrive dans la carte */
function walkEast(from: Blueprint, x: number, z: number): number {
  const at = worldly(from);
  const body: Body = {
    ...{ ...at(x, z), vx: 4, vy: 0, vz: 0, grounded: true },
  };
  const { blocks } = buildRoom(from);
  for (let k = 0; k < 120; k++) {
    body.vx = 4;
    moveBody(body, blocks, 1 / 60);
  }
  return body.x - at(0, 0).x;
}
/** À quelle distance un tir vers l'est s'arrête, à hauteur de poitrine */
function shootEast(from: Blueprint, x: number, z: number, y = 1.4) {
  const ray = { ...worldly(from)(x, z, y), dx: 1, dy: 0, dz: 0 };
  return castRay(ray, buildRoom(from).blocks, [], 60)?.t ?? Infinity;
}
const across = (blocks: Room["blocks"], from: Blueprint): Block[] => {
  const { x, z } = worldly(from)(8, 7);
  return blocks.filter(
    ({ min, max }) =>
      min[0] < x + HALF &&
      max[0] > x - HALF &&
      min[2] < z + 0.7 &&
      max[2] > z - 0.7 &&
      min[1] < 2.4 &&
      max[1] > 0.01,
  );
};

describe("des battants de saloon", () => {
  const two = pair(SWING);

  it("laissent passer comme une porte : ni bloc en travers, ni chemin coupé", () => {
    const { blocks, leap } = buildRoom(two);
    expect(across(blocks, two)).toEqual([]);
    expect(walkEast(two, 5, 7)).toBeGreaterThan(12);
    expect(shootEast(two, 5, 7)).toBeGreaterThan(8);
    const at = worldly(two);
    const nav = new Nav(blocks, leap);
    expect(nav.path(at(4, 7), at(12, 7), [])).toBe(true);
    expect(nav.path(at(12, 7), at(4, 7), [])).toBe(true);
    // (au-dessus, il y a le linteau)
    expect(shootEast(two, 5, 7, 2.9)).toBeLessThan(3);
  });

  it("se murent quand ils ne mènent nulle part", () => {
    const alone = plan([room(2, 2, 6, 6, { walls: { s: "swing" } })], {
      ground: undefined,
    });
    expect(new Lattice(alone).edge(0, "x", 4, 8).kind).toBe("wall");
    expect(doorsOf(new Lattice(alone))).toEqual([]);
  });

  it("comptent comme un passage : entrée, contrôle, meubles et repères", () => {
    const lattice = new Lattice(two);
    const [, east] = lattice.halls;
    expect(entriesOf(lattice, east!, 0)).toEqual([{ x: 9, z: 7 }]);
    expect(passagesOf(two, 1, lattice)).toEqual([
      { level: 0, axis: "z", i: 8, j: 6 },
    ]);
    const crate = { piece: "tonneau", x: 8.9, z: 7 };
    expect(blockedBy(lattice, crate, new Set())).toBe("door");
    expect(inspect(two).faults.filter(({ kind }) => kind === "lonely")).toEqual(
      [],
    );
  });

  it("ont le chambranle d'une porte, et leurs battants à part", () => {
    const pieces = placePieces(new Lattice(two)).map(({ piece }) => piece);
    expect(pieces.filter((one) => one === "mur-porte")).toHaveLength(3);
    expect(pieces).not.toContain("battant");
  });

  it("disent où ils sont, une fois chacun, à chaque étage", () => {
    const high = plan([
      room(2, 4, 6, 6, { walls: { s: "swing" } }),
      room(2, 4, 3, 6, { level: 1 }),
      room(5, 4, 3, 6, { level: 1, walls: { w: SWING } }),
    ]);
    expect(doorsOf(new Lattice(high))).toEqual([
      { x: 5, y: 0, z: 10, along: "x" },
      { x: 5, y: STOREY, z: 7, along: "z" },
    ]);
  });

  it("suivent la salle qu'on tourne ou qu'on déplace", () => {
    const from = plan([room(4, 4, 6, 4, { walls: { s: SWING } })]);
    expect(doorsOf(new Lattice(from))).toMatchObject([{ x: 7, z: 8 }]);
    const { stamp, rest } = lift(from, { kind: "hall", at: 0 });
    const moved = done(place(rest, stamp, { x: 10, z: 9, level: 0 }));
    expect(doorsOf(new Lattice(moved))).toMatchObject([{ x: 13, z: 13 }]);
    const spun = done(place(rest, turned(stamp), { x: 10, z: 9, level: 0 }));
    // (d'un quart de tour, le sud passe à l'ouest)
    expect(doorsOf(new Lattice(spun))).toEqual([
      { x: 10, y: 0, z: 12, along: "z" },
    ]);
  });
});

describe("des barreaux", () => {
  const cell = pair(BARS);

  it("arrêtent les corps, ni les balles ni les regards", () => {
    const { blocks } = buildRoom(cell);
    expect(across(blocks, cell).every(({ open }) => open)).toBe(true);
    // (le bord du corps contre les barreaux)
    expect(walkEast(cell, 5, 7)).toBeCloseTo(8 - HALF - 0.35, 2);
    expect(walkEast(pair([]), 5, 7)).toBeCloseTo(8 - HALF - 0.35, 2);
    // (le mur d'en face, au bout de l'autre salle)
    expect(shootEast(cell, 5, 7)).toBeCloseTo(9 - HALF, 2);
    expect(shootEast(pair([]), 5, 7)).toBeCloseTo(3 - HALF, 2);
  });

  it("montent jusqu'au plafond, ou à 3 m s'il n'y en a pas", () => {
    const top = (from: Blueprint) =>
      Math.max(...across(buildRoom(from).blocks, from).map((b) => b.max[1]));
    expect(top(cell)).toBeCloseTo(CLEAR);
    const open = { top: "open" } as const;
    const [one, two] = cell.halls;
    expect(
      top({
        ...cell,
        halls: [
          { ...one!, ...open },
          { ...two!, ...open },
        ],
      }),
    ).toBeCloseTo(FREE_WALL);
  });

  it("ferment la salle derrière eux : le contrôle le dit, et perce une porte", () => {
    const spawns = [{ x: 5, z: 7 }];
    const from = { ...cell, spawns };
    const [fault] = inspect(from).faults.filter(
      ({ kind }) => kind === "lonely",
    );
    expect(fault).toMatchObject({ kind: "lonely", hall: 1 });
    const fixed = repair(from, fault!);
    expect(
      inspect(fixed).faults.filter(({ kind }) => kind === "lonely"),
    ).toEqual([]);
  });

  it("laissent s'y découper une porte de cellule", () => {
    const door = pair([
      { at: 0, kind: "bars", long: 2 },
      { at: 2, kind: "door" },
      { at: 4, kind: "bars", long: 2 },
    ]);
    const kinds = Array.from(
      { length: 6 },
      (_, k) => new Lattice(door).edge(0, "z", 8, 4 + k).kind,
    );
    expect(kinds).toEqual([
      ...["bars", "bars", "door", "door", "bars", "bars"],
    ]);
    expect(walkEast(door, 5, 7)).toBeGreaterThan(12);
    expect(walkEast(door, 5, 4.9)).toBeLessThan(8);
    expect(shootEast(door, 5, 4.9)).toBeGreaterThan(8);
  });

  it("se posent mètre par mètre, sur une seule case aussi", () => {
    const from = pair([]);
    const one = setSpan(
      ...([from, new Lattice(from), 1, "w"] as const),
      { at: 3, long: 1 },
      "bars",
    );
    expect(new Lattice(one).edge(0, "z", 8, 7).kind).toBe("bars");
    expect(new Lattice(one).edge(0, "z", 8, 6).kind).toBe("wall");
  });

  it("s'allongent avec le côté qu'on tire", () => {
    const from = plan([room(4, 4, 6, 4, { walls: { s: [BARS[0]] } })]);
    const longer = done(resize(from, 0, "e", 2));
    expect(longer.halls[0]!.walls!.s).toEqual([
      { at: 0, kind: "bars", long: 8 },
    ]);
  });

  it("se dessinent mètre par mètre, avec un montant à chaque bout libre", () => {
    const count = (from: Blueprint) => {
      const pieces = placePieces(new Lattice(from));
      const of = (name: string) =>
        pieces.filter(({ piece }) => piece === name).length;
      return [of("cloture-fer"), of("poteau-fer")];
    };
    // (entre deux murs, pas besoin de montant)
    expect(count(cell)).toEqual([6, 0]);
    const cage = room(4, 4, 3, 3, {
      ...{ top: "open", dress: "yard" },
      walls: { n: "bars", s: "bars", w: "bars", e: "bars" },
    });
    expect(count(plan([cage]))).toEqual([12, 4]);
  });
});

describe("les cartes d'avant", () => {
  const again = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

  it("se relisent à l'identique, et les nouvelles aussi", () => {
    const old = pair([
      { at: 0, kind: "arch" },
      { at: 3, kind: "rail", long: 2 },
    ]);
    expect(readBlueprint(again(old))).toEqual(old);
    for (const one of [pair(SWING), pair(BARS)]) {
      expect(readBlueprint(again(one))).toEqual(one);
    }
  });

  it("restent refusées pour un raccord inconnu, pas pour un objet inconnu", () => {
    const odd = pair([{ at: 0, kind: "portail" } as unknown as Cut]);
    expect(readBlueprint(again(odd))).toBeNull();
    const things = [{ piece: "soucoupe", x: 4, z: 4 }];
    expect(readBlueprint(again({ ...pair([]), things }))).toEqual({
      ...pair([]),
      things: [],
    });
  });
});
