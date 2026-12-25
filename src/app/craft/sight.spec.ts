import type { Ray } from "../sim/ray";
import { type Blueprint, type Hall, STOREY, type Thing } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { Lattice } from "./lattice";
import { Sight } from "./sight";

const wall = "wall" as const;
/** Deux salles côte à côte, un mur entre elles */
const halls: readonly Hall[] = [
  { ...{ x: 10, z: 10, w: 8, d: 6, dress: "saloon" }, walls: { e: wall } },
  { ...{ x: 18, z: 10, w: 8, d: 6, dress: "saloon" }, walls: { w: wall } },
];
const things: readonly Thing[] = [
  { piece: "comptoir", x: 14, z: 11 },
  { piece: "chat", x: 14, z: 11, y: 1.24 },
  { piece: "table-jeu", x: 21, z: 13 },
];
const planOf = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", halls, things, spawns: [], arms: [] },
  ...{ ground: { x: 0, z: 0, w: 36, d: 30 }, ...more },
});
/** Un regard, de ce point à celui-là, en mètres sur la grille */
const look = (
  plan: Blueprint,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
) => {
  const lattice = new Lattice(plan);
  const { blocks } = buildRoom(plan, lattice);
  const [dx, dz] = shiftOf(lattice);
  const way = to.map((v, k) => v - from[k]!);
  const long = Math.hypot(...way);
  const ray: Ray = {
    ...{ x: from[0] + dx, y: from[1], z: from[2] + dz },
    ...{ dx: way[0]! / long, dy: way[1]! / long, dz: way[2]! / long },
  };
  return { sight: new Sight(lattice, blocks), ray };
};
const eye = (x: number, z: number, level = 0) =>
  [x, 1.6 + level * STOREY, z] as const;

describe("ce qu'on vise pendant la visite", () => {
  const aimed = (...way: Parameters<typeof look>) => {
    const { sight, ray } = look(...way);
    const found = sight.aim(ray);
    return found && planOf().things![found.at]!.piece;
  };

  it("est l'objet le plus proche sous le viseur", () => {
    const plan = planOf();
    expect(aimed(plan, eye(14, 14), [14, 0.6, 11])).toBe("comptoir");
    expect(aimed(plan, eye(14, 14), [14, 1.35, 11])).toBe("chat");
    expect(aimed(plan, eye(14, 14), [16.8, 0, 15])).toBeNull();
    const { sight, ray } = look(plan, eye(14, 14), [14, 0.6, 11]);
    expect(sight.aim(ray)!.far).toBeCloseTo(2.8, 0);
  });

  it("a l'étage du sol sculpté : une fosse n'est pas une cave, ni une butte un premier", () => {
    const plan = planOf({
      mounds: [
        { x: 26, z: 18, w: 6, d: 6, high: -3 },
        { x: 2, z: 18, w: 6, d: 6, high: 3 },
        { x: 12, z: 20, w: 6, d: 6, high: STOREY },
      ],
    });
    const levelAt = (x: number, z: number, high: number) => {
      const { sight, ray } = look(plan, [x, high + 1.6, z], [x + 1, high, z]);
      return sight.reach(ray).level;
    };
    expect(levelAt(28, 21, -3)).toBe(0);
    expect(levelAt(4, 21, 3)).toBe(0);
    expect(levelAt(14, 23, STOREY)).toBe(1);
    expect(levelAt(21, 27, 0)).toBe(0);
    // En regardant le ciel du haut d'une butte
    const { sight, ray } = look(plan, [4, 5.4, 21], [5, 7, 21]);
    expect(sight.reach(ray).level).toBe(0);
  });

  it("ne se voit pas à travers un mur, mais bien par une porte", () => {
    expect(aimed(planOf(), eye(16, 13), [21, 0.8, 13])).toBeNull();
    const open = halls.map((hall) => ({ ...hall, walls: {} }));
    const door = [{ at: 2, kind: "door" as const }];
    const doored = [
      { ...open[0]!, walls: { e: door } },
      { ...open[1]!, walls: { w: door } },
    ];
    const plan = planOf({ halls: doored });
    expect(aimed(plan, eye(16, 13), [21, 0.8, 13])).toBe("table-jeu");
  });

  it("n'est pas trop loin", () => {
    expect(aimed(planOf(), eye(25, 13), [21, 0.8, 13])).toBe("table-jeu");
    const far = planOf({ halls: [], things: [{ ...things[2]!, x: 10 }] });
    expect(look(far, eye(21, 13), [10, 0.8, 13]).sight.aim).toBeDefined();
    const { sight, ray } = look(far, eye(21, 13), [10, 0.8, 13]);
    expect(sight.aim(ray)).toBeNull();
  });
});

