import { createWorld, stepWorld } from "../sim/world";
import type { Blueprint, Hall, Mound } from "./blueprint";
import { Floor } from "./auto";
import { buildRoom, shiftOf } from "./build-room";
import { type Report, inspect } from "./check";
import { conflictOf } from "./conflicts";
import { Lattice } from "./lattice";
import { packed } from "./mask";
import { pitsOf } from "./pits";
import { readBlueprint } from "./read";
import { reliefOf } from "./relief";
import { repair, repairAll } from "./repair";

const SIZE = { w: 40, d: 32 } as const;
const plan = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Vallon", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, ...SIZE },
  ...more,
});
const pit = (high: Mound["high"], more: Partial<Mound> = {}): Mound => ({
  ...{ x: 12, z: 10, w: 12, d: 10, high },
  ...more,
});
const pits = (map: Blueprint) => pitsOf(new Floor(map));
const kinds = ({ faults }: Report) => faults.map(({ kind }) => kind);
const pitIn = (map: Blueprint) =>
  inspect(map).faults.find(({ kind }) => kind === "pit")!;
const soft = (test: (x: number, z: number) => boolean) =>
  packed(
    Uint8Array.from({ length: SIZE.w * SIZE.d }, (_, k) =>
      test((k % SIZE.w) + 0.5, Math.floor(k / SIZE.w) + 0.5) ? 1 : 0,
    ),
  );
const same = (map: Blueprint) => {
  expect(conflictOf(map)).toBeNull();
  expect(readBlueprint(JSON.parse(JSON.stringify(map)))).toEqual(map);
};

/** Un bot commence là ; rend le plus haut où il est monté en 40 secondes */
function climbs(map: Blueprint, x: number, z: number): number {
  const room = buildRoom({ ...map, spawns: [{ x: 3, z: 3 }] });
  const [dx, dz] = shiftOf(new Lattice(map));
  const world = createWorld(room, { bots: ["cowboy"], seed: 3 });
  world.me.safe = Infinity;
  const { body } = world.fighters[1]!;
  const y = reliefOf(map).heightAt(x, z);
  Object.assign(body, { x: x + dx, y, z: z + dz });
  const still = {
    ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
    ...{ jump: false, fire: false, reload: false },
  };
  let high = -Infinity;
  for (let k = 0; k < 40 * 60; k++) {
    stepWorld(world, still, 1 / 60, () => undefined);
    high = Math.max(high, body.y);
  }
  return high;
}

describe("une fosse sans issue", () => {
  it.each([-1, -2, -3] as const)("se signale, à %i m", (high) => {
    const map = plan({ mounds: [pit(high)] });
    const [found, ...more] = inspect(map).faults.filter(
      ({ kind }) => kind === "pit",
    );
    expect(more).toEqual([]);
    expect(found).toMatchObject({ kind: "pit", blocks: [] });
    const { x, z } = found!.at!;
    expect([Math.abs(x - 18) < 1.1, Math.abs(z - 15) < 1.1]).toEqual([
      ...[true, true],
    ]);
  });

  it("ne se signale plus dès qu'on peut en ressortir", () => {
    const ramp = { x: 12, z: 12, w: 6, d: 3, to: "w" } as const;
    expect(pits(plan({ mounds: [pit(-3)], ramps: [ramp] }))).toEqual([]);
    const eased = soft((x, z) => x > 9 && x < 15 && z > 11 && z < 19);
    expect(pits(plan({ mounds: [pit(-2)], soft: eased }))).toEqual([]);
    // Un plateau n'est pas une fosse, ni une terrasse d'où l'on redescend
    expect(pits(plan({ mounds: [pit(3)] }))).toEqual([]);
    expect(pits(plan({ mounds: [pit(3.8), pit(2, { x: 24, w: 6 })] }))).toEqual(
      [],
    );
    expect(pits(plan())).toEqual([]);
  });

  it("n'est pas un bassin, profond ou non", () => {
    const pool = { x: 12, z: 10, w: 12, d: 10 };
    expect(pits(plan({ pools: [pool] }))).toEqual([]);
    expect(pits(plan({ pools: [{ ...pool, deep: true }] }))).toEqual([]);
  });

  it("se voit aussi au bas d'une pente trop raide, ou entre des plateaux", () => {
    // (un seul mètre adouci : on y glisse, on ne la remonte pas)
    const steep = soft((x) => x > 11 && x < 13);
    const map = plan({ mounds: [pit(-3)], soft: steep });
    expect(reliefOf(map).steep(12, 14)).toBe(true);
    expect(pits(map)).toHaveLength(1);
    // Un creux dans un plateau qui couvre la carte : il est à zéro, et sans issue
    const mesa = pit(3, { x: 1, z: 1, w: 38, d: 30 });
    const hole = plan({ mounds: [mesa, pit(0)], spawns: [{ x: 5, z: 5 }] });
    // (et le mètre du bord, où l'on tombe aussi)
    expect(pits(hole).map(({ cells }) => cells.size)).toEqual([140, 120]);
    expect(kinds(inspect(hole))).not.toContain("lost");
    const next = repairAll(hole);
    expect(pits(next)).toEqual([]);
    expect(next.spawns[0]).toEqual({ x: 5, z: 5 });
  });

  it("se répare aussi quand il y en a une dans l'autre", () => {
    const inner = pit(-3, { x: 15, z: 13, w: 6, d: 4 });
    const map = plan({ mounds: [pit(-2), inner] });
    expect(pits(map)).toHaveLength(2);
    const next = repairAll(map);
    expect(pits(next)).toEqual([]);
    expect(next.ramps!.length).toBeLessThanOrEqual(2);
    same(next);
  });

  it(
    "se répare par une rampe, et un bot en ressort",
    { timeout: 20000 },
    () => {
      for (const high of [-2, -3] as const) {
        const things = [{ piece: "tonneau", x: 14, z: 15, y: high }];
        const map = plan({ mounds: [pit(high)], things });
        // (sans le tonneau : du dessus, il saute dehors)
        const bare = plan({ mounds: [pit(high)] });
        expect(climbs(bare, 18, 15)).toBeLessThan(high + 1.2);
        const next = repair(map, pitIn(map));
        expect(next.ramps).toHaveLength(1);
        expect(pits(next)).toEqual([]);
        // (rien d'autre n'a changé)
        expect(next.mounds).toEqual(map.mounds);
        expect(next.things).toHaveLength(1);
        expect(next.soft).toBeUndefined();
        same(next);
        expect(climbs(next, 18, 15)).toBeGreaterThan(-0.1);
      }
    },
  );

  it("adoucit son bord s'il n'y a pas la place d'une rampe", () => {
    // (quatre mètres : une rampe de trois mètres de haut n'y tient pas à l'aise)
    const full = Array.from(
      { length: 60 },
      () => ({ x: 30, z: 26, w: 2, d: 2, to: "e" }) as const,
    );
    const map = plan({ mounds: [pit(-2)], ramps: full });
    const next = repair(map, pitIn(map));
    expect(next.soft).toBeDefined();
    expect(next.ramps).toEqual(full);
    expect(pits(next)).toEqual([]);
    same(next);
  });

  it("reste telle quelle si rien ne tient", () => {
    const wall = (x: number, z: number, w: number, d: number): Hall => ({
      ...{ x, z, w, d, dress: "saloon" },
    });
    // Une cour creusée entre quatre salles, à un mètre d'elles
    const map = plan({
      mounds: [pit(-3, { x: 12, z: 10, w: 2, d: 2 })],
      halls: [
        ...[wall(5, 9, 6, 4), wall(15, 9, 6, 4)],
        ...[wall(5, 3, 16, 6), wall(5, 13, 16, 6)],
      ],
    });
    expect(conflictOf(map)).toBeNull();
    const next = repair(map, { kind: "pit", at: { x: 12.5, z: 10.5 } });
    expect(next).toBe(map);
  });
});

