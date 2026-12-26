import type { Blueprint, Hall } from "./blueprint";
import { Lattice } from "./lattice";

const plan = (halls: readonly Hall[], more: Partial<Blueprint> = {}) =>
  new Lattice({
    ...{ version: 1, name: "essai", halls, spawns: [], arms: [] },
    ground: { x: 0, z: 0, w: 20, d: 20 },
    ...more,
  });
const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });

/** Les raccords d'une ligne, de l'ouest vers l'est ou du nord vers le sud */
const line = (
  lattice: Lattice,
  axis: "x" | "z",
  at: number,
  from: number,
  to: number,
  level = 0,
) =>
  Array.from({ length: to - from }, (_, k) => {
    const [i, j] = axis === "x" ? [from + k, at] : [at, from + k];
    return lattice.edge(level, axis, i, j).kind;
  });

describe("les raccords entre les salles", () => {
  it("ouvre deux salles qui se touchent, au milieu de ce qu'elles partagent", () => {
    const lattice = plan([room(2, 2, 6, 5), room(8, 3, 4, 4)]);
    // (de z = 3 à z = 7 : quatre cases en commun, les deux du milieu s'ouvrent)
    expect(line(lattice, "z", 8, 2, 7)).toEqual([
      ...["wall", "wall", "arch", "arch", "wall"],
    ]);
  });

  it("choisit une porte quand la place est comptée, un mur s'il n'y en a pas", () => {
    const lattice = plan([
      room(2, 2, 3, 3),
      room(5, 4, 3, 3),
      room(2, 5, 3, 3),
    ]);
    // (une seule case en commun)
    expect(lattice.edge(0, "z", 5, 4).kind).toBe("wall");
    expect(line(lattice, "x", 5, 2, 5)).toEqual(["door", "door", "wall"]);
  });

  it("mure ce qui ne donne sur rien", () => {
    const walls = { n: "door", e: "arch" } as const;
    const inside = plan([room(0, 0, 6, 6, { walls })], { ground: undefined });
    expect(line(inside, "x", 0, 0, 6)).toEqual(Array(6).fill("wall"));
    // Au rez-de-chaussée, une porte donne sur le terrain ; à l'étage, sur le vide
    const outside = plan([
      room(4, 4, 6, 6, { walls }),
      room(4, 4, 6, 6, { walls, level: 1 }),
    ]);
    expect(line(outside, "x", 4, 4, 10)).toEqual([
      ...["wall", "wall", "door", "door", "wall", "wall"],
    ]);
    expect(line(outside, "x", 4, 4, 10, 1)).toEqual(Array(6).fill("wall"));
  });

  it("garde les fenêtres qui donnent sur le vide", () => {
    const lattice = plan([
      room(4, 4, 6, 6),
      room(4, 4, 6, 6, { level: 1, walls: { s: [{ at: 1, kind: "window" }] } }),
    ]);
    expect(line(lattice, "x", 10, 4, 10, 1)).toEqual([
      ...["wall", "window", "window", "wall", "wall", "wall"],
    ]);
  });

  it("suit le réglage d'un côté, quel que soit celui des deux qui le porte", () => {
    const cut = [{ at: 0, kind: "arch" }] as const;
    for (const halls of [
      [room(2, 2, 6, 4, { walls: { s: cut } }), room(2, 6, 6, 4)],
      [room(2, 2, 6, 4), room(2, 6, 6, 4, { walls: { n: cut } })],
    ]) {
      expect(line(plan(halls), "x", 6, 2, 8)).toEqual([
        ...["arch", "arch", "wall", "wall", "wall", "wall"],
      ]);
    }
  });

  it("n'ouvre jamais la moitié d'une porte", () => {
    const lattice = plan([
      room(2, 2, 6, 4, { walls: { s: [{ at: 5, kind: "door" }] } }),
      room(2, 6, 6, 4),
    ]);
    expect(line(lattice, "x", 6, 2, 8)).toEqual(Array(6).fill("wall"));
  });
});

