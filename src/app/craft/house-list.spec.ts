import { Nav } from "../sim/nav";
import type { Block } from "../sim/room";
import { type Blueprint, HALF, STOREY } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { bearerOf, homeOf } from "./contents";
import { inspect } from "./check";
import { HOUSES, housed } from "./house-list";
import { Lattice, houseHome } from "./lattice";
import { addPoint, standing } from "./points";
import { readBlueprint } from "./read";
import { repairAll } from "./repair";
import { sameShell } from "./retouch";
import { place } from "./stamp";

const MAP: Blueprint = {
  ...{ version: 1, name: "Deux maisons" },
  ground: { x: 0, z: 0, w: 40, d: 30 },
  halls: [{ x: 1, z: 1, w: 6, d: 6, dress: "saloon", walls: { s: "door" } }],
  houses: [
    { id: "saloon", x: 8, z: 2 },
    { id: "forge", x: 26, z: 4, turn: 1 },
  ],
  spawns: [{ x: 2, z: 25 }],
  arms: [],
};
const TURNS = [undefined, 1, 2, 3] as const;
const AXES = [0, 1, 2] as const;
const cut = (a: Block, b: Block) =>
  AXES.every((k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6);

describe("les bâtiments d'une carte", () => {
  it("sont huit, dans l'ordre de l'éditeur", () => {
    expect(HOUSES.map(({ name }) => name)).toEqual([
      ...["Saloon", "Hôtel", "Banque", "Église"],
      ...["Grange", "Forge", "Shérif", "Barbier"],
    ]);
  });

  it.each(HOUSES)(
    "$name tient dans ses cases, dans les quatre sens",
    (spec) => {
      for (const turn of TURNS) {
        const { rect, blocks, panes, doors } = housed({
          ...{ id: spec.id, x: 10, z: 20 },
          ...(turn ? { turn } : {}),
        });
        expect(rect).toEqual({
          ...{ x: 10, z: 20 },
          w: turn === 1 || turn === 3 ? spec.d : spec.w,
          d: turn === 1 || turn === 3 ? spec.w : spec.d,
        });
        const [east, south] = [rect.x + rect.w, rect.z + rect.d];
        for (const { min, max } of blocks) {
          expect(min[0]).toBeGreaterThanOrEqual(rect.x + HALF - 1e-6);
          expect(min[2]).toBeGreaterThanOrEqual(rect.z + HALF - 1e-6);
          expect(max[0]).toBeLessThanOrEqual(east - HALF + 1e-6);
          expect(max[2]).toBeLessThanOrEqual(south - HALF + 1e-6);
        }
        const solid = blocks.filter(({ open }) => !open);
        solid.forEach((a, i) =>
          solid.slice(i + 1).forEach((b) => expect(cut(a, b)).toBe(false)),
        );
        expect(panes).toHaveLength(spec.panes.length);
        // On entre par chaque porte, et on monte à l'étage
        const earth: Block = {
          look: "sand",
          min: [0, -1, 0],
          max: [60, 0, 60],
        };
        const nav = new Nav([earth, ...blocks]);
        const from = { x: 2, y: 0, z: 2 };
        for (const { x, z, to } of doors) {
          const [dx, dz] = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] }[
            to
          ]!;
          const inside = { x: x + dx! * 1.2, y: 0.2, z: z + dz! * 1.2 };
          expect(nav.path(from, inside, [])).toBe(true);
        }
        const middle = { x: (rect.x + east) / 2, z: (rect.z + south) / 2 };
        const up = { ...middle, y: STOREY };
        expect(spec.levels === 1 || nav.path(from, up, [])).toBe(true);
      }
    },
  );

  it("possèdent ce qui est dedans, aux deux étages", () => {
    const lattice = new Lattice(MAP);
    const at = (x: number, z: number, level = 0) =>
      homeOf(lattice, { x, z, level });
    expect(at(14, 8)).toBe(houseHome(0));
    expect(at(14, 8, 1)).toBe(houseHome(0));
    expect(at(14, 8, 2)).toBe(null);
    expect(at(28, 6)).toBe(houseHome(1));
    expect(at(28, 6, 1)).toBe(null);
    expect(at(3, 3)).toBe(0);
    expect(at(20, 20)).toBe(null);
    // Une enseigne sur sa façade, au ras de l'emprise
    const sign = { image: "saloon", wide: 1, high: 1, y: 2, to: "s" } as const;
    expect(bearerOf(lattice, { ...sign, x: 14, z: 13.9 }, 0)).toBe(
      houseHome(0),
    );
  });

  it("arrêtent les corps dans l'arène, et on y entre", () => {
    const lattice = new Lattice(MAP);
    const { blocks, panes, home } = buildRoom(MAP, lattice);
    const [dx, dz] = shiftOf(lattice);
    const { panes: glass } = housed(MAP.houses![0]!);
    expect(panes!.length).toBeGreaterThanOrEqual(glass.length);
    const nav = new Nav(blocks, undefined, home);
    const from = { x: 2 + dx, y: 0, z: 25 + dz };
    const to = (x: number, z: number, y: number) => ({
      x: x + dx,
      y,
      z: z + dz,
    });
    expect(nav.path(from, to(14, 9, 0.2), [])).toBe(true);
    expect(nav.path(from, to(14, 9, STOREY), [])).toBe(true);
    expect(nav.heightAt(14 + dx, 9 + dz, STOREY)).toBeCloseTo(STOREY, 1);
  });

  it("portent les points de jeu sur leur plancher", () => {
    const { arms, kits } = {
      arms: [
        { x: 14, z: 9, slot: 2 as const },
        { x: 14, z: 9, level: 1, slot: 3 as const },
        { x: 30, z: 8, slot: 4 as const },
        { x: 30, z: 20, slot: 5 as const },
      ],
      kits: [{ x: 13, z: 12.6, gives: "health" as const }],
    };
    const room = buildRoom({ ...MAP, arms, kits });
    // (la forge a un sol de terre)
    expect(room.pickups.map(({ y }) => y)).toEqual([0.2, STOREY, 0, 0]);
    expect(room.kits![0]!.y).toBe(0.2);
    const added = addPoint(
      MAP,
      new Lattice(MAP),
      { kind: "arm", slot: 2 },
      { x: 14, z: 9, level: 1 },
    );
    expect(added).toMatchObject({ plan: { arms: [{ level: 1 }] } });
    // Sur les marches, ou au-dessus de la trémie, on ne tient pas
    const lattice = new Lattice(MAP);
    const { rect } = housed(MAP.houses![0]!);
    const free = standing(MAP, lattice);
    const hole = { x: rect.x + 4.5, z: rect.z + 2.7 };
    expect(free({ ...hole, level: 0 })).toBe(false);
    expect(free({ ...hole, level: 1 })).toBe(false);
    expect(free({ x: 14, z: 9, level: 0 })).toBe(true);
  });

  it("reçoivent des armes et des soins quand on répare", () => {
    const { plan } = { plan: repairAll({ ...MAP, spawns: [] }) };
    const lattice = new Lattice(plan);
    const homes = [...plan.arms, ...(plan.kits ?? [])].map(
      ({ x, z, level = 0 }) =>
        lattice.homeAt(level, Math.floor(x), Math.floor(z)),
    );
    expect(homes).toContain(houseHome(0));
    expect(inspect(plan).faults).toEqual([]);
  });

  it("ne partagent leurs cases avec personne", () => {
    const over = {
      ...MAP,
      houses: [...MAP.houses!, { id: "bank", x: 19, z: 5 }],
    } as Blueprint;
    expect(() => new Lattice(over)).toThrow();
    const stamp = {
      ...{ w: 4, d: 4, spawns: [], arms: [] },
      halls: [{ x: 0, z: 0, w: 4, d: 4, dress: "saloon" }],
    };
    const put = (x: number, z: number, level = 0) =>
      place(MAP, stamp, { x, z, level });
    expect(put(18, 5)).toEqual({ refused: "occupied" });
    expect(put(18, 5, 1)).toEqual({ refused: "occupied" });
    // (la forge n'a pas d'étage ; et rien n'empêche une cave dessous)
    expect("plan" in put(27, 5, 1)).toBe(true);
    expect("plan" in put(18, 5, -1)).toBe(true);
    expect("plan" in put(21, 5)).toBe(true);
    const steps = {
      ...{ w: 2, d: 6, halls: [], spawns: [], arms: [] },
      flights: [{ x: 0, z: 0, to: "n" as const }],
    };
    expect(place(MAP, steps, { x: 12, z: 5, level: 0 })).toEqual({
      refused: "occupied",
    });
  });

  it("changent l'appareil de la carte, comme ses bords", () => {
    expect(sameShell(MAP, { ...MAP, houses: [...MAP.houses!] })).toBe(false);
    expect(sameShell(MAP, { ...MAP, edges: { n: "void" } })).toBe(false);
    expect(sameShell(MAP, { ...MAP, things: [] })).toBe(true);
  });
});

