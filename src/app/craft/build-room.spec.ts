import { Nav } from "../sim/nav";
import type { Block, Room } from "../sim/room";
import type { Blueprint, Hall } from "./blueprint";
import { STOREY } from "./blueprint";
import { buildRoom, nearBuilt, settle } from "./build-room";
import { Lattice } from "./lattice";
import { refitted } from "./obstacles";
import { SAMPLES } from "./samples";
import { SHAPES } from "./shapes";

const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });

/** Une maison de deux étages avec une cave, un porche, une terrasse et une grange */
const HOUSE: Blueprint = {
  ...{ version: 1, name: "Maison d'essai" },
  ground: { x: 0, z: 0, w: 24, d: 22 },
  halls: [
    room(4, 4, 10, 10, {
      walls: { s: "door", n: [{ at: 1, kind: "window" }] },
      rim: "rail",
    }),
    room(4, 14, 10, 3, {
      ...{ dress: "porch", rim: "rail" },
      walls: { s: "none", w: "none", e: "rail" },
    }),
    room(4, 4, 6, 10, {
      level: 1,
      walls: { s: "glass", n: [{ at: 2, kind: "window" }] },
    }),
    room(16, 4, 6, 6, { dress: "barn", walls: { s: "arch" } }),
    room(13, 12, 9, 6, { dress: "cellar", level: -1 }),
  ],
  flights: [
    { x: 4, z: 6, to: "n" },
    { x: 15, z: 13, to: "e", level: -1 },
  ],
  things: [
    { piece: "comptoir", x: 9, z: 7, turn: 90 },
    { piece: "tonneau", x: 3, z: 14 },
    { piece: "lustre-roue", x: 8, z: 8, y: 2.6 },
  ],
  spawns: [
    { x: 2, z: 2 },
    { x: 20, z: 20 },
    { x: 11, z: 12 },
    { x: 18, z: 6 },
  ],
  arms: [
    { x: 7, z: 5, slot: 4 },
    { x: 3, z: 16, slot: 2 },
    { x: 8, z: 9, level: 1, slot: 3 },
    { x: 12, z: 20, slot: 5 },
    { x: 20, z: 5, slot: 2 },
    { x: 18, z: 16.5, level: -1, slot: 3 },
  ],
};

const over = (a: Block, b: Block) =>
  [0, 1, 2].every(
    (k) => a.min[k]! < b.max[k]! - 1e-6 && b.min[k]! < a.max[k]! - 1e-6,
  );

/** Les blocs qui se chevauchent, sauf les barreaux (on tire à travers) */
function clashes({ blocks }: Room): string[] {
  const solid = blocks.filter(({ open }) => !open);
  return solid.flatMap((a, i) =>
    solid
      .slice(i + 1)
      .filter((b) => over(a, b))
      .map((b) => `${a.min} ${a.max} / ${b.min} ${b.max}`),
  );
}

const inside = (
  { blocks }: Room,
  x: number,
  y: number,
  z: number,
): Block | undefined =>
  blocks.find(
    ({ min, max, open }) =>
      !open && [x, y, z].every((v, k) => v > min[k]! && v < max[k]!),
  );

