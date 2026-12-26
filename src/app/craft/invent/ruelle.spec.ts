import { Floor, fill } from "../auto";
import {
  type Blueprint,
  type Era,
  type GadgetKind,
  SIDES,
  STOREY,
  type Side,
} from "../blueprint";
import { buildRoom } from "../build-room";
import { inspect } from "../check";
import { EXTENTS, SHAPES, type Shape, drawn, invent } from "../invent";
import { Lattice } from "../lattice";
import { hangs } from "../lots";
import { objectOf } from "../objects";
import { eraIn } from "../sheets";
import { Dice } from "./dice";
import type { Home } from "./homes";
import { nameOf } from "./names";
import { RUELLE, bank, block, hideout, linked, walkup } from "./ruelle";
import { Sketch, facing } from "./sketch";

/** Ce que la ville emprunte : ce qui se casse n'est qu'au western */
const SHARED = new Set("vase bouteille cruche pasteque lampe".split(" "));

const plans = new Map<string, Blueprint>();
const map = (shape: Shape, seed: number, soil: Era = "alley"): Blueprint => {
  const key = `${shape} ${soil} ${seed}`;
  const plan =
    plans.get(key) ?? drawn({ shape, soil, extent: 40 }, new Dice(seed));
  plans.set(key, plan);
  return plan;
};
const namesIn = ({ halls, things = [], signs = [] }: Blueprint) => [
  ...halls.map(({ dress }) => dress),
  ...halls.flatMap(({ finish }) => Object.values(finish ?? {})),
  ...things.map(({ piece }) => piece).filter((one) => !SHARED.has(one)),
  ...signs.map(({ image }) => image),
];
const kindsIn = ({ gadgets = [] }: Blueprint): readonly GadgetKind[] =>
  gadgets.map(({ kind }) => kind);

/** Cette bâtisse, seule au milieu d'un terrain */
function alone({ make }: Home, w: number, d: number, side: Side = "s") {
  const sketch = new Sketch(new Dice(w * 100 + d), 48, 48, RUELLE);
  sketch.stamp(facing(make(sketch.dice, w, d), side), 8, 8);
  return fill(new Floor(sketch.plan("Essai")), [
    ...(["spawns", "arms", "kits", "areas", "bases"] as const),
  ]);
}
const faultsOf = (home: Home, w: number, d: number): readonly string[] =>
  SIDES.flatMap((side) =>
    inspect(alone(home, w, d, side)).faults.map(
      ({ kind }) => `${w} × ${d} vers ${side} : ${kind}`,
    ),
  );
const sizesOf = ({ least: [w, d], most: [wide, deep] }: Home) =>
  [
    ...[[w, d] as const, [wide, deep] as const, [w, deep] as const],
    ...[[wide, d] as const],
    [Math.floor((w + wide) / 2), Math.floor((d + deep) / 2)] as const,
  ] as const;