describe("une carte avec des bâtiments, relue", () => {
  const read = (more: object) => readBlueprint({ ...MAP, ...more });

  it("revient à l'identique, avec ses bords et son horizon", () => {
    const edges = { n: "void", e: "rocks" } as const;
    const mood = { hour: "day", horizon: "castle" } as const;
    const map = { ...MAP, edges, mood };
    expect(readBlueprint(JSON.parse(JSON.stringify(map)))).toEqual(map);
  });

  it("perd un bâtiment, un bord ou un horizon inconnus, sans être refusée", () => {
    const houses = [MAP.houses![0], { id: "gare", x: 20, z: 20 }];
    expect(read({ houses })?.houses).toEqual([MAP.houses![0]]);
    expect(read({ edges: { n: "lava", s: "wall" } })?.edges).toEqual({
      s: "wall",
    });
    expect(read({ edges: { n: "lava" } })).not.toHaveProperty("edges");
    expect(read({ mood: { horizon: "moon" } })).not.toHaveProperty("mood");
  });

  it("est refusée si deux bâtiments se touchent, sortent, ou sont trop nombreux", () => {
    const one = MAP.houses![0]!;
    expect(read({ houses: [one, one] })).toBe(null);
    expect(read({ houses: [{ ...one, x: 0 }] })).toBe(null);
    expect(read({ houses: [{ ...one, x: 30 }] })).toBe(null);
    expect(read({ houses: [{ ...one, turn: 5 }] })).toBe(null);
    expect(read({ houses: [{ ...one, level: 1 }] })).toBe(null);
    expect(read({ ground: undefined })).toBe(null);
    expect(read({ houses: Array(25).fill(one) })).toBe(null);
  });
});
