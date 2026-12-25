// @ts-expect-error (les types de Node ne sont pas installés)
import { existsSync } from "node:fs";
import { Nav } from "../sim/nav";
import type { Blueprint, Hall, Rect, Thing } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { DRESSES } from "./dresses";
import { Lattice } from "./lattice";
import { LOTS, type Lot, lotOf, settleLot } from "./lots";
import { objectOf } from "./objects";
import { overlaps, solidsOf } from "./thing-box";
import { ridersOf } from "./things";

const EMPTY: Blueprint = {
  ...{ version: 1, name: "", halls: [], spawns: [], arms: [] },
};
/** Une salle nue, assez grande pour ce lot et de quoi passer à côté */
const bare = ({ w, d }: Lot, more: Partial<Hall> = {}): Blueprint => {
  const side = Math.max(w, d) + 5;
  return {
    ...{ version: 1, name: "essai", spawns: [], arms: [] },
    ground: { x: 0, z: 0, w: side + 6, d: side + 6 },
    halls: [
      {
        ...{ x: 3, z: 3, w: side, d: side, dress: "saloon" },
        walls: { n: "wall", e: "wall", s: "wall", w: "wall" },
        ...more,
      },
    ],
  };
};
/** Le milieu du mur où ce lot aura son dos, après tant de quarts de tour */
const facing = ({ halls: [hall] }: Blueprint, quarters: number) => {
  const { x, z, w, d } = hall!;
  const [cx, cz] = [x + w / 2, z + d / 2];
  return [
    { x: cx, z: z + 2, level: 0 },
    { x: x + w - 2, z: cz, level: 0 },
    { x: cx, z: z + d - 2, level: 0 },
    { x: x + 2, z: cz, level: 0 },
  ][quarters]!;
};
const inside = ({ x, z, w, d }: Rect, one: Thing) =>
  one.x > x && one.x < x + w && one.z > z && one.z < z + d;
/** Deux solides qui se touchent sans être posés l'un sur l'autre */
const clash = (things: readonly Thing[]): string[] =>
  things.flatMap((a, i) =>
    things
      .slice(i + 1)
      .filter(
        (b) =>
          !ridersOf({ ...EMPTY, things }, i).things.includes(
            things.indexOf(b),
          ) &&
          solidsOf(a).some((one) =>
            solidsOf(b).some((other) => overlaps(one, other)),
          ),
      )
      .map((b) => `${a.piece} et ${b.piece}`),
  );

describe("les lots", () => {
  it("il y en a au moins quatorze, chacun avec son nom et son image", () => {
    const names = LOTS.map(({ name }) => name);
    expect(names).toEqual(
      expect.arrayContaining([
        ...["Coin bar", "Table de jeu", "Coin salon", "Chambre"],
        ...["Bureau du shérif", "Cellule", "Guichet", "Réserve", "Écurie"],
        ...["Forge", "Barbier", "Chapelle", "Campement", "Cimetière"],
      ]),
    );
    expect(new Set(names).size).toBe(LOTS.length);
    for (const { id, name, suits, things } of LOTS) {
      expect(lotOf(id)?.name).toBe(name);
      expect(name.length, name).toBeLessThanOrEqual(18);
      const file = `src/assets/editor/lots/${id}.webp`;
      expect(existsSync(file), file).toBe(true);
      expect(suits.filter((one) => !DRESSES[one])).toEqual([]);
      expect(suits.length, id).toBeGreaterThan(0);
      expect(things.filter(({ piece }) => !objectOf(piece))).toEqual([]);
      const odd = things.filter(
        ({ x, y = 0, z }) => !Number.isFinite(x + y + z),
      );
      expect(odd).toEqual([]);
    }
    // Chaque habillage en a au moins un
    const used = new Set(LOTS.flatMap(({ suits }) => suits));
    expect(Object.keys(DRESSES).filter((one) => !used.has(one))).toEqual([]);
  });

  it.each(LOTS.map((lot) => [lot.id, lot] as const))(
    "%s se pose dans les quatre sens, et l'on en fait le tour",
    (_, lot) => {
      const plan = bare(lot);
      const lattice = new Lattice(plan);
      for (const quarters of [0, 1, 2, 3]) {
        const at = facing(plan, quarters);
        const { things, props, refused, rect } = settleLot(
          ...([lattice, lot, at, quarters] as const),
        );
        expect(refused).toBeNull();
        // Rien n'a été laissé de côté, et tout est dans ses cases
        expect(things).toHaveLength(lot.things.length);
        expect(props).toHaveLength(lot.props?.length ?? 0);
        expect([rect.w, rect.d]).toEqual(
          quarters % 2 === 0 ? [lot.w, lot.d] : [lot.d, lot.w],
        );
        expect(things.filter((one) => !inside(rect, one))).toEqual([]);
        expect(clash(things)).toEqual([]);

        const full = { ...plan, things, props };
        const { blocks, leap, home } = buildRoom(full);
        const nav = new Nav(blocks, leap, home);
        const [dx, dz] = shiftOf(new Lattice(full));
        const { x, z, w, d } = plan.halls[0]!;
        const corners = [
          ...[x + 0.8, x + w - 0.8].flatMap((i) =>
            [z + 0.8, z + d - 0.8].map((j) => ({ x: i, z: j })),
          ),
        ].filter(
          (one) =>
            one.x < rect.x ||
            one.x > rect.x + rect.w ||
            one.z < rect.z ||
            one.z > rect.z + rect.d,
        );
        const world = corners.map((one) => ({
          ...{ x: one.x + dx, y: 0, z: one.z + dz },
        }));
        for (const one of world.slice(1)) {
          expect(nav.path(world[0]!, one, [])).toBe(true);
        }
      }
    },
    20_000,
  );

  it.each(LOTS.map((lot) => [lot.id, lot] as const))(
    "%s : ce qu'on casse est posé sur quelque chose",
    (_, { things, props = [] }) => {
      const plan = { ...bare(LOTS[0]!), things, props };
      const held = new Set(things.flatMap((_, k) => ridersOf(plan, k).props));
      const floor = props.flatMap(({ y, size }, k) =>
        Math.abs(y - size[1] / 2) < 0.05 ? [k] : [],
      );
      expect(new Set([...held, ...floor]).size).toBe(props.length);
    },
  );
});