describe("les bâtisses de Bourbon Alley", () => {
  it.each([block, bank, hideout, linked, walkup])(
    "$id : on va partout, à toutes les tailles et de tous les côtés",
    (home) => {
      const faults = sizesOf(home).flatMap(([w, d]) => faultsOf(home, w, d));
      expect(faults).toEqual([]);
    },
    60_000,
  );

  it.each([block, bank, hideout, linked, walkup])(
    "$id : rien n'en traverse un autre",
    (home) => {
      for (const [w, d] of sizesOf(home)) {
        const solid = buildRoom(alone(home, w, d)).blocks.filter(
          ({ open, hidden }) => !open && !hidden,
        );
        const bad = solid.flatMap((a, i) =>
          solid
            .slice(i + 1)
            .filter((b) =>
              [0, 1, 2].every(
                (k) =>
                  a.min[k]! < b.max[k]! - 1e-6 && b.min[k]! < a.max[k]! - 1e-6,
              ),
            ),
        );
        expect([w, d, bad]).toEqual([w, d, []]);
      }
    },
  );

  it("le pâté de maisons a sa banque, son bar caché, et une planche entre deux toits", () => {
    const [w, d] = block.least;
    const plan = alone(block, w, d);
    const lattice = new Lattice(plan);
    expect(kindsIn(plan)).toEqual(["secret"]);
    const dresses = plan.halls.map(({ dress }) => dress);
    expect(dresses).toContain("alley/bank");
    expect(dresses).toContain("alley/speakeasy");
    expect(dresses).toContain("alley/lane");
    const plank = plan.halls.find(
      ({ level, dress }) => level === 1 && dress === "alley/roof",
    )!;
    expect(plank.finish?.floor).toBe("alley/plank");
    // (on y va des deux côtés, sans tomber sur les deux autres)
    const { x, z, w: long } = plank;
    expect(lattice.edge(1, "z", x, z).kind).toBe("none");
    expect(lattice.edge(1, "z", x + long, z).kind).toBe("none");
    expect(lattice.edge(1, "x", x + 1, z).kind).toBe("rail");
    // Dessous, la ruelle reste à ciel ouvert
    const lane = plan.halls.find(({ dress }) => dress === "alley/lane")!;
    expect(lattice.roofed(0, lane.x + 3, lane.z + 2)).toBe(false);
    expect(lattice.cell(1, lane.x + 3, lane.z + 2)).toBeNull();
    // Deux escaliers : celui de la banque, et celui de secours
    expect(plan.flights).toHaveLength(2);
    const pieces = plan.things!.map(({ piece }) => piece);
    expect(pieces).toContain("alley/porte-coffre");
    expect(pieces).toContain("alley/etagere-lingots");
  });

  it("le coffre a deux entrées, et le bar aussi", () => {
    const [w, d] = bank.least;
    const doors = (plan: Blueprint, at: number) => {
      const { x, z, w: wide, d: deep, level = 0 } = plan.halls[at]!;
      const lattice = new Lattice(plan);
      const kinds = [
        ...Array.from({ length: wide }, (_, k) => k).flatMap((k) =>
          [z, z + deep].map((j) => lattice.edge(level, "x", x + k, j)),
        ),
        ...Array.from({ length: deep }, (_, k) => k).flatMap((k) =>
          [x, x + wide].map((i) => lattice.edge(level, "z", i, z + k)),
        ),
      ];
      return kinds.filter(({ kind, part }) => /door|arch/.test(kind) && !part)
        .length;
    };
    const plan = alone(bank, w, d);
    const vault = plan.halls.findIndex(
      ({ finish }) => finish?.walls === "alley/subway",
    );
    expect(doors(plan, vault)).toBe(2);
    const den = alone(hideout, ...hideout.least);
    const bar = den.halls.findIndex(({ dress }) => dress === "alley/speakeasy");
    expect(doors(den, bar)).toBe(2);
  });
});

