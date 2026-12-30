import { Floor, fill } from "../auto";
import { type Blueprint, SIDES, type Side } from "../blueprint";
import { buildRoom } from "../build-room";
import { inspect } from "../check";
import { SHAPES, type Shape, drawn, invent } from "../invent";
import { Lattice } from "../lattice";
import { hangs } from "../lots";
import { objectOf } from "../objects";
import { eraIn } from "../sheets";
import { Dice } from "./dice";
import type { Home } from "./homes";
import { nameOf } from "./names";
import { Sketch, facing } from "./sketch";
import { TOKYO, highrise, twins, walkup } from "./tokyo";

/** Ce que la ville emprunte : ce qui se casse n'est qu'au western */
const SHARED = new Set("vase bouteille cruche pasteque lampe".split(" "));

const plans = new Map<string, Blueprint>();
const map = (shape: Shape, seed: number): Blueprint => {
  const key = `${shape} ${seed}`;
  const plan =
    plans.get(key) ??
    drawn({ shape, soil: "karaoke", extent: 40 }, new Dice(seed));
  plans.set(key, plan);
  return plan;
};
const namesIn = ({ halls, things = [], signs = [] }: Blueprint) => [
  ...halls.map(({ dress }) => dress),
  ...halls.flatMap(({ finish }) => Object.values(finish ?? {})),
  ...things.map(({ piece }) => piece).filter((one) => !SHARED.has(one)),
  ...signs.map(({ image }) => image),
];

/** Cette bâtisse, seule au milieu d'un terrain */
function alone({ make }: Home, w: number, d: number, side: Side = "s") {
  const sketch = new Sketch(new Dice(w * 100 + d), 48, 48, TOKYO);
  sketch.stamp(facing(make(sketch.dice, w, d), side), 8, 8);
  return fill(new Floor(sketch.plan("Essai")), [
    ...(["spawns", "arms", "kits", "areas", "bases"] as const),
  ]);
}
const sizesOf = ({ least: [w, d], most: [wide, deep] }: Home) =>
  [
    ...[[w, d] as const, [wide, deep] as const, [w, deep] as const],
    [wide, d] as const,
  ] as const;

describe("les immeubles de Karaoké-chō", () => {
  it.each([twins, highrise, walkup])(
    "$id : on va partout, à toutes les tailles et de tous les côtés",
    (home) => {
      const faults = sizesOf(home).flatMap(([w, d]) =>
        SIDES.flatMap((side) =>
          inspect(alone(home, w, d, side)).faults.map(
            ({ kind }) => `${w} × ${d} vers ${side} : ${kind}`,
          ),
        ),
      );
      expect(faults).toEqual([]);
    },
    60_000,
  );

  it.each([twins, highrise, walkup])(
    "$id : rien n'en traverse un autre, et chaque enseigne a son mur",
    (home) => {
      for (const [w, d] of sizesOf(home)) {
        const plan = alone(home, w, d);
        const solid = buildRoom(plan).blocks.filter(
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
        const lattice = new Lattice(plan);
        for (const one of plan.things ?? []) {
          if (objectOf(one.piece)!.hold === "wall") {
            expect(hangs(lattice, one), `${one.piece} ${w} × ${d}`).toBe(true);
          }
        }
      }
    },
  );

  it("les deux jumeaux se rejoignent au premier et sur leurs toits", () => {
    const plan = alone(twins, ...twins.least);
    const decks = plan.halls.filter(({ dress }) => dress === "karaoke/roof");
    expect(decks.map(({ level }) => level)).toEqual([1, 2]);
    const lattice = new Lattice(plan);
    for (const { x, z, w, level = 0 } of decks) {
      const kind = level > 1 ? "none" : "swing";
      expect(lattice.edge(level, "z", x, z).kind).toBe(kind);
      expect(lattice.edge(level, "z", x + w, z).kind).toBe(kind);
      expect(lattice.edge(level, "x", x + 1, z).kind).toBe("rail");
    }
  });
});

describe("une carte au hasard sur l'asphalte", () => {
  it.each(SHAPES)("n'est faite que de Karaoké-chō : %s", (shape) => {
    for (const seed of [1, 2]) {
      const plan = map(shape, seed);
      const others = namesIn(plan).filter((one) => eraIn(one) !== "karaoke");
      expect(others).toEqual([]);
      expect(plan.halls.length).toBeGreaterThan(0);
      expect(plan.houses).toBeUndefined();
      expect(plan.mood?.horizon).toBe("avenue");
    }
  });

  it("dans une rue, on monte au moins au deuxième, et deux toits sont reliés", () => {
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
    const streets = seeds.map((seed) => map("street", seed).halls);
    const high = streets.filter((halls) =>
      halls.some(({ level = 0, dress }) => level >= 2 && !/roof$/.test(dress)),
    );
    const linked = streets.filter((halls) =>
      halls.some(({ level, dress }) => level === 2 && /roof$/.test(dress)),
    );
    expect(high.length).toBeGreaterThanOrEqual(6);
    expect(linked.length).toBeGreaterThanOrEqual(6);
  });

  it("a des toits plats, des devantures, et bien des sortes de salles", () => {
    const halls = SHAPES.flatMap((shape) =>
      [1, 2].flatMap((seed) => map(shape, seed).halls),
    );
    expect(halls.some(({ front }) => front)).toBe(false);
    expect(halls.some(({ top }) => top === "gable")).toBe(false);
    expect(new Set(halls.map(({ dress }) => dress)).size).toBeGreaterThan(8);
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

  it("la rue est éclairée d'un bout à l'autre", () => {
    for (const seed of [1, 2, 3]) {
      const { things = [], ground, halls } = map("street", seed);
      const lit = things.filter(
        ({ piece, x, z, level = 0 }) =>
          level === 0 &&
          /lampadaire|neon-|distributeurs/.test(piece) &&
          !halls.some(
            (one) =>
              x > one.x && x < one.x + one.w && z > one.z && z < one.z + one.d,
          ),
      );
      expect(lit.length).toBeGreaterThan((ground!.w * ground!.d) / 200);
    }
  });

  it.each(SHAPES)(
    "finie, elle n'a aucun défaut : %s",
    (shape) => {
      for (const seed of [1, 2]) {
        const plan = invent({ shape, soil: "karaoke", extent: 40 }, seed);
        expect(inspect(plan).faults).toEqual([]);
      }
    },
    60_000,
  );

  it("ses noms se passent d'élision : jamais « de » devant une voyelle", () => {
    const names = Array.from({ length: 400 }, (_, seed) =>
      nameOf(new Dice(seed + 1), "street", 40, "karaoke"),
    );
    expect(names.filter((one) => / de [aeiouyéèêh]/i.test(one))).toEqual([]);
  });
});