describe("poser un lot", () => {
  const bed = lotOf("chambre")!;

  it("tourne tout seul son dos vers le mur le plus proche", () => {
    const plan = bare(bed);
    const lattice = new Lattice(plan);
    for (const quarters of [0, 1, 2, 3]) {
      const at = facing(plan, quarters);
      const loose = settleLot(lattice, bed, at, null);
      const { things, refused, rect } = settleLot(lattice, bed, at, quarters);
      expect(loose).toEqual({ ...loose, things, refused, rect });
    }
  });

  it("laisse de côté ce qui n'a pas de mur où s'accrocher", () => {
    const plan = bare(bed);
    const { x, z, w, d } = plan.halls[0]!;
    const at = { x: x + w / 2, z: z + d / 2, level: 0 };
    const big = new Lattice(bare({ ...bed, w: 12 }));
    const { things, refused } = settleLot(big, bed, { ...at, z: z + 8 }, 0);
    expect(refused).toBeNull();
    const hung = things.filter(({ piece }) => objectOf(piece)!.hold === "wall");
    expect(hung).toEqual([]);
    expect(things.length).toBeGreaterThan(2);
  });

  it("est refusé dehors s'il n'a pas de sol, et sur ce qui est déjà là", () => {
    const plan = bare(bed);
    const at = facing(plan, 0);
    const off = { x: -9, z: -9, level: 0 };
    expect(settleLot(new Lattice(plan), bed, off, null).refused).toBe(
      "outside",
    );
    // Une salle pleine de tonneaux
    const { x, z, w, d } = plan.halls[0]!;
    const things = Array.from({ length: (w - 1) * (d - 1) }, (_, k) => ({
      ...{ piece: "tonneau", x: x + 1 + (k % (w - 1)) },
      z: z + 1 + Math.floor(k / (w - 1)),
    }));
    const full = new Lattice({ ...plan, things });
    expect(settleLot(full, bed, at, null).refused).toBe("taken");
  });

  it("est refusé quand la carte ne peut plus rien garder", () => {
    const plan = bare(bed);
    const pebble = { piece: "pierre", x: 1, z: 1 };
    const things = Array.from({ length: 1998 }, () => pebble);
    const lattice = new Lattice({ ...plan, things });
    expect(settleLot(lattice, bed, facing(plan, 0), 0).refused).toBe("full");
  });

  it("se pose aussi à l'étage", () => {
    const plan = bare(bed);
    const floors = {
      ...plan,
      halls: [...plan.halls, { ...plan.halls[0]!, level: 1 }],
    };
    const at = { ...facing(plan, 0), level: 1 };
    const { things, props, refused } = settleLot(
      ...([new Lattice(floors), bed, at, 0] as const),
    );
    expect(refused).toBeNull();
    expect(things.every(({ level }) => level === 1)).toBe(true);
    expect(props.every(({ y }) => y > 3.8)).toBe(true);
  });
});