describe("une carte au hasard sur le bitume", () => {
  it.each(SHAPES)("n'est faite que de Bourbon Alley : %s", (shape) => {
    for (const seed of [1, 2]) {
      const plan = map(shape, seed);
      const others = namesIn(plan).filter((one) => eraIn(one) !== "alley");
      expect(others).toEqual([]);
      expect(plan.halls.length).toBeGreaterThan(0);
      expect(plan.houses).toBeUndefined();
      expect(plan.mood?.horizon).toBe("alley");
    }
  });

  it("a des toits plats, des devantures, et plusieurs sortes de pièces", () => {
    const halls = SHAPES.flatMap((shape) =>
      [1, 2].flatMap((seed) => map(shape, seed).halls),
    );
    const joints = halls.flatMap(({ walls = {}, upper = {} }) =>
      [...Object.values(walls), ...Object.values(upper)].flatMap((wall) =>
        typeof wall === "string" ? [wall] : wall.map(({ kind }) => kind),
      ),
    );
    expect(joints).toContain("curtain");
    expect(joints).toContain("window");
    expect(joints).not.toContain("glass");
    expect(joints).not.toContain("swing");
    expect(halls.some(({ front }) => front)).toBe(false);
    expect(halls.some(({ top }) => top === "gable")).toBe(false);
    expect(new Set(halls.map(({ dress }) => dress)).size).toBeGreaterThan(8);
  });

  it("dans une rue, deux toits sont presque toujours reliés par une planche", () => {
    const linkedIn = [1, 2, 3, 4, 5, 6, 7, 8].filter((seed) =>
      map("street", seed).halls.some(
        ({ level, finish }) => level === 1 && finish?.floor === "alley/plank",
      ),
    );
    expect(linkedIn.length).toBeGreaterThanOrEqual(6);
  });

  it("une enseigne est contre un mur ou le parapet d'un toit, jamais en l'air", () => {
    for (const seed of [1, 2, 3]) {
      const { halls, signs = [] } = map("street", seed);
      for (const { x, z, y, high, to } of signs) {
        const [dx, dz] = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[to];
        const [i, j] = [Math.floor(x + dx!), Math.floor(z + dz!)];
        // (un étage, sa dalle comprise, et le parapet)
        const tops = halls
          .filter(
            (one) =>
              !["alley/roof", "alley/lane"].includes(one.dress) &&
              i >= one.x &&
              i < one.x + one.w &&
              j >= one.z &&
              j < one.z + one.d,
          )
          .map(
            ({ level = 0, tall = 1, top = "terrace" }) =>
              STOREY * (level + tall) + (top === "terrace" ? 0.9 : 0),
          );
        expect(y + high / 2).toBeLessThanOrEqual(Math.max(...tops));
      }
    }
  });

  it("la rue est éclairée d'un bout à l'autre", () => {
    for (const seed of [1, 2, 3]) {
      const { things = [], ground } = map("street", seed);
      const lit = things.filter(({ piece, x, z, level = 0 }) => {
        const outside = !map("street", seed).halls.some(
          (one) =>
            x > one.x && x < one.x + one.w && z > one.z && z < one.z + one.d,
        );
        return level === 0 && outside && /reverbere|applique/.test(piece);
      });
      // (une lampe par carré de 14 m, au moins)
      expect(lit.length).toBeGreaterThan((ground!.w * ground!.d) / 200);
    }
  });

  it("ce qui est au mur a un mur derrière lui", () => {
    for (const shape of SHAPES) {
      const plan = map(shape, 1);
      const lattice = new Lattice(plan);
      for (const one of plan.things ?? []) {
        if (objectOf(one.piece)!.hold === "wall") {
          expect(hangs(lattice, one), one.piece).toBe(true);
        }
      }
    }
  });

  it("chaque enseigne garde ses proportions, sans s'étaler", () => {
    const signs = SHAPES.flatMap((shape) =>
      [1, 2].flatMap((seed) => map(shape, seed).signs ?? []),
    );
    expect(signs.length).toBeGreaterThan(3);
    for (const { image, wide, high } of signs) {
      expect(high, image).toBeGreaterThan(0.2);
      expect(wide / high, image).toBeGreaterThan(1.5);
    }
  });

  it("les autres sols n'en montrent rien", () => {
    expect(EXTENTS).toContain(40);
    for (const soil of [
      "town",
      "tower",
      "castle",
      "planet",
      "manor",
    ] as const) {
      const names = namesIn(map("street", 1, soil));
      expect(names.filter((one) => eraIn(one) === "alley")).toEqual([]);
    }
  });

  it.each(SHAPES)(
    "finie, elle a un mur qui pivote : %s",
    (shape) => {
      const plan = invent({ shape, soil: "alley", extent: 40 }, 2);
      expect(inspect(plan).faults).toEqual([]);
      expect(kindsIn(plan)).toContain("secret");
    },
    60_000,
  );

  it("ses noms se passent d'élision : jamais « de » devant une voyelle", () => {
    const names = Array.from({ length: 400 }, (_, seed) =>
      nameOf(new Dice(seed + 1), "street", 40, "alley"),
    );
    expect(names.filter((one) => / de [aeiouyéèêh]/i.test(one))).toEqual([]);
  });
});
