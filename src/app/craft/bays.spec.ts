import { type Bay, baysOf, setBay, setSide } from "./bays";
import type { Blueprint, Hall, Side } from "./blueprint";
import { Lattice } from "./lattice";
import { GUSTAVE } from "./sample-small";

const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });
const plan = (
  halls: readonly Hall[],
  more: Partial<Blueprint> = {},
): Blueprint => ({
  ...{ version: 1, name: "essai", halls, spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 30, d: 30 },
  ...more,
});
const bays = (plan: Blueprint, at: number, side: Side) =>
  baysOf(plan, new Lattice(plan), at, side);
const brief = (list: readonly Bay[]) =>
  list.map(({ kind, long }) => `${kind} ${long}`).join(", ");
const at = (list: readonly Bay[], cell: number) =>
  list.findIndex((bay) => bay.at === cell);

describe("les travées d'un côté", () => {
  it("se lisent de l'ouest vers l'est, murs compris", () => {
    const south = bays(GUSTAVE, 0, "s");
    expect(brief(south)).toBe(
      "wall 1, glass 2, wall 1, door 2, wall 1, glass 2, wall 1",
    );
    expect(south.map(({ at }) => at)).toEqual([0, 1, 3, 4, 6, 7, 9]);
    expect(south.every(({ auto }) => !auto)).toBe(true);
  });

  it("montrent les ouvertures que l'appareil a faites", () => {
    const west = bays(GUSTAVE, 1, "w");
    expect(west).toEqual([
      { at: 0, long: 2, kind: "wall", auto: true },
      { at: 2, long: 2, kind: "arch", auto: true },
      { at: 4, long: 2, kind: "wall", auto: true },
    ]);
    // (l'autre côté du même mur)
    expect(bays(GUSTAVE, 0, "e")).toContainEqual(west[1]);
  });

  it("coupent un long côté par deux cases, sans enjamber deux voisines", () => {
    expect(brief(bays(GUSTAVE, 2, "s"))).toBe(
      "rail 2, rail 1, none 2, none 2, rail 2, rail 1",
    );
    // Trois cases contre la voisine, puis quatre dehors
    const two = plan([room(4, 4, 7, 4), room(4, 8, 3, 4)]);
    expect(brief(bays(two, 0, "s"))).toBe("door 2, wall 1, wall 2, wall 2");
  });
});

describe("changer une travée", () => {
  it("mure vraiment une ouverture automatique", () => {
    const lattice = new Lattice(GUSTAVE);
    const west = bays(GUSTAVE, 1, "w");
    const shut = setBay(GUSTAVE, lattice, 1, "w", at(west, 2), "wall");
    expect(brief(bays(shut, 1, "w"))).toBe("wall 2, wall 2, wall 2");
    expect(bays(shut, 0, "e").every(({ kind }) => kind === "wall")).toBe(true);
  });

  it("mure aussi la porte que la voisine demandait", () => {
    for (const walls of [
      { e: "door" as const },
      { e: [{ at: 1, kind: "door" as const }] },
      { e: "none" as const },
    ]) {
      const asked = plan([room(4, 4, 6, 4, { walls }), room(10, 4, 6, 4)]);
      const west = bays(asked, 1, "w");
      let shut = asked;
      west.forEach(({ kind }, k) => {
        if (kind !== "wall") {
          shut = setBay(shut, new Lattice(shut), 1, "w", k, "wall");
        }
      });
      for (const [hall, side] of [
        [0, "e"],
        [1, "w"],
      ] as const) {
        expect(
          bays(shut, hall, side).every(({ kind }) => kind === "wall"),
        ).toBe(true);
      }
    }
  });

  it("ne touche pas au reste du côté, ni aux voisines plus loin", () => {
    const lattice = new Lattice(GUSTAVE);
    const next = setBay(GUSTAVE, lattice, 0, "s", 3, "arch");
    expect(brief(bays(next, 0, "s"))).toBe(
      "wall 1, glass 2, wall 1, arch 2, wall 1, glass 2, wall 1",
    );
    expect(next.halls.slice(1)).toEqual(GUSTAVE.halls.slice(1));
    expect(next.halls[0]!.walls!.w).toEqual(GUSTAVE.halls[0]!.walls!.w);
    // Une porte dans un bout de mur, au milieu d'une balustrade
    const porch = plan([
      room(4, 4, 6, 3, { walls: { s: "rail" } }),
      room(12, 4, 6, 4),
    ]);
    const door = setBay(porch, new Lattice(porch), 0, "s", 1, "none");
    expect(brief(bays(door, 0, "s"))).toBe("rail 2, none 2, rail 2");
    const window = setBay(porch, new Lattice(porch), 1, "n", 2, "window");
    expect(brief(bays(window, 1, "n"))).toBe("wall 2, wall 2, window 2");
  });

  it("garde ce qui était demandé, même si rien n'y mène encore", () => {
    // Une porte d'étage donne sur le vide : murée, mais pas oubliée
    const high = plan([
      room(4, 4, 8, 6, {
        ...{ level: 1, walls: { s: [{ at: 1, kind: "door" }] } },
      }),
    ]);
    const south = bays(high, 0, "s");
    expect(brief(south)).toBe("wall 2, wall 2, wall 2, wall 2");
    const next = setBay(high, new Lattice(high), 0, "s", 2, "window");
    const [hall] = next.halls;
    const below = plan([hall!, room(4, 10, 8, 4, { level: 1 })]);
    expect(brief(bays(below, 0, "s"))).toContain("door 2");
  });

  it("laisse un mur d'une seule case, et ce qui n'existe pas", () => {
    const lattice = new Lattice(GUSTAVE);
    expect(setBay(GUSTAVE, lattice, 0, "s", 0, "door")).toBe(GUSTAVE);
    expect(setBay(GUSTAVE, lattice, 0, "s", 12, "door")).toBe(GUSTAVE);
  });
});

describe("changer tout un côté", () => {
  it("espace les ouvertures, au milieu", () => {
    const next = setSide(GUSTAVE, new Lattice(GUSTAVE), 0, "s", "window");
    expect(brief(bays(next, 0, "s"))).toBe(
      "wall 1, window 2, wall 1, window 2, wall 1, window 2, wall 1",
    );
  });

  it("met le même genre partout, voisines comprises", () => {
    const shut = setSide(GUSTAVE, new Lattice(GUSTAVE), 1, "w", "wall");
    expect(bays(shut, 0, "e").every(({ kind }) => kind === "wall")).toBe(true);
    const open = setSide(shut, new Lattice(shut), 1, "w", "none");
    expect(brief(bays(open, 1, "w"))).toBe("none 2, none 2, none 2");
    // (la voisine garde ses deux cases qui donnent dehors)
    expect(bays(open, 0, "e").at(-1)).toMatchObject({ at: 6, kind: "wall" });
  });

  it("ne met pas de porte à cheval sur deux voisines", () => {
    const two = plan([
      room(4, 4, 7, 4),
      room(4, 8, 3, 4, { walls: { n: "arch" } }),
    ]);
    const next = setSide(two, new Lattice(two), 0, "s", "door");
    expect(brief(bays(next, 0, "s"))).toBe(
      "door 2, wall 1, wall 1, door 2, wall 1",
    );
  });
});
