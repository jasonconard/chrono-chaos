import { type Body, moveBody } from "../sim/collide";
import { createPanes, holdBack } from "../sim/glass";
import { Nav } from "../sim/nav";
import { navIn } from "../sim/nav-in";
import { castRay } from "../sim/ray";
import type { Block, Room } from "../sim/room";
import { setSide, setSpan } from "./bays";
import type { Blueprint, Cut, Hall } from "./blueprint";
import { CLEAR, FREE_WALL, HALF, STOREY } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { inspect } from "./check";
import { doorsOf } from "./doors";
import { DRESSES } from "./dresses";
import { entriesOf } from "./lanes";
import { Lattice } from "./lattice";
import { passagesOf } from "./modules";
import { blockedBy } from "./obstacles";
import { placePieces } from "./place-pieces";
import { readBlueprint } from "./read";
import { repair } from "./repair";
import { partsOf } from "./rim-pieces";
import { type Outcome, lift, place, turned } from "./stamp";
import { resize } from "./tune";

type Triple = [number, number, number];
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
    expect(doorsOf(new Lattice(high))).toMatchObject([
      { x: 5, y: 0, z: 10, along: "x" },
      { x: 5, y: STOREY, z: 7, along: "z" },
    ]);
  });

  it("prennent la forme et la matière de la salle de bureau à côté", () => {
    const leaf = (dress: string) => {
      const from = [room(4, 4, 6, 4), room(4, 8, 6, 4, { dress })];
      const [first, second] = from;
      const met = plan([{ ...first!, walls: { s: SWING } }, second!]);
      return doorsOf(new Lattice(met))[0]!;
    };
    expect(leaf("saloon")).not.toHaveProperty("era");
    expect(leaf("tower/office")).toMatchObject({
      ...{ era: "tower", leaf: DRESSES["tower/office"]!.paints.leaf },
    });
    // (une salle de réunion a des portes en bois)
    expect(leaf("tower/meeting").leaf![0]).toBe("tower/wood");
  });

  it("suivent la salle qu'on tourne ou qu'on déplace", () => {
    const from = plan([room(4, 4, 6, 4, { walls: { s: SWING } })]);
    expect(doorsOf(new Lattice(from))).toMatchObject([{ x: 7, z: 8 }]);
    const { stamp, rest } = lift(from, { kind: "hall", at: 0 });
    const moved = done(place(rest, stamp, { x: 10, z: 9, level: 0 }));
    expect(doorsOf(new Lattice(moved))).toMatchObject([{ x: 13, z: 13 }]);
    const spun = done(place(rest, turned(stamp), { x: 10, z: 9, level: 0 }));
    // (d'un quart de tour, le sud passe à l'ouest)
    expect(doorsOf(new Lattice(spun))).toMatchObject([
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

describe("une baie vitrée", () => {
  const two = pair([{ at: 2, kind: "curtain" }]);
  const { x: px, z: pz } = worldly(two)(8, 7);

  it("n'a pas un bloc en travers, du sol au linteau, mais une vitre qui tient", () => {
    const room = buildRoom(two);
    expect(across(room.blocks, two)).toEqual([]);
    expect(shootEast(two, 5, 7, 0.2)).toBeGreaterThan(8);
    expect(shootEast(two, 5, 7, 3)).toBeGreaterThan(8);
    expect(shootEast(two, 5, 7, 3.3)).toBeLessThan(3);
    expect(room.panes).toHaveLength(1);
    const [pane] = room.panes!;
    expect(pane).toMatchObject({ x: px, z: pz, along: "z" });
    expect(pane).toMatchObject({ firm: true, bare: true });
    expect(pane!.y - pane!.high / 2).toBeCloseTo(0);
  });

  it("arrête celui qui s'y appuie, jusqu'à ce qu'un tir la casse", () => {
    const { panes } = buildRoom(two);
    const glass = createPanes(panes);
    const body = { x: px - 0.2, y: 0, z: pz, vx: 4, vz: 0 };
    holdBack(glass, body);
    expect(body).toMatchObject({ vx: 0 });
    expect(px - body.x).toBeCloseTo(0.4);
    glass[0]!.broken = true;
    body.vx = 4;
    holdBack(glass, body);
    expect(body.vx).toBe(4);
    expect(walkEast(two, 5, 7)).toBeGreaterThan(12);
  });

  it("n'est pas un chemin pour les robots, même au-dessus du vide", () => {
    const at = worldly(two);
    // (la deuxième salle n'a pas d'autre entrée)
    const nav = navIn(buildRoom(two));
    expect(nav.path(at(4, 7), at(12, 7), [])).toBe(false);
    expect(passagesOf(two, 1)).toEqual([]);
    const high = plan([
      room(2, 4, 6, 6),
      room(2, 4, 6, 6, { level: 1, walls: { e: "curtain" } }),
    ]);
    expect(new Lattice(high).edge(1, "z", 8, 6).kind).toBe("curtain");
    expect(buildRoom(high).panes).toHaveLength(1);
  });

  it("se dessine des deux côtés, d'aplomb, sans rien devant la vitre", () => {
    const placed = placePieces(new Lattice(two));
    const names = placed.map(({ piece }) => piece);
    expect(names.filter((one) => one === "mur-baie")).toHaveLength(2);
    const outside = pair(SWING, { s: "curtain" });
    const seen = placePieces(new Lattice(outside)).map(({ piece }) => piece);
    expect(seen).toContain("facade-baie");
    for (const piece of ["mur-baie", "facade-baie"]) {
      for (const { places, normals } of partsOf(new Map(), piece)!) {
        for (let k = 0; k < places.length; k += 3) {
          const [x, y, z] = [...places.subarray(k, k + 3)] as Triple;
          expect(z).toBeGreaterThanOrEqual(-1e-6);
          expect(z).toBeLessThanOrEqual(HALF + 0.036);
          // (rien au milieu du passage, sauf le seuil et le linteau)
          const open = x > 0.3 && x < 1.7 && y > 0.06 && y < 3;
          expect(open).toBe(false);
          const long = Math.hypot(...normals.subarray(k, k + 3));
          expect(long).toBeCloseTo(1);
        }
      }
    }
  });

  it("ne touche ni le mur d'à côté, ni la bande qui finit le mur ; on n'y voit rien par-dessous", () => {
    const corners = partsOf(new Map(), "mur-baie")!.flatMap(
      ({ places, normals, slot }) =>
        Array.from({ length: places.length / 3 }, (_, k) => ({
          slot,
          at: [...places.subarray(3 * k, 3 * k + 3)] as Triple,
          to: [...normals.subarray(3 * k, 3 * k + 3)] as Triple,
        })),
    );
    // (dans un angle, la face du mur voisin est juste là : pas dans le même plan)
    const jambs = corners.filter(({ to, at }) => to[0] === 1 && at[0] < 1);
    expect(jambs.length).toBeGreaterThan(0);
    for (const { at } of jambs) {
      expect(at[0]).toBeGreaterThan(HALF + 0.002);
    }
    // (de 3,40 m à l'étage, c'est une autre pièce)
    const top = Math.max(...corners.map(({ at }) => at[1]));
    expect(top).toBeCloseTo(CLEAR);
    // (en haut d'un grand hall, on voit d'en bas ce qui dépasse du mur)
    const below = corners.filter(({ to, at }) => to[1] === -1 && at[1] === 0);
    expect(Math.min(...below.map(({ at }) => at[0]))).toBe(0);
    expect(Math.max(...below.map(({ at }) => at[0]))).toBe(2);
  });

  it("se relit, se tourne et se partage comme une porte", () => {
    expect(readBlueprint(JSON.parse(JSON.stringify(two)))).toEqual(two);
  });

  it("couvre tout un côté sans laisser de mur entre deux", () => {
    const all = setSide(two, new Lattice(two), 0, "n", "curtain");
    expect(all.halls[0]!.walls!.n).toEqual(
      [0, 2, 4].map((at) => ({ at, kind: "curtain" })),
    );
    expect(buildRoom(all).panes).toHaveLength(4);
  });
});

describe("le haut d'un mur qui borde un toit", () => {
  it("se ferme jusqu'au garde-corps, même le long d'un escalier", () => {
    for (const rim of ["parapet", "rail", "battlement"] as const) {
      const from = plan([room(4, 4, 6, 8, { top: "terrace", rim })], {
        flights: [{ x: 4, z: 5, to: "s" }],
      });
      // (juste sous le garde-corps, dans l'épaisseur du plancher)
      for (const y of [3.1, 3.5, 3.7]) {
        const ray = { ...worldly(from)(4.5, 8.5, y), dx: -1, dy: 0, dz: 0 };
        const hit = castRay(ray, buildRoom(from).blocks, [], 3);
        expect(hit?.t, `${rim} à ${y} m`).toBeCloseTo(0.5 - HALF, 2);
      }
    }
  });
});