describe("réparer une carte en relief", () => {
  it(
    "répare tout d'un coup, sans rien casser d'autre",
    { timeout: 20000 },
    () => {
      const hall: Hall = {
        ...{ x: 28, z: 3, w: 8, d: 7, dress: "saloon" },
        walls: { s: "door" },
      };
      const map = plan({
        mounds: [pit(-3), pit(-1, { x: 3, z: 22, w: 8, d: 6 })],
        halls: [hall],
        fences: [{ x: 28, z: 28, along: "x", long: 6 }],
        paint: packed(new Uint8Array(SIZE.w * SIZE.d).fill(3)),
      });
      const next = repairAll(map);
      expect(inspect(next).faults).toEqual([]);
      expect(next.halls).toEqual(map.halls);
      expect(next.mounds).toEqual(map.mounds);
      expect(next.fences).toEqual(map.fences);
      expect(next.paint).toBe(map.paint);
      expect(next.ramps).toHaveLength(2);
      same(next);
    },
  );
});

describe("un point hors d'atteinte", () => {
  const top = pit(3.8);

  it("est sur un plateau sans accès, jusqu'à ce qu'on y monte", () => {
    const map = plan({ mounds: [top], spawns: [{ x: 18, z: 15, level: 1 }] });
    const lost = inspect(map).faults.find(({ kind }) => kind === "lost");
    expect(lost).toMatchObject({ pick: { kind: "spawn", at: 0 } });
    const ramp = { x: 4, z: 12, w: 8, d: 3, to: "e" } as const;
    const linked = { ...map, ramps: [ramp] };
    expect(kinds(inspect(linked))).not.toContain("lost");
    // Réparé, il descend là où l'on va
    const next = repair(map, lost!);
    expect(kinds(inspect(next))).not.toContain("lost");
    expect(next.spawns[0]!.level).toBeUndefined();
  });

  it("l'est aussi au bord d'une falaise, même tout près du sol d'en bas", () => {
    const map = plan({ mounds: [pit(3)], arms: [{ x: 12.3, z: 15, slot: 2 }] });
    expect(kinds(inspect(map))).toContain("lost");
  });

  it("l'est au fond de l'eau, même tout près de la rive", () => {
    const pools = [{ x: 12, z: 10, w: 12, d: 10, deep: true as const }];
    const map = plan({ pools, arms: [{ x: 12.3, z: 15, slot: 2 }] });
    expect(kinds(inspect(map))).toContain("lost");
  });
});
