import { SHAPES, type Wish, anyWish, invent } from "./invent";

const wish = (more: Partial<Wish> = {}): Wish => ({
  ...{ shape: "street", soil: "town", extent: 40 },
  ...more,
});

describe("une carte au hasard", () => {
  it("redonne la même carte pour la même graine, une autre sinon", () => {
    const [one, same, other] = [7, 7, 8].map((seed) => invent(wish(), seed));
    expect(same).toEqual(one);
    expect(other!.halls).not.toEqual(one!.halls);
    expect(other!.name).not.toBe(one!.name);
  });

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