describe("une arène tirée d'une carte de modules", () => {
  const built = buildRoom(HOUSE);
  // (le terrain fait 24 × 22 : la grille se décale de 12 et de 11)
  const at = (x: number, z: number) => [x - 12, z - 11] as const;

  it("ne pose jamais deux blocs au même endroit", () => {
    expect(clashes(built)).toEqual([]);
  });

  it("se refait pareille quand seuls les objets changent", () => {
    const { moyenne: before } = SAMPLES;
    const [first, ...rest] = before.things!;
    const moved = { ...first!, x: first!.x + 1, turn: 90 };
    const after = { ...before, things: [...rest, moved], name: "Autre" };
    const lattice = new Lattice(before);
    buildRoom(before, lattice);
    const kept = refitted(lattice, after);
    expect(kept.plan).toBe(after);
    const { blocks, panes } = buildRoom(after, kept);
    const fresh = buildRoom(after);
    expect(blocks).toEqual(fresh.blocks);
    expect(panes).toEqual(fresh.panes);
  });

  it("n'a que des volumes à l'endroit", () => {
    for (const { min, max } of built.blocks) {
      expect(max.every((v, k) => v > min[k]!)).toBe(true);
    }
  });

  it("perce les portes et mure le reste", () => {
    // Le raccord sud s'ouvre d'une porte de deux cases, au milieu
    const [x, z] = at(9, 14);
    expect(inside(built, x, 1, z)).toBeUndefined();
    expect(inside(built, x, 3, z)?.look).toBe("siding");
    expect(inside(built, x - 2.5, 1, z)?.look).toBe("siding");
  });

  it("pose un carreau dans chaque fenêtre et chaque vitre", () => {
    expect(built.panes).toHaveLength(3);
    const [x, z] = at(6, 4);
    expect(built.panes).toContainEqual({
      ...{ x, z, along: "x", y: 1.75, wide: 1.65, high: 1.5 },
    });
    // (sous la fenêtre, le mur)
    expect(inside(built, x, 0.5, z)).toBeDefined();
    expect(inside(built, x, 1.75, z)).toBeUndefined();
  });

  it("met un plancher d'aplomb à chaque étage, et du vide au-dessus de l'escalier", () => {
    const [x, z] = at(8, 9);
    expect(inside(built, x, STOREY - 0.2, z)?.look).toBe("plank");
    const [sx, sz] = at(5, 8);
    expect(inside(built, sx, STOREY - 0.05, sz)?.rise).toBe("z-");
    expect(inside(built, sx, STOREY + 0.5, sz)).toBeUndefined();
  });

  it("garde les objets à l'écart des murs, et laisse passer sous un lustre", () => {
    const [x, z] = at(9, 7);
    expect(inside(built, x, 0.5, z)?.look).toBe("plank");
    const [lx, lz] = at(8, 8);
    expect(inside(built, lx, 2.7, lz)).toBeUndefined();
  });

  it("range les armes pour que chaque emplacement donne celle qu'il dit", () => {
    // Le jeu distribue à tour de rôle : la 1re du set, la 2e... puis on recommence
    const places = built.pickups.map(({ x, z }) => [x + 12, z + 11]);
    expect(places.slice(0, 4)).toEqual([
      ...[
        [3, 16],
        [8, 9],
        [7, 5],
        [12, 20],
      ],
    ]);
    expect(places[4]).toEqual([20, 5]);
  });

  it("laisse les bots aller partout où il y a un sol", () => {
    const nav = new Nav(built.blocks, built.leap);
    const spot = built.spawns[0]!;
    for (const goal of [...built.pickups, ...built.spawns]) {
      const { x, y, z } = goal;
      expect(nav.walkable(x, z, y), JSON.stringify([x, y, z])).toBe(true);
      expect(nav.path(spot, goal, []), JSON.stringify([x, y, z])).toBe(true);
      expect(nav.path(goal, spot, []), JSON.stringify([x, y, z])).toBe(true);
    }
  });
});

describe("un objet posé", () => {
  it("tourne par quarts de tour sans perdre ses mesures", () => {
    const box = [-2, 0, -0.5, 1, 1, 0.5] as const;
    const thing = { piece: "comptoir", x: 10, z: 10 };
    expect(settle(box, thing)).toEqual([
      [8, 0, 9.5],
      [11, 1, 10.5],
    ]);
    expect(settle(box, { ...thing, turn: 90, level: 1 })).toEqual([
      [9.5, STOREY, 9],
      [10.5, STOREY + 1, 12],
    ]);
  });

  it("ne connaît que des formes en ordre", () => {
    for (const { hull, boxes } of Object.values(SHAPES)) {
      for (const box of [...(hull ? [hull] : []), ...boxes]) {
        expect([0, 1, 2].every((k) => box[k]! < box[k + 3]!)).toBe(true);
      }
    }
  });
});

describe("les alentours de ce qui est construit", () => {
  const ground = { x: -5, z: 3, w: 40, d: 30 };
  const bare = { version: 1, name: "", spawns: [], arms: [], ground } as const;
  const near = (more: Partial<Blueprint>) =>
    nearBuilt(new Lattice({ ...bare, halls: [], ...more }));

  it("sont vides sur un terrain nu, bords compris", () => {
    const at = near({});
    for (let j = 3; j <= 33; j++) {
      for (let i = -5; i <= 35; i++) {
        expect(at(i, j)).toBe(false);
      }
    }
  });

  it("entourent salles, escaliers et bâtiments, même au bord", () => {
    const hall = near({
      halls: [{ x: 31, z: 3, w: 4, d: 4, dress: "saloon" }],
    });
    expect([hall(35, 3), hall(29, 9), hall(28, 9), hall(-5, 4)]).toEqual([
      ...[true, true, false, false],
    ]);
    expect(near({ flights: [{ x: 10, z: 10, to: "s" }] })(9, 15)).toBe(true);
    expect(near({ houses: [{ id: "saloon", x: 5, z: 12 }] })(4, 12)).toBe(true);
  });
});
