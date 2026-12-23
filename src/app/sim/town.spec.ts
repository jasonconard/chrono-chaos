import { FIGHT } from "./fighter";
import { Nav } from "./nav";
import { castRay } from "./ray";
import { Block, Spot } from "./room";
import { TOWN } from "./town";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const AXES = [0, 1, 2] as const;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(TOWN.blocks);
const reach = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  nav.path(a.x, a.z, b.x, b.z, []);
const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, TOWN.blocks, [], far);
};

describe("la ville de western", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const cut = (a: Block, b: Block) =>
      AXES.every(
        (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
      );
    TOWN.blocks.forEach((a, i) => {
      expect(AXES.every((k) => a.max[k] > a.min[k])).toBe(true);
      const bad = TOWN.blocks.slice(i + 1).filter((b) => cut(a, b));
      expect(bad.map((b) => [a.min, a.max, b.min, b.max])).toEqual([]);
    });
  });

  it("pose les départs et les armes sur un sol où l'on tient", () => {
    for (const { x, y, z } of [...TOWN.spawns, ...TOWN.pickups]) {
      expect([x, z, nav.heightAt(x, z)]).toEqual([x, z, expect.closeTo(y, 1)]);
    }
  });

  it("relie tous les départs à toutes les armes, et retour", () => {
    for (const spawn of TOWN.spawns) {
      for (const pickup of TOWN.pickups) {
        expect(reach(spawn, pickup)).toBe(true);
        expect(reach(pickup, spawn)).toBe(true);
      }
    }
  });

  it("laisse entrer dans les huit bâtiments", () => {
    for (const [x, z] of [
      [-7.6, -9.5],
      [5.6, -8],
      [16.3, -9],
      [-3, 8.6],
      [-15, 9],
      [9.4, 9.6],
      [18.6, 8],
      [27, -8],
    ] as const) {
      expect(nav.walkable(x, z)).toBe(true);
      expect(reach({ x: 0, z: 3 }, { x, z })).toBe(true);
    }
  });

  it("fait partir les cinq premiers joueurs hors de vue les uns des autres", () => {
    const first = TOWN.spawns.slice(0, 5);
    first.forEach((a, i) =>
      first.slice(i + 1).forEach((b) => {
        expect([a, b, sees(a, b)]).toEqual([a, b, false]);
      }),
    );
  });

  it("fait vivre une partie : les bots bougent, se trouvent et marquent", () => {
    let kills = 0;
    let picks = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const world = createWorld(TOWN, {
        bots: ["cowboy", "rosa", "rascasse", "noel"],
        seed,
      });
      world.me.safe = Infinity;
      const far = world.fighters.map(() => 0);
      const count = (e: WorldEvent) => (picks += e.type === "pick" ? 1 : 0);
      for (let s = 0; s < 60; s++) {
        const before = world.fighters.map(({ body }) => ({ ...body }));
        for (let i = 0; i < 60; i++) {
          stepWorld(world, still, DT, count);
        }
        world.fighters.forEach(({ body }, i) => {
          const { x, z } = before[i]!;
          far[i]! += Math.hypot(body.x - x, body.z - z);
          expect(body.y).toBeGreaterThan(-0.1);
        });
      }
      kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
      expect(Math.min(...far.slice(1))).toBeGreaterThan(40);
      expect(world.fighters[1]!.health).toBeLessThanOrEqual(FIGHT.health);
    }
    expect(kills).toBeGreaterThan(5);
    expect(picks).toBeGreaterThan(2);
  });
});
