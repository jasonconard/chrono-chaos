import type { Block } from "../sim/room";
import type { Blueprint, Hall, Thing } from "./blueprint";
import { STOREY } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { fits, landing } from "./landing";
import { Lattice } from "./lattice";

const room: Hall = {
  ...{ x: 10, z: 10, w: 8, d: 6, dress: "saloon" },
  walls: { s: "door", n: "wall", e: "wall", w: "wall" },
};
const plan = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", halls: [room], spawns: [], arms: [] },
  ...{ ground: { x: 0, z: 0, w: 30, d: 30 }, ...more },
});
/** Où l'on arrive, rendu en mètres sur la grille */
const land = (from: Blueprint, x: number, z: number, level = 0) => {
  const lattice = new Lattice(from);
  const { blocks } = buildRoom(from, lattice);
  const [dx, dz] = shiftOf(lattice);
  const at = landing(lattice, blocks, { x, z }, level);
  return at && { x: at.x - dx, y: at.y, z: at.z - dz, blocks, at };
};
const free = (one: { blocks: readonly Block[]; at: object } | null) =>
  !!one && fits(one.blocks, one.at as { x: number; y: number; z: number });

describe("où l'on arrive dans sa carte", () => {
  it("là où l'on regarde, si la place est libre", () => {
    const one = land(plan(), 14.2, 13.1);
    expect(one).toMatchObject({ y: 0 });
    expect(one!.x).toBeCloseTo(14.2);
    expect(one!.z).toBeCloseTo(13.1);
  });

  it("à côté d'un mur ou d'un meuble, jamais dedans", () => {
    const things: Thing[] = [{ piece: "comptoir", x: 14, z: 13 }];
    for (const [x, z] of [
      [10, 12],
      [14, 13],
      [17.9, 15.9],
    ] as const) {
      const one = land(plan({ things }), x, z);
      expect(free(one)).toBe(true);
      expect(Math.hypot(one!.x - x, one!.z - z)).toBeLessThan(1.6);
    }
  });

  it("à l'étage regardé, même loin de la salle qui s'y trouve", () => {
    const up: Hall = { ...room, level: 1, walls: {} };
    const one = land(plan({ halls: [room, up] }), 2, 2, 1);
    expect(one!.y).toBeCloseTo(STOREY);
    expect(one!.x).toBeGreaterThan(10);
    expect(free(one)).toBe(true);
  });

  it("à un autre étage, s'il n'y a aucun sol à celui-là", () => {
    expect(land(plan(), 14, 13, 2)).toMatchObject({ y: 0 });
    const cellar: Hall = { ...room, level: -1, walls: {} };
    const deep = land(
      plan({ ground: undefined, halls: [cellar] }),
      ...([14, 13, 0] as const),
    );
    expect(deep!.y).toBeCloseTo(-STOREY);
  });

  it("nulle part dans une carte vide", () => {
    expect(land(plan({ ground: undefined, halls: [] }), 5, 5)).toBeNull();
  });
});