describe("où se poserait ce qu'on tient", () => {
  const reach = (...way: Parameters<typeof look>) => {
    const { sight, ray } = look(...way);
    return sight.reach(ray);
  };

  it("sur le sol qu'on regarde", () => {
    const at = reach(planOf(), eye(12, 15), [14.5, 0, 13]);
    expect(at).toMatchObject({ level: 0 });
    expect(at.x).toBeCloseTo(14.5);
    expect(at.z).toBeCloseTo(13);
  });

  it("devant le mur qu'on regarde, jamais derrière", () => {
    const at = reach(planOf(), eye(14, 13), [18, 1.8, 13]);
    expect(at.x).toBeGreaterThan(17);
    expect(at.x).toBeLessThan(17.83);
  });

  it("sous le plafond qu'on regarde", () => {
    const at = reach(planOf(), eye(14, 13), [14, 3.4, 12]);
    expect(at.z).toBeCloseTo(12, 0);
    expect(at.level).toBe(0);
  });

  it("à la hauteur qu'on regarde, depuis le sol de l'étage", () => {
    // (le mur est à 17,825)
    const up = (y: number) => reach(planOf(), eye(14, 13), [17.825, y, 13]).up;
    expect(up(1.8)).toBeCloseTo(1.8);
    expect(up(2.8)).toBeCloseTo(2.8);
    expect(up(0.3)).toBeCloseTo(0.3);
    // Le sol, puis le vide au bout du bras
    expect(reach(planOf(), eye(12, 15), [14.5, 0, 13]).up).toBeCloseTo(0);
    expect(reach(planOf(), eye(5, 25), [5, 2.6, 20]).up).toBeCloseTo(2.8);
  });

  it("à six mètres au plus, même en regardant le ciel", () => {
    const sky = reach(planOf(), eye(5, 25), [5, 6, 20]);
    expect(Math.hypot(sky.x - 5, sky.z - 25)).toBeCloseTo(6);
    const far = reach(planOf(), eye(5, 25), [30, 0.2, 25]);
    expect(far.x).toBeCloseTo(11);
  });

  it("en bas, depuis un balcon", () => {
    const up: Hall = {
      ...{ x: 2, z: 20, w: 4, d: 4, level: 1, dress: "saloon" },
      ...{ walls: { e: "rail" }, top: "open" },
    };
    const plan = planOf({ halls: [...halls, up] });
    const at = reach(plan, eye(5.4, 22, 1), [8.4, 0, 22]);
    expect(at.level).toBe(0);
    expect(at.x).toBeCloseTo(8.4, 0);
  });
});

describe("dans un bâtiment", () => {
  // Le mur du fond du saloon est à 1,75 m du nord de son emprise
  const inside = (piece: string, x: number, z: number, more = {}): Blueprint =>
    planOf({
      ...{ halls: [], things: [{ piece, x, z, y: 0.2, ...more }] },
      houses: [{ id: "saloon", x: 8, z: 8 }],
    });

  it("on vise ses meubles, mais pas à travers ses murs", () => {
    const plan = inside("table-jeu", 15, 13);
    const from = (x: number, z: number) => {
      const { sight, ray } = look(plan, eye(x, z), [15, 0.9, 13]);
      return sight.aim(ray);
    };
    expect(from(17, 13)).toMatchObject({ at: 0 });
    // Du nord, derrière le mur du fond
    expect(from(15, 8.5)).toBeNull();
  });

  it("on pose sur son plancher, en bas comme à l'étage", () => {
    const plan = inside("table-jeu", 15, 13);
    const reach = (level: number) => {
      const { sight, ray } = look(plan, eye(17, 13, level), [
        ...([17.5, level * STOREY, 12.2] as const),
      ]);
      return sight.reach(ray);
    };
    expect(reach(0)).toMatchObject({ level: 0 });
    expect(reach(0).up).toBeCloseTo(0.2);
    expect(reach(1).level).toBe(1);
  });
});