describe("les étages", () => {
  it("fait une terrasse bordée d'un muret sur ce que l'étage ne couvre pas", () => {
    const lattice = plan([room(2, 2, 8, 6), room(2, 2, 4, 6, { level: 1 })]);
    expect(lattice.cell(1, 7, 4)?.floor).toBe(true);
    expect(lattice.edge(1, "z", 10, 4).kind).toBe("parapet");
    // (et on y sort depuis la salle voisine)
    expect(line(lattice, "z", 6, 2, 8, 1)).toContain("arch");
    expect(lattice.roofed(1, 7, 4)).toBe(false);
    expect(lattice.roofed(1, 3, 4)).toBe(true);
  });

  it("laisse une cour à ciel ouvert là où le balcon ne passe pas", () => {
    const yard = room(2, 2, 8, 6, { dress: "castle/court" });
    const lattice = plan([yard, room(2, 2, 3, 6, { level: 1 })]);
    expect(lattice.roofed(0, 3, 4)).toBe(true);
    expect(lattice.roofed(0, 7, 4)).toBe(false);
    expect(lattice.cell(1, 7, 4)).toBeNull();
    // (celle qu'on veut en terrasse le reste)
    const deck = plan([{ ...yard, top: "terrace" }]);
    expect(deck.roofed(0, 7, 4)).toBe(true);
  });

  it("laisse un grand hall ouvert sur deux étages, sans plancher au milieu", () => {
    const lattice = plan([
      room(2, 2, 8, 6, { tall: 2 }),
      room(10, 2, 4, 6),
      room(10, 2, 4, 6, { level: 1, walls: { w: "rail" } }),
    ]);
    expect(lattice.roofed(0, 4, 4)).toBe(false);
    expect(lattice.cell(1, 4, 4)?.floor).toBe(false);
    expect(lattice.edge(1, "z", 10, 4).kind).toBe("rail");
  });

  it("perce le plancher au-dessus d'un escalier et le borde, sauf à l'arrivée", () => {
    const lattice = plan(
      [room(2, 2, 10, 10), room(2, 2, 10, 10, { level: 1 })],
      { flights: [{ x: 5, z: 4, to: "n" }] },
    );
    expect(lattice.roofed(0, 5, 6)).toBe(false);
    expect(line(lattice, "x", 4, 5, 7, 1)).toEqual(["none", "none"]);
    expect(line(lattice, "x", 10, 5, 7, 1)).toEqual(["rail", "rail"]);
    expect(line(lattice, "z", 5, 4, 10, 1)).toEqual(Array(6).fill("rail"));
    expect(line(lattice, "z", 7, 4, 10, 1)).toEqual(Array(6).fill("rail"));
  });

  it("laisse arriver un escalier par une porte de la salle voisine", () => {
    const lattice = plan(
      [
        room(2, 8, 6, 2, { level: -1 }),
        room(8, 6, 6, 6, { walls: { w: [{ at: 2, kind: "door" }] } }),
      ],
      { flights: [{ x: 2, z: 8, level: -1, to: "e" }] },
    );
    expect(line(lattice, "z", 8, 6, 12)).toEqual([
      ...["wall", "wall", "door", "door", "wall", "wall"],
    ]);
    // (le trou est dans le terrain, bordé lui aussi)
    expect(lattice.cell(0, 4, 8)).toEqual({ hall: -1, floor: false });
    expect(lattice.edge(0, "x", 4, 8).kind).toBe("rail");
  });

  it("ne met pas de mur au bord du terrain", () => {
    expect(plan([room(2, 2, 4, 4)]).edge(0, "x", 9, 0).kind).toBe("none");
  });

  it("refuse deux salles au même endroit", () => {
    expect(() => plan([room(2, 2, 4, 4), room(4, 4, 4, 4)])).toThrow();
  });
});
