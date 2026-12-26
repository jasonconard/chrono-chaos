import { Floor, fill } from "../auto";
import {
  type Blueprint,
  type Era,
  type GadgetKind,
  SIDES,
  type Side,
} from "../blueprint";
import { inspect } from "../check";
import { SHAPES, type Shape, drawn, invent } from "../invent";
import { Lattice } from "../lattice";
import { hangs } from "../lots";
import { objectOf } from "../objects";
import { eraIn } from "../sheets";
import { Dice } from "./dice";
import type { Home } from "./homes";
import { Sketch, facing } from "./sketch";
import { VILLA, conservatory, gunroom, mansion, study } from "./villa";

/** Ce que la villa emprunte : ce qui se casse n'est qu'au western, son lit et ses cailloux aussi */
const SHARED = new Set(
  "vase bouteille cruche pasteque lit commode chalit pierre".split(" "),
);

const plans = new Map<string, Blueprint>();
const map = (shape: Shape, seed: number, soil: Era = "manor"): Blueprint => {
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
  const sketch = new Sketch(new Dice(w * 100 + d), 48, 48, VILLA);
  sketch.stamp(facing(make(sketch.dice, w, d), side), 8, 8);
  const plan = sketch.plan("Essai");
  const filled = fill(new Floor(plan), [
    ...(["spawns", "arms", "kits", "areas", "bases"] as const),
  ]);
  return { ...filled, arms: [...filled.arms, ...sketch.baits] };
}
const faultsOf = (home: Home, w: number, d: number): readonly string[] =>
  SIDES.flatMap((side) =>
    inspect(alone(home, w, d, side)).faults.map(
      ({ kind }) => `${w} × ${d} vers ${side} : ${kind}`,
    ),
  );

describe("les bâtisses de la villa", () => {
  it.each([mansion, study, gunroom, conservatory])(
    "$id : on va partout, à toutes les tailles et de tous les côtés",
    (home) => {
      const [[w, d], [wide, deep]] = [home.least, home.most];
      const middle = [Math.floor((w + wide) / 2), Math.floor((d + deep) / 2)];
      const faults = (
        [[w, d], [wide, deep], [w, deep], [wide, d], middle] as const
      ).flatMap(([a, b]) => faultsOf(home, a!, b!));
      expect(faults).toEqual([]);
    },
    60_000,
  );

  it("la grande a un hall de deux étages, sa galerie, et ses trois pièges", () => {
    const plan = alone(mansion, 26, 11);
    const lattice = new Lattice(plan);
    const hall = plan.halls.find(({ tall }) => tall === 2)!;
    expect(hall.dress).toBe("manor/hall");
    // (un garde-corps au bord de la galerie, une porte vers chaque aile)
    expect(lattice.edge(1, "x", 20, 11).kind).toBe("rail");
    expect(lattice.edge(1, "z", 16, 9).kind).toBe("door");
    expect(lattice.edge(1, "z", 26, 9).kind).toBe("door");
    expect([...kindsIn(plan)].sort()).toEqual(["ceiling", "lustre", "secret"]);
    // (le lustre pend dans le hall, pas au-dessus de la galerie)
    const lustre = plan.gadgets!.find(({ kind }) => kind === "lustre")!;
    expect(lustre.z).toBeGreaterThan(hall.z);
  });

  it("la salle du fusil a son arme, et la garde sur la carte", () => {
    for (const home of [gunroom, mansion]) {
      const [w, d] = home.least;
      const [bait] = home.make(new Dice(1), w, d).arms!;
      expect(bait!.slot).toBe(4);
      const { arms } = alone(home, w, d);
      expect(arms).toContainEqual({ ...bait, x: bait!.x + 8, z: bait!.z + 8 });
    }
    const near = map("duel", 1).arms.filter(({ slot }) => slot === 4);
    expect(near.length).toBeGreaterThanOrEqual(2);
  });

  it("deux grandes villas dans la même carte : un seul lustre, un seul piège", () => {
    const sketch = new Sketch(new Dice(1), 48, 48, VILLA);
    sketch.stamp(mansion.make(sketch.dice, 26, 11), 2, 2);
    sketch.stamp(facing(mansion.make(sketch.dice, 26, 11), "n"), 2, 30);
    const plan = sketch.plan("Essai");
    const count = (one: GadgetKind) =>
      kindsIn(plan).filter((kind) => kind === one).length;
    expect([count("ceiling"), count("lustre"), count("secret")]).toEqual([
      ...[1, 1, 2],
    ]);
    const ids = plan.gadgets!.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("la serre n'est que de verre, sauf ses deux portes", () => {
    const [w, d] = conservatory.most;
    const [hall] = conservatory.make(new Dice(1), w, d).halls;
    for (const side of SIDES) {
      const cuts = hall!.walls![side] as readonly { readonly kind: string }[];
      const doors = side === "n" || side === "s" ? 1 : 0;
      expect(cuts.filter(({ kind }) => kind === "door")).toHaveLength(doors);
      expect(cuts.filter(({ kind }) => kind === "curtain").length).toBe(
        cuts.length - doors,
      );
    }
  });
});

describe("une carte au hasard dans l'herbe", () => {
  it.each(SHAPES)("n'est faite que de villa : %s", (shape) => {
    for (const seed of [1, 2]) {
      const plan = map(shape, seed);
      const others = namesIn(plan).filter((one) => eraIn(one) !== "manor");
      expect(others).toEqual([]);
      expect(plan.halls.length).toBeGreaterThan(0);
      expect(plan.houses).toBeUndefined();
    }
  });

  it("a des baies, des fenêtres, et plusieurs sortes de pièces", () => {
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

  it("les autres sols n'en montrent rien", () => {
    for (const soil of ["town", "castle", "planet"] as const) {
      const names = namesIn(map("street", 1, soil));
      expect(names.filter((one) => eraIn(one) === "manor")).toEqual([]);
    }
  });

  it.each(SHAPES)(
    "finie, elle a un mur qui pivote et un plafond qui descend : %s",
    (shape) => {
      const plan = invent({ shape, soil: "manor", extent: 40 }, 2);
      expect(inspect(plan).faults).toEqual([]);
      expect(kindsIn(plan)).toContain("secret");
      expect(kindsIn(plan)).toContain("ceiling");
    },
    60_000,
  );
});
