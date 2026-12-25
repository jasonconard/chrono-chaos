import { type Blueprint, type Hall, STOREY } from "./blueprint";
import { Lattice } from "./lattice";
import {
  type Ray,
  floorAt,
  groundAt,
  pickAt,
  sideAt,
  soilHigh,
  storeyOf,
  touchAt,
} from "./pick";

const bar: Hall = { x: 0, z: 0, w: 8, d: 6, dress: "saloon" };
const plan = (halls: Hall[], more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Essai", halls, spawns: [], arms: [] },
  ...more,
});
const spot = (x: number, z: number) => ({ x, z });
/** Un regard penché de 45° vers le nord, qui passe par ce point */
const north = (x: number, y: number, z: number): Ray => ({
  from: [x, y + 20, z + 20],
  way: [0, -Math.SQRT1_2, -Math.SQRT1_2],
});
const rounded = (at: { x: number; z: number } | null) =>
  at && [at.x, at.z].map((v) => Math.round(v * 10) / 10);

describe("ce qu'on touche dans la maquette", () => {
  it("trouve le sol de l'étage sous le doigt", () => {
    expect(rounded(floorAt(north(3, 0, 4), 0))).toEqual([3, 4]);
    expect(rounded(floorAt(north(3, STOREY, 4), 1))).toEqual([3, 4]);
    expect(floorAt({ from: [0, 5, 0], way: [0, 0.1, -1] }, 0)).toBeNull();
    // (l'étage est au-dessus de la caméra)
    expect(floorAt({ from: [0, 2, 0], way: [0, -1, 0] }, 1)).toBeNull();
  });

  it("suit le relief en plein air, et garde le sol des salles", () => {
    const ground = { x: 0, z: 0, w: 40, d: 40 };
    const mounds = [
      { x: 20, z: 10, w: 8, d: 8, high: 3.8 },
      { x: 4, z: 20, w: 8, d: 8, high: 2 },
    ] as const;
    const hall = { ...bar, x: 4, z: 4 };
    const lattice = new Lattice(plan([hall], { ground, mounds }));
    const at = (x: number, y: number, z: number, level = 0) =>
      rounded(groundAt(lattice, north(x, y, z), level));
    expect(at(8, 2, 24)).toEqual([8, 24]);
    expect(at(24, 3.8, 14)).toEqual([24, 14]);
    expect(at(24, 3.8, 14, 1)).toEqual([24, 14]);
    // Dans la salle, son sol ; d'en haut, dehors, le sol d'en bas
    expect(at(8, 0, 7)).toEqual([8, 7]);
    expect(at(34, 0, 34, 1)).toEqual([34, 34]);
    // Un plateau d'un étage est au premier, de partout ; un plus bas, non
    const on = (x: number, z: number, level: number) =>
      storeyOf(lattice, spot(x, z), level);
    expect([on(24, 14, 0), on(24, 14, 1), on(24, 14, 2)]).toEqual([1, 1, 2]);
    expect([on(8, 24, 0), on(8, 24, 1), on(8, 24, -1)]).toEqual([0, 0, -1]);
    expect(soilHigh(lattice, spot(24, 14), 0)).toBe(3.8);
    expect(soilHigh(lattice, spot(8, 24), 0)).toBe(2);
    expect(soilHigh(lattice, spot(34, 34), 1)).toBe(0);
    // Sans relief, on reste à l'étage regardé
    const flat = new Lattice(plan([hall], { ground }));
    expect(storeyOf(flat, spot(34, 34), 1)).toBe(1);
    expect(rounded(groundAt(flat, north(8, STOREY, 24), 1))).toEqual([8, 24]);
  });

  it("trouve la salle de cet étage", () => {
    const halls = [
      bar,
      { ...bar, x: 8, tall: 2 as const },
      { ...bar, w: 4, level: 1 },
    ];
    const at = (x: number, z: number, level: number) =>
      pickAt(plan(halls), spot(x, z), level);
    expect(at(1, 1, 0)).toEqual({ kind: "hall", at: 0 });
    expect(at(1, 1, 1)).toEqual({ kind: "hall", at: 2 });
    // Un grand hall se choisit de ses deux étages
    expect([at(9, 1, 0), at(9, 1, 1)]).toEqual([
      { kind: "hall", at: 1 },
      { kind: "hall", at: 1 },
    ]);
    // Entre deux salles, une seule des deux ; sur une terrasse ou dehors, rien
    expect(at(8, 1, 0)).toEqual({ kind: "hall", at: 1 });
    expect([at(6, 1, 1), at(1, 7, 0), at(1, 1, 2)]).toEqual([null, null, null]);
  });

  it("trouve l'escalier avant la salle, en bas comme en haut", () => {
    const flights = [{ x: 0, z: 0, to: "e" as const }];
    const both = plan([bar, { ...bar, level: 1 }], { flights });
    const flight = { kind: "flight", at: 0 };
    expect(pickAt(both, spot(3, 1), 0)).toEqual(flight);
    expect(pickAt(both, spot(3, 1), 1)).toEqual(flight);
    expect(pickAt(both, spot(3, 3), 0)).toEqual({ kind: "hall", at: 0 });
    // Deux escaliers l'un sur l'autre : celui qui part de l'étage regardé
    const two = [...flights, { ...flights[0]!, level: 1 }];
    expect(pickAt({ ...both, flights: two }, spot(3, 1), 1)).toEqual({
      ...{ kind: "flight", at: 1 },
    });
  });

  it("reconnaît le bord d'une salle", () => {
    expect(sideAt(bar, spot(4, 5.6))).toBe("s");
    expect(sideAt(bar, spot(4, 6.6))).toBe("s");
    expect(sideAt(bar, spot(4, 0.2))).toBe("n");
    expect(sideAt(bar, spot(-0.3, 3))).toBe("w");
    expect(sideAt(bar, spot(7.5, 3))).toBe("e");
    // Dans un coin, le plus proche des deux
    expect(sideAt(bar, spot(7.5, 5.8))).toBe("s");
    // Au milieu, ou trop loin
    expect(sideAt(bar, spot(4, 3))).toBeNull();
    expect(sideAt(bar, spot(4, 7))).toBeNull();
    expect(sideAt(bar, spot(10, 5.8))).toBeNull();
  });

  it("ramène le doigt au pied du mur qu'il touche", () => {
    const lattice = new Lattice(plan([bar]));
    const touch = (ray: Ray, ahead = 1) => touchAt(lattice, ray, 0, ahead);
    // Le mur du fond est entier : le sol touché serait 2 m plus loin
    const wall = touch(north(4, 2, 0))!;
    expect(rounded(floorAt(north(4, 2, 0), 0))).toEqual([4, -2]);
    expect(sideAt(bar, wall)).toBe("n");
    expect(pickAt(lattice.plan, wall, 0)).toEqual({ kind: "hall", at: 0 });
    // Le mur du devant est coupé : on touche ce qu'il y a derrière
    expect(rounded(touch(north(4, 2, 6)))).toEqual([4, 4]);
    expect(sideAt(bar, touch(north(4, 0.6, 6))!)).toBe("s");
    // (vu du nord, c'est l'inverse ; sans coupe, tout est entier)
    expect(sideAt(bar, touch(north(4, 2, 6), 0)!)).toBe("s");
    // Au-dessus du mur, rien ne l'arrête
    expect(rounded(touch(north(4, 3.4, 0)))).toEqual([4, -3.4]);
    // Un côté sans mur non plus
    const open = new Lattice(plan([{ ...bar, walls: { n: "none" } }]));
    expect(rounded(touchAt(open, north(4, 2, 0), 0, 1))).toEqual([4, -2]);
  });

  it("choisit la salle du bon côté d'un mur partagé", () => {
    const both = [bar, { ...bar, z: -6 }];
    const lattice = new Lattice(plan(both));
    // (coupé : la salle du fond est devant la caméra)
    const near = touchAt(lattice, north(4, 0.6, 0), 0, 1)!;
    expect(pickAt(lattice.plan, near, 0)).toEqual({ kind: "hall", at: 0 });
    expect(sideAt(bar, near)).toBe("n");
    const far = touchAt(lattice, north(4, 2, 0), 0, 1)!;
    expect(pickAt(lattice.plan, far, 0)).toEqual({ kind: "hall", at: 1 });
  });

  it("choisit un bâtiment, de ses deux étages, et ses murs avant le sol", () => {
    const homes: Partial<Blueprint> = {
      ground: { x: 0, z: -20, w: 40, d: 40 },
      houses: [
        { id: "saloon", x: 10, z: 0 },
        { id: "forge", x: 30, z: 0 },
      ],
    };
    const lattice = new Lattice(plan([bar], homes));
    const at = (x: number, z: number, level: number) =>
      pickAt(lattice.plan, spot(x, z), level);
    expect(at(12, 3, 0)).toEqual({ kind: "house", at: 0 });
    expect(at(12, 3, 1)).toEqual({ kind: "house", at: 0 });
    expect([at(12, 3, 2), at(32, 3, 1)]).toEqual([null, null]);
    expect(at(32, 3, 0)).toEqual({ kind: "house", at: 1 });
    expect(at(1, 1, 0)).toEqual({ kind: "hall", at: 0 });
    // Le mur du fond (z = 1,75) à 2 m de haut : le sol touché serait dehors, au nord
    const back = touchAt(lattice, north(12, 2, 1.75), 0, 1)!;
    expect(rounded(floorAt(north(12, 2, 1.75), 0))![1]).toBeLessThan(0);
    expect(pickAt(lattice.plan, back, 0)).toEqual({ kind: "house", at: 0 });
    expect(rounded(back)).toEqual([12, 2.1]);
    // À l'étage, on ne touche pas les murs d'en bas
    const up = touchAt(lattice, north(20, STOREY, 6), 1, 1)!;
    expect(rounded(up)).toEqual([20, 6]);
  });

  it("touche les marches d'un escalier, pas le sol derrière", () => {
    const flights = [{ x: 2, z: 0, to: "e" as const }];
    const lattice = new Lattice(plan([bar], { flights }));
    // En haut des marches, le sol touché serait 3 m plus au nord
    const high = touchAt(lattice, north(7.5, 3, 1), 0, 1)!;
    expect(pickAt(lattice.plan, high, 0)).toEqual({ kind: "flight", at: 0 });
    // Les premières marches sont basses : on les touche plus loin
    const low = touchAt(lattice, north(2.5, 1.5, 1.5), 0, 1)!;
    expect(rounded(low)).toEqual([2.5, 0.3]);
  });
});
