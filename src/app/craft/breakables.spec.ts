import type { Blueprint } from "./blueprint";
import { BREAKABLES, breaks, propsIn, thingFrom } from "./breakables";
import { buildRoom } from "./build-room";
import { HOUSES, housed } from "./house-list";
import { Lattice } from "./lattice";
import { LOTS } from "./lots";
import { OBJECTS, objectOf, tableOf } from "./objects";
import { placeCut, placePieces, placeThing } from "./place-pieces";
import { readBlueprint } from "./read";
import { SHAPES } from "./shapes";

const plan = (things: Blueprint["things"]): Blueprint => ({
  ...{ version: 1, name: "Verres", spawns: [], arms: [], things },
  halls: [{ x: 10, z: 10, w: 10, d: 10, dress: "saloon" }],
});

describe("les objets qui se cassent", () => {
  it.each(Object.entries(BREAKABLES))(
    "%s est dans le kit, à la taille où il se casse",
    (id, { size }) => {
      const { box, hold, family } = objectOf(id)!;
      expect(family).toBe("fragile");
      expect(hold).toBe(id === "tower/cadre" ? "wall" : "top");
      expect(SHAPES[id]).toBeUndefined();
      size.forEach((side, k) => {
        expect(Math.abs(box[k + 3]! - box[k]! - side)).toBeLessThan(0.04);
      });
    },
  );

  it("ont leur propre famille, et rien d'autre n'y est", () => {
    const fragile = OBJECTS.filter(({ family }) => family === "fragile");
    expect(fragile.map(({ id }) => id).sort()).toEqual(
      Object.keys(BREAKABLES).sort(),
    );
  });

  it("deviennent, en jeu, des choses à casser et rien d'autre", () => {
    const things = [
      { piece: "comptoir", x: 15, z: 15 },
      { piece: "bouteille", x: 15, z: 15, y: 1.16, turn: 90 },
      { piece: "pasteque", x: 12, z: 12, level: 1, scale: 0.5 },
    ];
    const room = buildRoom(plan(things));
    const bare = buildRoom(plan(things.slice(0, 1)));
    expect(room.blocks).toEqual(bare.blocks);
    expect(bare.props).toEqual([]);
    expect(room.props).toMatchObject([
      { kind: "bottle", x: 0, z: 0, y: 1.33, size: [0.1, 0.34, 0.1] },
      { kind: "melon", x: -3, z: -3, y: 3.87, size: [0.15, 0.14, 0.15] },
    ]);
    expect(room.props![0]!.turn).toBeCloseTo(Math.PI / 2, 2);
  });

  it("se dessinent avec la maquette, mais à part en jeu", () => {
    const glass = { piece: "bouteille", x: 15, z: 15, y: 1 };
    const lattice = new Lattice(plan([glass]));
    const drawn = (all: readonly { readonly piece: string }[]) =>
      all.filter(({ piece }) => piece === glass.piece).length;
    expect(drawn(placePieces(lattice, true))).toBe(1);
    expect(drawn(placeCut(lattice, 0))).toBe(1);
    expect(drawn(placeThing(lattice, glass))).toBe(1);
    expect(drawn(placePieces(lattice))).toBe(0);
  });

  it("reviennent du jeu à l'éditeur sans bouger", () => {
    const things = [
      { piece: "cruche", x: 3.25, z: 4, level: 1, y: 1.12, turn: 52 },
      { piece: "lampe", x: 5, z: 6, level: -1 },
      { piece: "bouteille", x: 1, z: 2, y: 0.9, scale: 0.6 },
    ];
    expect(propsIn(plan(things)).map(thingFrom)).toEqual(things);
    const neon = { ...{ x: 1, y: 2, z: 3 }, size: [1, 1, 1] as const };
    expect(thingFrom({ ...neon, kind: "neon" })).toBeNull();
  });

  it("les bureaux ont les leurs, qui regardent du même côté qu'en jeu", () => {
    const own = Object.keys(BREAKABLES).filter((id) => id.startsWith("tower/"));
    expect(own).toHaveLength(6);
    const things = [
      { piece: "tower/ecran", x: 15, z: 15, y: 0.75 },
      { piece: "tower/cadre", x: 10.2, z: 15, y: 1.5, turn: 90 },
      { piece: "tower/mug", x: 15, z: 14, y: 0.75, turn: 40 },
    ];
    const [screen, frame, mug] = buildRoom(plan(things)).props!;
    // (son dos est au nord, comme celui d'un ordinateur ; en jeu, 0 regarde le nord)
    expect(screen).toMatchObject({ kind: "screen", y: 0.96 });
    expect(screen!.turn).toBeCloseTo(Math.PI, 2);
    // (au mur de l'ouest, il est large le long de z : la balle doit l'y trouver)
    expect(frame).toMatchObject({ kind: "frame", size: [0.05, 0.4, 0.5] });
    expect(frame!.turn).toBeCloseTo(Math.PI * 1.5, 2);
    expect(mug).toMatchObject({ kind: "mug" });
    expect(mug!.turn).toBeCloseTo((40 * Math.PI) / 180, 2);
  });

  it("restent dans la carte enregistrée ; une pièce inconnue s'en va seule", () => {
    const known = Object.keys(BREAKABLES).map((piece, k) => ({
      ...{ piece, x: 11 + k / 2, z: 15 },
    }));
    const things = [{ piece: "tower/licorne", x: 12, z: 12 }, ...known];
    const read = readBlueprint(JSON.parse(JSON.stringify(plan(things))))!;
    expect(read.things).toEqual(known);
    expect(buildRoom(read).props).toHaveLength(known.length);
  });

  it("d'une vieille carte sont relus comme des objets", () => {
    const old = {
      ...plan([{ piece: "comptoir", x: 15, z: 15 }]),
      props: [
        { kind: "bottle", x: 15, z: 15, y: 1.33, size: [0.1, 0.34, 0.1] },
        { kind: "neon", x: 15, z: 15, y: 1.33, size: [1, 0.1, 0.1] },
      ],
    };
    const read = readBlueprint(old)!;
    expect(read.things).toEqual([
      { piece: "comptoir", x: 15, z: 15 },
      { piece: "bouteille", x: 15, z: 15, y: 1.16 },
    ]);
    expect(read).not.toHaveProperty("props");
  });

  /** Ce qu'aucune balle n'atteint : son milieu est au cœur d'un bloc */
  const buried = (map: Blueprint) => {
    const { blocks, props = [] } = buildRoom(map);
    const solid = blocks.filter(({ open }) => !open);
    return props.filter(({ x, y, z }) =>
      solid.some(({ min, max }) =>
        [x, y, z].every((at, k) => at > min[k]! && at < max[k]!),
      ),
    );
  };

  it.each(HOUSES.map(({ id }) => id))("se visent tous : %s", (id) => {
    const house = { id, x: 10, z: 10 };
    const ground = { x: 0, z: 0, w: 60, d: 60 };
    const { things } = housed(house);
    const map = { ...plan(things), ground, halls: [], houses: [house] };
    expect(buried(map)).toEqual([]);
  });

  it.each(LOTS.map((lot) => [lot.id, lot] as const))(
    "se visent tous : le lot %s",
    (_, { things }) => {
      const moved = things.map((one) => ({
        ...one,
        x: one.x + 11,
        z: one.z + 11,
      }));
      const halls = [{ x: 10, z: 10, w: 10, d: 10, dress: "saloon" }];
      expect(buried({ ...plan(moved), halls })).toEqual([]);
    },
  );

  it("un meuble arrive vide : rien n'est moulé dessus", () => {
    // (cartes, jetons et feuilles sont à plat ; un miroir ou un oreiller, c'est le meuble)
    const backed = new Set([
      ...["chalit", "commode", "grille-guichet"],
      ...["lit", "miroir-barbier", "toilette"],
    ]);
    // (ceux de la tour arrivent garnis : rien ne s'y casse encore)
    const empty = OBJECTS.filter(({ table, era }) => table && !era);
    for (const spec of empty) {
      if (!backed.has(spec.id) && spec.id !== "meuble-bar") {
        const over = spec.box[4] - tableOf(spec)![1];
        expect([spec.id, over > 0.1]).toEqual([spec.id, false]);
      }
    }
    expect(breaks({ piece: "table-jeu" })).toBe(false);
  });
});
