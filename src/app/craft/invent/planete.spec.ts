import { Floor, fill } from "../auto";
import {
  type Blueprint,
  type Era,
  type GadgetKind,
  SIDES,
  type Side,
} from "../blueprint";
import { buildRoom } from "../build-room";
import { inspect } from "../check";
import { DRESSES } from "../dresses";
import { SHAPES, type Shape, drawn, invent } from "../invent";
import { Lattice } from "../lattice";
import { hangs } from "../lots";
import { FULL } from "../model";
import { objectOf } from "../objects";
import { LONGEST_MAP_NAME } from "../read";
import { eraIn } from "../sheets";
import { Dice } from "./dice";
import type { Home } from "./homes";
import { nameOf } from "./names";
import { PLANETE, fort, front, hatchery, trench, wreck } from "./planete";
import { Sketch, facing } from "./sketch";
import { weightOf } from "./weight";

/** Ce que la planète emprunte : ce qui se casse n'est qu'au western */
const SHARED = new Set("vase bouteille cruche pasteque lampe".split(" "));

const plans = new Map<string, Blueprint>();
const map = (shape: Shape, seed: number, soil: Era = "planet"): Blueprint => {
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
const dressesIn = ({ halls }: Blueprint) =>
  halls.map(({ dress }) => dress.slice("planet/".length));
const kindsIn = ({ gadgets = [] }: Blueprint): readonly GadgetKind[] =>
  gadgets.map(({ kind }) => kind);
const CAMPS = {
  bunker: ["bunker", "mess", "dorm", "store", "command"],
  ship: ["hull", "nest", "bridge"],
};
/** Ce que ce camp tient en surface */
const held = ({ halls }: Blueprint, camp: keyof typeof CAMPS) =>
  halls.filter(
    ({ dress, level = 0 }) =>
      level >= 0 && CAMPS[camp].some((one) => dress === `planet/${one}`),
  );

/** Cette bâtisse, seule au milieu d'un terrain */
function alone({ make }: Home, w: number, d: number, side: Side = "s") {
  const sketch = new Sketch(new Dice(w * 100 + d), 48, 48, PLANETE);
  sketch.stamp(facing(make(sketch.dice, w, d), side), 8, 8);
  return fill(new Floor(sketch.plan("Essai")), [
    ...(["spawns", "arms", "kits", "areas", "bases"] as const),
  ]);
}
const sizesOf = ({ least: [w, d], most: [wide, deep] }: Home) =>
  [
    ...[[w, d] as const, [wide, deep] as const, [w, deep] as const],
    ...[[wide, d] as const],
    [Math.floor((w + wide) / 2), Math.floor((d + deep) / 2)] as const,
  ] as const;
const HOMES = [front, fort, wreck, trench, hatchery];

describe("les bâtisses de la Planète K", () => {
  it.each(HOMES.flatMap((home) => SIDES.map((side) => ({ home, side }))))(
    "$home.id, vers $side : on va partout, à toutes les tailles",
    ({ home, side }) => {
      const faults = sizesOf(home).flatMap(([w, d]) =>
        inspect(alone(home, w, d, side)).faults.map(
          ({ kind }) => `${w} × ${d} : ${kind}`,
        ),
      );
      expect(faults).toEqual([]);
    },
    60_000,
  );

  it.each(HOMES)("$id : rien n'en traverse un autre", (home) => {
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
  });

  it("le front : un bunker et sa tourelle, une tranchée, un vaisseau, et une grotte dessous", () => {
    const plan = alone(front, ...front.least);
    expect(dressesIn(plan)).toEqual(
      expect.arrayContaining(["bunker", "hull", "bridge", "desert", "cave"]),
    );
    expect(kindsIn(plan)).toEqual(["turret"]);
    expect(plan.gadgets![0]).toMatchObject({ level: 1, to: "s" });
    // (de la réserve à l'autre bout de la grotte, sans remonter)
    const under = plan.halls.filter(({ level }) => level === -1);
    expect(under.map(({ dress }) => dress)).toEqual([
      ...["planet/store", "planet/cave", "planet/cave"],
    ]);
    expect(plan.flights!.filter(({ level }) => level === -1)).toHaveLength(2);
    // La tranchée : des sacs des deux côtés, et le trou du vaisseau au bout
    const lattice = new Lattice(plan);
    const sap = plan.halls.find(({ dress }) => dress === "planet/desert")!;
    expect(lattice.edge(0, "x", sap.x + sap.w - 1, sap.z).kind).toBe("parapet");
    expect(lattice.edge(0, "x", sap.x, sap.z + sap.d).kind).toBe("parapet");
    expect(lattice.edge(0, "z", sap.x + sap.w, sap.z + 1).kind).toBe("none");
  });

  it("le vaisseau a un trou de trois mètres dans le flanc", () => {
    for (const [w, d] of sizesOf(wreck)) {
      const plan = alone(wreck, w, d);
      const [hold] = plan.halls;
      const lattice = new Lattice(plan);
      const south = Array.from(
        { length: hold!.w },
        (_, k) => lattice.edge(0, "x", hold!.x + k, hold!.z + hold!.d).kind,
      );
      expect(south.filter((kind) => kind === "none")).toHaveLength(3);
    }
  });
});

describe("une carte au hasard sur le sable", () => {
  it.each(SHAPES)("n'est faite que de la Planète K : %s", (shape) => {
    for (const seed of [1, 2]) {
      const plan = map(shape, seed);
      const others = namesIn(plan).filter((one) => eraIn(one) !== "planet");
      expect(others).toEqual([]);
      expect(plan.halls.length).toBeGreaterThan(0);
      expect(plan.houses).toBeUndefined();
      expect(plan.mood?.horizon).toBe("planet");
    }
  });

  it.each(SHAPES)("a son bunker et son vaisseau : %s", (shape) => {
    for (const seed of [1, 2, 3]) {
      const plan = map(shape, seed);
      expect(held(plan, "bunker").length, `${seed}`).toBeGreaterThan(0);
      expect(held(plan, "ship").length, `${seed}`).toBeGreaterThan(0);
    }
  });

  it("en duel, chaque camp a le sien, de son côté, et personne n'a la tourelle", () => {
    for (const seed of [1, 2, 3, 4]) {
      const plan = map("duel", seed);
      const half = plan.ground!.w / 2;
      // (l'entrée d'une mine est à qui la trouve : il en reste presque tout du bon côté)
      const [bunker, ship] = (["bunker", "ship"] as const).map((camp) => {
        const halls = held(plan, camp);
        const west = halls.filter(({ x, w }) => x + w / 2 < half);
        return west.length / halls.length;
      });
      expect(Math.abs(bunker! - ship!), `${seed}`).toBeGreaterThan(0.6);
      expect(kindsIn(plan)).not.toContain("turret");
    }
  });

  it("dans une rue ou autour d'une place, une tranchée presque toujours, et une tourelle", () => {
    const all = (["street", "arena"] as const).flatMap((shape) =>
      [1, 2, 3, 4, 5].map((seed) => map(shape, seed)),
    );
    const sapped = all.filter(({ halls }) =>
      halls.some(
        ({ dress, walls }) =>
          dress === "planet/desert" && walls?.n !== undefined,
      ),
    );
    expect(sapped.length).toBeGreaterThanOrEqual(8);
    const armed = all.filter((plan) => kindsIn(plan).includes("turret"));
    expect(armed.length).toBeGreaterThanOrEqual(8);
    armed.forEach((plan) => {
      expect(kindsIn(plan).filter((one) => one === "turret")).toHaveLength(1);
    });
  });

  it("a des meurtrières, des baies, et ni vitrine ni porte battante", () => {
    const halls = SHAPES.flatMap((shape) =>
      [1, 2].flatMap((seed) => map(shape, seed).halls),
    );
    for (const { dress, walls = {}, upper = {}, front: false_ } of halls) {
      expect(false_).toBeUndefined();
      const joints = [...Object.values(walls), ...Object.values(upper)].flatMap(
        (wall) =>
          typeof wall === "string" ? [wall] : wall.map(({ kind }) => kind),
      );
      expect(joints).not.toContain("glass");
      expect(joints).not.toContain("swing");
      if (CAMPS.bunker.includes(dress.slice("planet/".length))) {
        expect(joints, dress).not.toContain("curtain");
      }
    }
    expect(new Set(halls.map(({ dress }) => dress)).size).toBeGreaterThan(9);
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

  it("chaque enseigne garde ses proportions, et tient sous le toit", () => {
    const signs = SHAPES.flatMap((shape) =>
      [1, 2, 3].flatMap((seed) => map(shape, seed).signs ?? []),
    );
    expect(signs.length).toBeGreaterThan(3);
    for (const { image, wide, high } of signs) {
      expect(high, image).toBeGreaterThan(0.2);
      expect(wide / high, image).toBeGreaterThan(1.5);
    }
  });

  it("une fois sur cinq, on y est plus léger, et le nom de la carte le dit", () => {
    const light: string[] = [];
    let low = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { name, mood } = drawn(
        { shape: "duel", soil: "planet", extent: 20 },
        new Dice(seed),
      );
      expect(name.length).toBeLessThanOrEqual(LONGEST_MAP_NAME);
      const told = /^(Apesanteur|Gravité faible|Poids plume) /.test(name);
      expect(told, name).toBe(mood?.gravity === "low");
      low += told ? 1 : 0;
      if (told) light.push(name);
    }
    expect(low).toBeGreaterThanOrEqual(5);
    expect(low).toBeLessThanOrEqual(20);
    expect(new Set(light).size).toBeGreaterThan(low / 2);
  });

  it("les autres sols n'en montrent rien, et y pèsent leur poids", () => {
    for (const soil of [
      ...(["town", "tower", "castle", "alley", "manor"] as const),
    ]) {
      const plan = map("street", 1, soil);
      expect(namesIn(plan).filter((one) => eraIn(one) === "planet")).toEqual(
        [],
      );
      expect(plan.mood?.gravity).toBeUndefined();
    }
  });

  it.each(SHAPES)(
    "finie, elle a un passage secret et tient dans la jauge : %s",
    (shape) => {
      const plan = invent({ shape, soil: "planet", extent: 40 }, 2);
      expect(inspect(plan).faults).toEqual([]);
      expect(kindsIn(plan)).toContain("secret");
      expect(weightOf(plan)).toBeLessThan(0.86 * FULL);
    },
    60_000,
  );

  it("ses noms se passent d'élision : jamais « de » devant une voyelle", () => {
    for (const shape of [...SHAPES, "low" as const]) {
      const names = Array.from({ length: 200 }, (_, seed) =>
        nameOf(new Dice(seed + 1), shape, LONGEST_MAP_NAME, "planet"),
      );
      expect(names.filter((one) => / de [aeiouyéèêh]/i.test(one))).toEqual([]);
      expect(new Set(names).size).toBeGreaterThan(15);
    }
  });

  it("dehors, on trouve de quoi s'abriter ; dedans, chaque salle a un habillage connu", () => {
    const plan = map("street", 1);
    const covers = new Set(PLANETE.covers);
    const found = plan.things!.filter(({ piece }) => covers.has(piece));
    expect(found.length).toBeGreaterThan(3);
    expect(plan.halls.filter(({ dress }) => !DRESSES[dress])).toEqual([]);
  });
});
