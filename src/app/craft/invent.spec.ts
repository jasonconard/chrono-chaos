import type { Blueprint } from "./blueprint";
import { inspect } from "./check";
import { FULL } from "./model";
import { EXTENTS, SHAPES, type Wish, anyWish, invent } from "./invent";
import { weightOf } from "./invent/weight";
import { LONGEST_MAP_NAME, readBlueprint } from "./read";

const wish = (more: Partial<Wish> = {}): Wish => ({
  ...{ shape: "street", soil: "town", extent: 40 },
  ...more,
});
const saved = (plan: Blueprint): unknown => JSON.parse(JSON.stringify(plan));

describe("une carte au hasard", () => {
  it("redonne la même carte pour la même graine, une autre sinon", () => {
    const [one, same, other] = [7, 7, 8].map((seed) => invent(wish(), seed));
    expect(same).toEqual(one);
    expect(other!.halls).not.toEqual(one!.halls);
    expect(other!.name).not.toBe(one!.name);
  });

  const all = SHAPES.flatMap((shape) =>
    EXTENTS.map((extent) => ({ shape, extent })),
  );
  it.each(all)(
    "est prête à jouer dans tous les modes : $shape de $extent m",
    ({ shape, extent }) => {
      for (const seed of [1, 2]) {
        const plan = invent(wish({ shape, extent }), seed);
        const { faults, modes } = inspect(plan);
        expect(faults).toEqual([]);
        expect(modes).toHaveLength(11);
        const { w, d } = plan.ground!;
        expect(Math.max(w, d)).toBe(extent);
        expect(plan.name.length).toBeLessThanOrEqual(LONGEST_MAP_NAME);
        expect(weightOf(plan)).toBeLessThan(0.86 * FULL);
        // Un ami la reçoit telle quelle
        expect(readBlueprint(saved(plan))).toEqual(saved(plan));
      }
    },
    20_000,
  );

  it("prend le sol demandé, et ce qu'on voit au loin avec", () => {
    const { mood } = invent(wish({ soil: "castle" }), 3);
    expect(mood?.horizon).toBe("castle");
  });

  it("tire toutes les formes et tous les sols, à la taille d'une partie", () => {
    const wishes = Array.from({ length: 200 }, (_, seed) => anyWish(seed));
    expect(new Set(wishes.map((one) => one.shape)).size).toBe(SHAPES.length);
    expect(new Set(wishes.map((one) => one.soil)).size).toBe(6);
    expect(new Set(wishes.map((one) => one.extent))).toEqual(new Set([40, 60]));
  });
});
