import { type Blueprint, type Era, HORIZONS, STOREY } from "../blueprint";
import { EXTENTS, SHAPES, type Shape, drawn } from "../invent";
import { eraIn } from "../sheets";
import { Dice } from "./dice";

/** Ce qui se casse n'existe qu'au kit du western, et il va partout */
const SHARED = new Set(["vase", "bouteille", "cactus"]);

const plans = new Map<string, Blueprint>();
const map = (shape: Shape, soil: Era, seed: number): Blueprint => {
  const key = `${shape} ${soil} ${seed}`;
  const plan =
    plans.get(key) ?? drawn({ shape, soil, extent: 40 }, new Dice(seed));
  plans.set(key, plan);
  return plan;
};
/** Tout ce que cette carte montre d'un univers : ses salles, ses objets, ses enseignes */
const namesIn = ({ halls, things = [], signs = [] }: Blueprint) => [
  ...halls.map(({ dress }) => dress),
  ...halls.flatMap(({ finish }) => Object.values(finish ?? {})),
  ...things.map(({ piece }) => piece).filter((one) => !SHARED.has(one)),
  ...signs.map(({ image }) => image),
];

describe("une carte au hasard sur du béton", () => {
  it.each(SHAPES)("n'est faite que de bureaux : %s", (shape) => {
    for (const seed of [1, 2, 3, 4]) {
      const plan = map(shape, "tower", seed);
      const others = namesIn(plan).filter((one) => eraIn(one) !== "tower");
      expect(others).toEqual([]);
      expect(plan.halls.length).toBeGreaterThan(0);
      expect(plan.houses).toBeUndefined();
    }
  });

  it("a des façades de verre, et plusieurs sortes de pièces", () => {
    const halls = SHAPES.flatMap((shape) => map(shape, "tower", 1).halls);
    const joints = halls.flatMap(({ walls = {}, upper = {} }) =>
      [...Object.values(walls), ...Object.values(upper)].flatMap((wall) =>
        typeof wall === "string" ? [wall] : wall.map(({ kind }) => kind),
      ),
    );
    expect(joints).toContain("curtain");
    // (une vitrine et des portes battantes sont du western)
    expect(joints).not.toContain("glass");
    expect(joints).not.toContain("swing");
    expect(new Set(halls.map(({ dress }) => dress)).size).toBeGreaterThan(7);
  });

  it("le béton est en haut d'une tour, le bitume dans son vieux quartier", () => {
    expect(map("street", "tower", 1).mood?.horizon).toBe("tower");
    expect(map("street", "alley", 1).mood?.horizon).toBe("alley");
    // (l'avenue, au pied des immeubles, se choisit encore dans l'éditeur)
    expect(HORIZONS).toContain("avenue");
  });

  it("une enseigne est contre un mur ou le garde-corps d'un toit, jamais en l'air", () => {
    for (const seed of [1, 2, 3]) {
      const { halls, signs = [] } = map("street", "tower", seed);
      for (const { x, z, y, high, to } of signs) {
        const [dx, dz] = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[to];
        const [i, j] = [Math.floor(x + dx!), Math.floor(z + dz!)];
        // (un étage, sa dalle comprise ; un garde-corps monte d'un mètre de plus)
        const tops = halls
          .filter(
            (one) =>
              one.dress !== "tower/roof" &&
              i >= one.x &&
              i < one.x + one.w &&
              j >= one.z &&
              j < one.z + one.d,
          )
          .map(
            ({ level = 0, tall = 1, rim }) =>
              STOREY * (level + tall) + (rim === "parapet" ? 1 : 0),
          );
        expect(y + high / 2).toBeLessThanOrEqual(Math.max(...tops));
      }
    }
  });

  it("chaque enseigne garde ses proportions", () => {
    const signs = SHAPES.flatMap((shape) =>
      [1, 2].flatMap((seed) => map(shape, "tower", seed).signs ?? []),
    );
    expect(signs.length).toBeGreaterThan(3);
    for (const { wide, high } of signs) {
      expect(high).toBeGreaterThan(0.2);
      expect(wide / high).toBeGreaterThan(1.5);
    }
  });
});

describe("une carte au hasard sur un autre sol", () => {
  it.each(["town", "castle", "planet", "manor", "alley"] as const)(
    "ne vient pas des bureaux : %s",
    (soil) => {
      const names = namesIn(map("street", soil, 1));
      expect(names.filter((one) => eraIn(one) === "tower")).toEqual([]);
      expect(EXTENTS).toContain(40);
    },
  );
});
