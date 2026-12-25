import { Nav } from "../sim/nav";
import type { Block } from "../sim/room";
import { TOWN_HOUSES, type TownHouse } from "../sim/town-houses";
import {
  type Blueprint,
  HALF,
  type House,
  STOREY,
  type Thing,
} from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { bearerOf, homeOf } from "./contents";
import { inspect } from "./check";
import { HOUSES, type HouseId, housed } from "./house-list";
import { Lattice, houseHome } from "./lattice";
import { objectOf } from "./objects";
import { addPoint, standing } from "./points";
import { readBlueprint } from "./read";
import { repairAll } from "./repair";
import { sameShell } from "./retouch";
import { SHAPES } from "./shapes";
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
const OUT = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] } as const;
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

  /** Le bâtiment seul sur son terrain, avec ses meubles */
  const furnished = (house: House): Blueprint => ({
    ...MAP,
    ground: { x: 0, z: 0, w: 60, d: 60 },
    ...{ halls: [], houses: [house], things: housed(house).things },
  });

  it.each(HOUSES)("$name arrive meublé, sans peser trop", (spec) => {
    const { id, w, d, levels, things, triangles, blocks, walls } = spec;
    expect(things.length).toBeGreaterThan(5);
    let furniture = 0;
    for (const { piece, x, z, level = 0, y = 0 } of things) {
      furniture += objectOf(piece)!.triangles;
      expect([x > 0, x < w, z > 0, z < d]).toEqual(Array(4).fill(true));
      expect(level < levels && y >= 0).toBe(true);
    }
    expect(triangles).toBeGreaterThan(furniture + 2000);
    expect(triangles).toBeLessThanOrEqual(16_000);
    // (un pan de mur sur chaque côté, sauf la façade ouverte de la forge)
    const sides = new Set(walls.map(({ side }) => side));
    const all = id === "forge" ? ["s", "w", "e"] : ["n", "s", "w", "e"];
    expect(all.every((side) => sides.has(side as "n"))).toBe(true);
    expect(sides.has("n")).toBe(id !== "forge");
    expect(walls.every(({ block }) => blocks[block])).toBe(true);
  });

  /** Où le kit et la ville diffèrent de plus de 10 cm : rond, plus long, ou plein d'un côté seulement */
  const KNOWN: Partial<Record<HouseId, readonly string[]>> = {
    saloon: ["table-tonneau"],
    bank: ["coffre", "grille-guichet", "porte-coffre"],
    barn: ["ane"],
    // (le soufflet, à côté du fagot)
    forge: ["fagot", "tonneau"],
    barber: ["fauteuil-barbier"],
  };

  it.each(HOUSES)("$name, meublé, se touche comme dans la ville", (spec) => {
    const { shell, furniture } = TOWN_HOUSES[spec.id] as TownHouse;
    const [here, there] = [spec.blocks[0]!.min, shell[0]!.min];
    const house = { id: spec.id, x: 10, z: 20 };
    const plan = furnished(house);
    const [dx, dz] = shiftOf(new Lattice(plan));
    const back: readonly number[] = [
      10 + dx + here[0] - there[0],
      20 + dz + here[2] - there[2],
    ];
    const floor = (
      { min, max }: Block,
      [x, z]: readonly number[] = [0, 0],
    ): number[] => [
      ...[min[0] - x!, min[2] - z!, max[0] - x!, max[2] - z!],
      Math.floor(min[1] / STOREY + 0.1),
    ];
    const { blocks } = buildRoom(plan);
    const bare = buildRoom({ ...plan, things: [] }).blocks.length;
    const mine = blocks.slice(0, -bare).map((one) => floor(one, back));
    const town = furniture.map((one) => floor(one));
    // Un point pris dans un bloc est, à 10 cm près, dans un bloc de l'autre
    const alone = (from: readonly number[][], to: readonly number[][]) =>
      from.filter(([x0, z0, x1, z1, y]) =>
        [0.05, 0.5, 0.95].some((a) =>
          [0.05, 0.5, 0.95].some((b) => {
            const [x, z] = [x0! + (x1! - x0!) * a, z0! + (z1! - z0!) * b];
            return !to.some(
              ([a0, b0, a1, b1, low]) =>
                [x > a0! - 0.1, x < a1! + 0.1].every(Boolean) &&
                [z > b0! - 0.1, z < b1! + 0.1].every(Boolean) &&
                low === y,
            );
          }),
        ),
      );
    const names = [...alone(town, mine), ...alone(mine, town)].map(
      ([x0, z0, x1, z1]) => {
        const [x, z] = [(x0! + x1!) / 2, (z0! + z1!) / 2];
        const far = (one: Thing) =>
          Math.hypot(
            one.x + there[0] - here[0] - x,
            one.z + there[2] - here[2] - z,
          );
        return spec.things
          .filter(({ piece }) => SHAPES[piece])
          .sort((a, b) => far(a) - far(b))[0]!.piece;
      },
    );
    expect([...new Set(names)].sort()).toEqual(KNOWN[spec.id] ?? []);
  });

  it.each(HOUSES)(
    "$name, meublé, se tourne sans chevauchement, et tout s'y rejoint",
    (spec) => {
      for (const turn of TURNS) {
        const house: House = {
          ...{ id: spec.id, x: 10, z: 20 },
          ...(turn ? { turn } : {}),
        };
        const { rect, things, doors } = housed(house);
        for (const { x, z } of things) {
          expect(x > rect.x && x < rect.x + rect.w).toBe(true);
          expect(z > rect.z && z < rect.z + rect.d).toBe(true);
        }
        const plan = furnished(house);
        const { blocks, home } = buildRoom(plan);
        const solid = blocks.filter(({ open, edge }) => !open && !edge);
        solid.forEach((a, i) =>
          solid.slice(i + 1).forEach((b) => expect(cut(a, b)).toBe(false)),
        );
        const nav = new Nav(blocks, undefined, home);
        const [dx, dz] = shiftOf(new Lattice(plan));
        const spots = doors.map(({ x, z, to }) => {
          const [i, j] = OUT[to];
          return { x: x + dx + i, y: 0, z: z + dz + j };
        });
        const middle = { x: rect.x + rect.w / 2, z: rect.z + rect.d / 2 };
        if (spec.levels > 1) {
          spots.push({ x: middle.x + dx, y: STOREY, z: middle.z + dz });
        }
        for (const from of spots) {
          for (const to of spots) {
            expect(nav.path(from, to, [])).toBe(true);
          }
        }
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
