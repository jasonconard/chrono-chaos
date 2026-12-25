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

  it("sur le relief : une pente, une fosse, un plateau d'un étage", () => {
    const from = plan({
      halls: [],
      mounds: [
        { x: 4, z: 4, w: 8, d: 8, high: 3.8 },
        { x: 16, z: 4, w: 8, d: 8, high: -3 },
        { x: 4, z: 18, w: 8, d: 8, high: 2 },
      ],
      ramps: [{ x: 12, z: 18, w: 6, d: 8, to: "w" }],
    });
    // Le plateau se rejoint en regardant le rez-de-chaussée comme l'étage
    for (const level of [0, 1]) {
      expect(land(from, 8, 8, level)).toMatchObject({ x: 8, y: STOREY, z: 8 });
      expect(land(from, 20, 8, level)).toMatchObject({ x: 20, y: -3, z: 8 });
      const slope = land(from, 15, 22, level)!;
      expect(slope).toMatchObject({ x: 15, z: 22 });
      expect(slope.y).toBeCloseTo(1);
    }
    // Au pied d'une falaise, à côté
    const foot = land(from, 12.1, 8)!;
    expect(foot.y).toBe(0);
    expect(foot.x).toBeGreaterThan(12.3);
  });

  it("jamais là où l'on glisse, ni dans l'eau profonde ; dans la basse, oui", () => {
    const pools = [
      { x: 4, z: 4, w: 10, d: 10, deep: true as const },
      { x: 18, z: 4, w: 6, d: 6 },
    ];
    const from = plan({ halls: [], pools });
    const bank = land(from, 9, 5)!;
    expect(bank.y).toBe(0);
    expect(bank.z).toBeLessThan(4);
    expect(land(from, 21, 7)).toMatchObject({ x: 21, z: 7 });
    const cliff = plan({
      halls: [],
      mounds: [{ x: 10, z: 10, w: 8, d: 8, high: 3 }],
      ramps: [{ x: 18, z: 10, w: 2, d: 8, to: "w" }],
    });
    const spot = land(cliff, 19, 14)!;
    // (à son pied : la rampe commence à 20)
    expect(spot).toMatchObject({ x: 20, y: 0 });
  });

  it("nulle part dans une carte vide", () => {
    expect(land(plan({ ground: undefined, halls: [] }), 5, 5)).toBeNull();
  });
});
