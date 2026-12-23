import { FIGHT } from "./fighter";
import { Nav } from "./nav";
import { castRay } from "./ray";
import { Block, Spot } from "./room";
import { CASTLE, LEVELS } from "./castle";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const { kits = [] } = CASTLE;
/** Des parties entières : laisser le temps à un ordinateur occupé (ms) */
const LONG = 30_000;
const AXES = [0, 1, 2] as const;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(CASTLE.blocks);
type Place = Omit<Spot, "yaw">;
const reach = (a: Place, b: Place) => nav.path(a, b, []);
const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, CASTLE.blocks, [], far);
};

describe("le château", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const cut = (a: Block, b: Block) =>
      AXES.every(
        (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
      );
    CASTLE.blocks.forEach((a, i) => {
      expect(AXES.every((k) => a.max[k] > a.min[k])).toBe(true);
      // (des barreaux ou des pieds, eux, ne dessinent rien)
      const bad = CASTLE.blocks
        .slice(i + 1)
        .filter((b) => !a.open && !b.open && cut(a, b));
      expect(bad.map((b) => [a.min, a.max, b.min, b.max])).toEqual([]);
    });
  });

  it("pose les départs et les armes sur un sol où l'on tient", () => {
    for (const { x, y, z } of [...CASTLE.spawns, ...CASTLE.pickups, ...kits]) {
      expect([x, z, nav.heightAt(x, z, y)]).toEqual([
        x,
        z,
        expect.closeTo(y, 1),
      ]);
    }
  });

  it("relie tous les départs à toutes les armes et tous les kits, et retour", () => {
    for (const spawn of CASTLE.spawns) {
      for (const pickup of [...CASTLE.pickups, ...kits]) {
        expect(reach(spawn, pickup)).toBe(true);
        expect(reach(pickup, spawn)).toBe(true);
      }
    }
  });

  it("relie les cachots, la cour et le chemin de ronde", () => {
    const yard = { x: 3, y: 0, z: -2 };
    for (const [x, y, z] of [
      [-2, LEVELS.deep, 0],
      [3, LEVELS.deep, -5],
      [-3, LEVELS.deep, 6],
      [-4.6, 0, -13],
      [-13, 0, -7],
      [16, 0, -5],
      [-14, 0, 9],
      [16, 0, 6],
      [-7, LEVELS.high, -11],
      [0, LEVELS.high, -4.3],
      [-20.4, LEVELS.high, 0],
      [20.4, LEVELS.high, 4],
      [-14, LEVELS.high, -2],
      [16, LEVELS.high, 9.3],
      [-10, LEVELS.high, 15.6],
      [2.4, LEVELS.high, 13],
      [15.9, 7.42, -4],
    ] as const) {
      expect([x, z, nav.heightAt(x, z, y)]).toEqual([
        ...[x, z],
        expect.closeTo(y, 1),
      ]);
      expect([x, y, z, reach(yard, { x, y, z })]).toEqual([x, y, z, true]);
      expect([x, y, z, reach({ x, y, z }, yard)]).toEqual([x, y, z, true]);
    }
  });

  it("garde un autre chemin quand un escalier est bouché", () => {
    const cork = (x: number, y: number, z: number): Block => ({
      look: "crate",
      min: [x - 1, y, z - 1],
      max: [x + 1, y + 2.5, z + 1],
    });
    for (const [at, y, goal] of [
      [[-7.8, -11], -1.8, { x: -2, y: LEVELS.deep, z: 0 }],
      [[7.1, 4], -1.8, { x: -2, y: LEVELS.deep, z: 0 }],
      [[-15.5, -1.2], -1.8, { x: -2, y: LEVELS.deep, z: 0 }],
      [[4.8, -11], 2, { x: -7, y: LEVELS.high, z: -11 }],
      [[-8, 13.6], 2, { x: -20.4, y: LEVELS.high, z: 0 }],
      [[-14.5, 0.8], 2, { x: -20.4, y: LEVELS.high, z: 0 }],
      [[14.5, -13.6], 2, { x: 20.4, y: LEVELS.high, z: 4 }],
      [[16, 10.9], 2, { x: 20.4, y: LEVELS.high, z: 4 }],
    ] as const) {
      const other = new Nav([...CASTLE.blocks, cork(at[0], y, at[1])]);
      const open = other.path({ x: 3, y: 0, z: -2 }, goal, []);
      expect([at, open]).toEqual([at, true]);
    }
  });

  it("laisse tirer entre les barreaux de la galerie, pas à travers un parapet", () => {
    const shot = (x: number, y: number, z: number, dx: number) =>
      castRay({ x, y, z, dx, dy: 0, dz: 0 }, CASTLE.blocks, [], 0.6);
    expect(shot(-6, 4.2, -9, 1)).toBeNull();
    expect(shot(18.2, 4.2, 10.8, 1)).toBeNull();
    expect(shot(21.2, 4.2, 0, 1)?.x).toBeCloseTo(21.6);
  });

  it("n'envoie jamais un bot sur les toits ni dehors", () => {
    nav.eachCell((cell) => {
      expect(Math.abs(nav.x(cell))).toBeLessThan(22);
      expect(Math.abs(nav.z(cell))).toBeLessThan(17);
      const [x, z] = [nav.x(cell), nav.z(cell)];
      // (sauf celui de la chapelle, fait pour ça)
      const chapel = x > 12 && z > -10.4 && z < 3.6;
      expect(nav.height(cell)).toBeLessThan(chapel ? 7.6 : 5.5);
    });
  });

  it("laisse monter à pied sur le toit de la chapelle, et y tenir immobile", () => {
    const world = createWorld(CASTLE);
    const { body } = world.me;
    Object.assign(body, { x: 18.5, y: LEVELS.high, z: 4.6, yaw: 0 });
    const walk = (seconds: number, input: Partial<PlayerInput>) => {
      for (let t = 0; t < seconds; t += DT) {
        stepWorld(world, { ...still, ...input }, DT, () => undefined);
      }
    };
    walk(1.9, { moveY: 1 });
    expect(body.z).toBeLessThan(-0.5);
    // Vers le faîte, à l'ouest, puis plus rien
    walk(0.7, { moveX: -1 });
    walk(0.5, {});
    const { x, y, z } = body;
    expect(y).toBeGreaterThan(6.8);
    walk(1, {});
    expect([body.x, body.y, body.z]).toEqual([x, y, z]);
  });

  it("fait partir les cinq premiers joueurs hors de vue les uns des autres", () => {
    const first = CASTLE.spawns.slice(0, 5);
    first.forEach((a, i) =>
      first.slice(i + 1).forEach((b) => {
        expect([a, b, sees(a, b)]).toEqual([a, b, false]);
      }),
    );
  });

  it(
    "fait vivre une partie sur les trois niveaux",
    () => {
      let kills = 0;
      let picks = 0;
      const time = { deep: 0, yard: 0, high: 0 };
      for (let seed = 1; seed <= 6; seed++) {
        const world = createWorld(CASTLE, {
          bots: ["cowboy", "rosa", "rascasse", "noel", "alba", "juno"],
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
            expect(body.y).toBeGreaterThan(LEVELS.deep - 0.1);
            const level = body.y < -2 ? "deep" : body.y > 3 ? "high" : "yard";
            time[level] += i > 0 ? 1 : 0;
          });
        }
        kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
        expect(Math.min(...far.slice(1))).toBeGreaterThan(15);
        expect(world.fighters[1]!.health).toBeLessThanOrEqual(FIGHT.health);
      }
      expect(kills).toBeGreaterThan(15);
      expect(picks).toBeGreaterThan(4);
      const all = time.deep + time.yard + time.high;
      expect(time.deep / all).toBeGreaterThan(0.05);
      expect(time.high / all).toBeGreaterThan(0.08);
      expect(time.yard / all).toBeGreaterThan(0.25);
    },
    LONG,
  );
});
