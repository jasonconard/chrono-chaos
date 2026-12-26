import type { Blueprint } from "./blueprint";
import { Lattice } from "./lattice";
import { worksOf } from "./works";

/** Un bureau de la tour, un saloon derrière, et un chemin dehors */
const plan = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Deux", spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 30, d: 20 },
  halls: [
    {
      ...{ x: 2, z: 2, w: 8, d: 8, dress: "tower/office" },
      walls: { e: [{ at: 1, kind: "door" }] },
    },
    { x: 10, z: 2, w: 8, d: 8, dress: "saloon" },
  ],
  gadgets: [
    { id: 1, kind: "button", x: 6, z: 2.175, to: "s" },
    { id: 2, kind: "button", x: 14, z: 2.175, to: "s" },
    { id: 3, kind: "plate", x: 24.5, z: 12.5 },
    { id: 4, kind: "door", x: 10, z: 4, to: "e" },
    { id: 5, kind: "door", x: 10, z: 4, to: "w" },
  ],
  ...more,
});
const made = (one: Blueprint) => worksOf(one, new Lattice(one))!;

describe("l'allure d'un mécanisme", () => {
  it("est celle de la salle où il est, et dehors celle de la carte", () => {
    const { switches, movers } = made(plan({ mood: { horizon: "castle" } }));
    expect(switches.map(({ style }) => style)).toEqual([
      ...["tower", "town", "castle"],
    ]);
    // (une porte est de l'univers de la salle à qui elle tourne le dos)
    expect(movers.map(({ style }) => style)).toEqual(["tower", "town"]);
  });

  it("une plateforme qui file à découvert, en hauteur, pend à des câbles", () => {
    const deck = (level: number, z: number, far: number) =>
      made(
        plan({
          halls: [
            { x: 2, z: 2, w: 20, d: 6, dress: "tower/office" },
            { x: 2, z: 2, w: 20, d: 6, level: 1, dress: "tower/office" },
          ],
          gadgets: [
            {
              ...{ id: 1, kind: "platform", x: 5, z, level },
              end: { x: 5 + far, z, level },
            },
          ],
        }),
      ).movers[0]!;
    const cradle = deck(1, 9, 12);
    expect(cradle.style).toBe("tower");
    // (jusqu'un peu au-dessus du toit)
    expect(cradle.hung).toBeCloseTo(3.8 + 1.2);
    // Au sol, ou sous un plafond : des rails
    expect(deck(0, 9, 12).hung).toBeUndefined();
    expect(deck(1, 5, 12).hung).toBeUndefined();
  });
});
