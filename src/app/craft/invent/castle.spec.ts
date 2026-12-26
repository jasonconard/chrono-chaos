import { Floor, fill } from "../auto";
import { type Blueprint, type Era, SIDES } from "../blueprint";
import { inspect } from "../check";
import { SHAPES, type Shape, drawn, invent } from "../invent";
import { Lattice } from "../lattice";
import { hangs } from "../lots";
import { objectOf } from "../objects";
import { eraIn } from "../sheets";
import { CASTLE, fort, lookout, rampart } from "./castle";
import { Dice } from "./dice";
import type { Home } from "./homes";
import { Sketch, facing } from "./sketch";

/** Ce que le château emprunte : ce qui se casse n'est qu'au western, son lit et ses cailloux aussi */
const SHARED = new Set(
  "vase bouteille cruche pasteque lit commode chalit pierre".split(" "),
);

const plans = new Map<string, Blueprint>();
const map = (shape: Shape, seed: number, soil: Era = "castle"): Blueprint => {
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

/** Les défauts de cette bâtisse, posée seule au milieu d'un terrain */
function faultsOf({ make }: Home, w: number, d: number): readonly string[] {
  return SIDES.flatMap((side) => {
    const sketch = new Sketch(new Dice(w * 100 + d), 48, 48, CASTLE);
    sketch.stamp(facing(make(sketch.dice, w, d), side), 8, 8);
    const floor = new Floor(sketch.plan("Essai"));
    const { faults } = inspect(
      fill(floor, ["spawns", "arms", "kits", "areas", "bases"]),
    );
    return faults.map(({ kind }) => `${w} × ${d} vers ${side} : ${kind}`);
  });
}

describe("les bâtisses du château", () => {
  it.each([fort, lookout, rampart])(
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

  it("la place forte a deux tours, un chemin de ronde, et sa herse", () => {
    const sketch = new Sketch(new Dice(1), 48, 48, CASTLE);
    sketch.stamp(fort.make(sketch.dice, 26, 10), 8, 8);
    const plan = sketch.plan("Essai");
    const lattice = new Lattice(plan);
    // (d'une tour à l'autre, à l'étage, entre des créneaux)
    expect(lattice.edge(1, "z", 14, 15).kind).toBe("door");
    expect(lattice.edge(1, "z", 28, 15).kind).toBe("door");
    expect(lattice.edge(1, "x", 20, 18).kind).toBe("battlement");
    const { gadgets = [], wires = [] } = plan;
    expect(gadgets.map(({ kind }) => kind)).toContain("gate");
    // (un bouton de chaque côté de la herse, au moins)
    expect(wires.length).toBeGreaterThanOrEqual(2);
  });

  it("deux herses dans la même carte ont chacune leurs boutons", () => {
    const sketch = new Sketch(new Dice(1), 48, 48, CASTLE);
    sketch.stamp(fort.make(sketch.dice, 26, 10), 2, 2);
    sketch.stamp(facing(fort.make(sketch.dice, 26, 10), "n"), 2, 30);
    const { gadgets = [], wires = [] } = sketch.plan("Essai");
    const ids = gadgets.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { id } of gadgets.filter(({ kind }) => kind === "gate")) {
      const from = wires.flatMap((one) =>
        "to" in one && one.to === id ? [one.from] : [],
      );
      expect(from.length).toBeGreaterThanOrEqual(2);
      const near = gadgets.filter((one) => from.includes(one.id));
      const gate = gadgets.find((one) => one.id === id)!;
      near.forEach((one) => expect(Math.abs(one.z - gate.z)).toBeLessThan(4));
    }
  });
});

describe("une carte au hasard sur la neige", () => {
  it.each(SHAPES)("n'est faite que de château : %s", (shape) => {
    for (const seed of [1, 2]) {
      const plan = map(shape, seed);
      const others = namesIn(plan).filter((one) => eraIn(one) !== "castle");
      expect(others).toEqual([]);
      expect(plan.halls.length).toBeGreaterThan(0);
      expect(plan.houses).toBeUndefined();
    }
  });

  it("a des vitraux, des créneaux, et plusieurs sortes de pièces", () => {
    const all = SHAPES.flatMap((shape) => [map(shape, 1), map(shape, 2)]);
    const halls = all.flatMap((one) => one.halls);
    const joints = halls.flatMap(({ walls = {}, upper = {} }) =>
      [...Object.values(walls), ...Object.values(upper)].flatMap((wall) =>
        typeof wall === "string" ? [wall] : wall.map(({ kind }) => kind),
      ),
    );
    expect(joints).toContain("curtain");
    expect(joints).not.toContain("glass");
    expect(joints).not.toContain("swing");
    // (ni fausse façade, ni garde-corps de béton)
    expect(halls.some(({ front }) => front)).toBe(false);
    expect(halls.some(({ rim }) => rim === "parapet")).toBe(false);
    for (const plan of all) {
      const { halls: built } = new Lattice(plan);
      expect(built.some(({ roof }) => roof)).toBe(true);
    }
    expect(new Set(halls.map(({ dress }) => dress)).size).toBeGreaterThan(8);
  });

  it("une place, une rue et un duel ont leur porche et leur herse", () => {
    for (const shape of ["arena", "street", "duel"] as const) {
      const gates = [1, 2, 3].map(
        (seed) =>
          map(shape, seed).gadgets?.filter(({ kind }) => kind === "gate")
            .length ?? 0,
      );
      expect(Math.max(...gates), shape).toBeGreaterThan(0);
    }
    // (chacun la sienne)
    const { gadgets = [] } = map("duel", 1);
    expect(gadgets.filter(({ kind }) => kind === "gate")).toHaveLength(2);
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
    for (const soil of ["town", "tower", "planet"] as const) {
      const names = namesIn(map("street", 1, soil));
      expect(names.filter((one) => eraIn(one) === "castle")).toEqual([]);
    }
  });

  it("finie, elle n'a pas de défaut, et ses mécanismes marchent", () => {
    for (const shape of ["arena", "duel"] as const) {
      const plan = invent({ shape, soil: "castle", extent: 40 }, 2);
      expect(inspect(plan).faults).toEqual([]);
      expect(plan.gadgets!.length).toBeGreaterThan(0);
    }
  }, 60_000);
});
