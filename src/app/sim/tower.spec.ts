import { cramped } from "./collide";
import { Nav } from "./nav";
import { castRay } from "./ray";
import { Block, Spot } from "./room";
import { TOWER } from "./tower";
import { FITTED } from "./tower-fittings";
import { FLOORS, HOLES } from "./tower-shell";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
/** Des parties entières : laisser le temps à un ordinateur occupé (ms) */
const LONG = 60_000;
const AXES = [0, 1, 2] as const;
const [LOW, MID, TOP] = FLOORS;
const kits = TOWER.kits ?? [];
const panes = TOWER.panes ?? [];
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(TOWER.blocks, TOWER.leap);
type Place = Omit<Spot, "yaw">;
const at = (x: number, y: number, z: number): Place => ({ x, y, z });
const reach = (a: Place, b: Place, by = nav) => by.path(a, b, []);
const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, TOWER.blocks, [], far);
};

/** Un point de chaque pièce */
const ROOMS = {
  toiletsWest: at(-17, LOW, -8),
  toiletsEast: at(-11.4, LOW, -10),
  meeting: at(2.8, LOW, -8.4),
  caterer: at(10.4, LOW, -12),
  hall: at(0, LOW, 9),
  party: at(13, LOW, 13),
  atrium: at(0, LOW, 0.4),
  kitchen: at(-13.6, MID, -7.8),
  servers: at(-4, MID, -10.9),
  copier: at(7, MID, -8.4),
  corner: at(17, MID, -9),
  glassWest: at(-16.4, MID, 13),
  glassEast: at(-12, MID, 12),
  openSpace: at(-1.4, MID, 7.6),
  secretary: at(-14, TOP, -8),
  lounge: at(-7, TOP, -8.4),
  boss: at(-12, TOP, 10.4),
  worksNorth: at(8, TOP, -11.4),
  worksSouth: at(7.4, TOP, 10.4),
} as const;

describe("la tour", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const cut = (a: Block, b: Block) =>
      AXES.every(
        (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
      );
    const bad: unknown[] = [];
    TOWER.blocks.forEach((a, i) => {
      if (!AXES.every((k) => a.max[k] > a.min[k])) {
        bad.push([a.min, a.max]);
      }
      for (const b of TOWER.blocks.slice(i + 1)) {
        if (!a.open && !b.open && cut(a, b)) {
          bad.push([a.min, a.max, b.min, b.max]);
        }
      }
    });
    expect(bad).toEqual([]);
  });

  it("pose douze départs, neuf armes et neuf kits sur un sol où l'on tient", () => {
    expect(TOWER.spawns.length).toBe(12);
    expect(TOWER.pickups.length).toBe(9);
    expect(kits.length).toBe(9);
    for (const { x, y, z } of [...TOWER.spawns, ...TOWER.pickups, ...kits]) {
      const height = nav.heightAt(x, z, y);
      expect([x, z, height]).toEqual([x, z, expect.closeTo(y, 1)]);
    }
  });

  it("relie tous les départs à toutes les armes et tous les kits, et retour", () => {
    for (const spawn of TOWER.spawns) {
      for (const goal of [...TOWER.pickups, ...kits]) {
        expect([spawn, goal, reach(spawn, goal)]).toEqual([spawn, goal, true]);
        expect([goal, spawn, reach(goal, spawn)]).toEqual([goal, spawn, true]);
      }
    }
  });

  it("relie toutes les pièces des trois étages, dans les deux sens", () => {
    for (const [name, room] of Object.entries(ROOMS)) {
      const height = nav.heightAt(room.x, room.z, room.y);
      expect([name, height]).toEqual([name, expect.closeTo(room.y, 1)]);
      expect([name, reach(ROOMS.hall, room)]).toEqual([name, true]);
      expect([name, reach(room, ROOMS.hall)]).toEqual([name, true]);
    }
  });

  it("garde un autre chemin quand un passage est bouché", () => {
    const cork = (x: number, y: number, z: number): Block => ({
      look: "crate",
      min: [x - 0.9, y, z - 0.9],
      max: [x + 0.9, y + 2.4, z + 0.9],
    });
    for (const [x, y, z, goal] of [
      // Les escaliers : l'atrium, puis les deux cages
      [2, LOW + 1, -3, ROOMS.openSpace],
      [-2, MID + 1, 3, ROOMS.boss],
      [-18.8, LOW + 1, 0, ROOMS.kitchen],
      [18.8, LOW + 1, 0, ROOMS.corner],
      [-16.8, MID + 1, 0, ROOMS.secretary],
      [16.8, MID + 1, 0, ROOMS.worksNorth],
      // Une porte de chaque pièce
      [-18.2, LOW, -6.7, ROOMS.toiletsWest],
      [-11.2, LOW, -6.7, ROOMS.toiletsEast],
      [3.2, LOW, -6.7, ROOMS.meeting],
      [7.2, LOW, -6.7, ROOMS.caterer],
      [-18.4, MID, -6.7, ROOMS.kitchen],
      [-0.4, MID, -6.7, ROOMS.servers],
      [6.8, MID, -6.7, ROOMS.copier],
      [17.2, MID, -6.7, ROOMS.corner],
      [-18.4, MID, 6.7, ROOMS.glassWest],
      [-9.9, MID, 13, ROOMS.glassEast],
      [-11.4, TOP, -6.7, ROOMS.secretary],
      [-7, TOP, -6.7, ROOMS.lounge],
      [-11.1, TOP, 6.7, ROOMS.boss],
      [-5.1, TOP, 13.2, ROOMS.boss],
    ] as const) {
      const other = new Nav([...TOWER.blocks, cork(x, y, z)], TOWER.leap);
      const open = [
        reach(ROOMS.atrium, goal, other),
        reach(goal, ROOMS.atrium, other),
      ];
      expect([x, y, z, ...open]).toEqual([x, y, z, true, true]);
    }
  }, 20_000);

  it("laisse descendre par chaque trou du plancher, d'un étage à la fois", () => {
    for (const [x0, z0, x1, z1, y] of Object.values(HOLES)) {
      const world = createWorld(TOWER);
      const { body } = world.me;
      Object.assign(body, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2 });
      for (let t = 0; t < 1.5; t += DT) {
        stepWorld(world, still, DT, () => undefined);
      }
      expect(y - body.y).toBeGreaterThan(3);
      expect(y - body.y).toBeLessThan(3.7);
      expect(world.me.alive).toBe(true);
    }
  });

  it("ouvre les gaines à qui s'accroupit, et à personne d'autre", () => {
    for (const [x, y, z, dir, end] of [
      [-11, LOW, -13.7, 1, -4.6],
      [2.8, MID, -13.9, 1, 10],
      [-2, TOP + 1.4, 7.8, -1, -8.6],
    ] as const) {
      const run = (crouch: boolean) => {
        const world = createWorld(TOWER);
        const { body } = world.me;
        Object.assign(body, { x, y, z });
        const yaw = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
        for (let t = 0; t < 7; t += DT) {
          const input = { ...still, yaw, crouch, moveY: 1 };
          stepWorld(world, input, DT, () => undefined);
        }
        return { x: body.x, stuck: cramped(body, TOWER.blocks) };
      };
      const [low, high] = [run(true), run(false)];
      expect([x, (low.x - end) * dir > 0, low.stuck]).toEqual([x, true, false]);
      expect([x, (high.x - x) * dir < 2.2]).toEqual([x, true]);
    }
  }, 20_000);

  it("ne laisse grimper nulle part où la tête passerait dans le plafond", () => {
    // (debout, on touche le plafond à 1,45 m du sol, et l'on enjambe 40 cm de plus)
    const tops = FITTED.map(({ max }) => {
      const floor = [...FLOORS].reverse().find((y) => max[1] > y) ?? 0;
      return max[1] - floor;
    });
    expect(tops.filter((top) => top > 1.46 && top < 1.86)).toEqual([]);
  });

  it("retient derrière une baie intacte, et tue celui qui passe par une baie brisée", () => {
    const walk = (broken: boolean) => {
      const world = createWorld(TOWER);
      const { body } = world.me;
      Object.assign(body, { x: 2, y: LOW, z: 12.6 });
      world.panes.forEach((pane) => (pane.broken = broken));
      let fell = 0;
      const input = { ...still, yaw: Math.PI, moveY: 1 };
      for (let t = 0; t < 2.5; t += DT) {
        stepWorld(world, input, DT, (e) => (fell += +(e.type === "plunge")));
      }
      return { fell, z: body.z };
    };
    expect(walk(false)).toEqual({ fell: 0, z: expect.closeTo(14.5, 0) });
    expect(walk(true).fell).toBe(1);
  });

  it("ne vitre le vide qu'avec des baies solides, et le reste avec du verre fragile", () => {
    for (const { x, z, firm } of panes) {
      const outside = Math.abs(x) > 19.6 || Math.abs(z) > 14.6;
      expect([x, z, firm === true]).toEqual([x, z, outside]);
    }
    expect(panes.filter(({ firm }) => firm).length).toBeGreaterThan(60);
  });

  it("n'envoie jamais un bot dehors ni sur un toit", () => {
    nav.eachCell((cell) => {
      expect(Math.abs(nav.x(cell))).toBeLessThan(20);
      expect(Math.abs(nav.z(cell))).toBeLessThan(15);
      expect(nav.height(cell)).toBeLessThan(TOP + 2.6);
      expect(nav.height(cell)).toBeGreaterThan(-0.1);
    });
  });

  it("fait partir les dix premiers joueurs hors de vue les uns des autres", () => {
    const first = TOWER.spawns.slice(0, 10);
    first.forEach((a, i) =>
      first.slice(i + 1).forEach((b) => {
        expect([i, b, sees(a, b)]).toEqual([i, b, false]);
      }),
    );
  });

  it(
    "fait vivre une partie sur les trois étages, toutes les baies brisées",
    () => {
      let [kills, picks, alone] = [0, 0, 0];
      const time = [0, 0, 0];
      const moves = { stairs: 0, holes: 0 };
      for (let seed = 1; seed <= 4; seed++) {
        const world = createWorld(TOWER, {
          bots: [
            ...(["cowboy", "rosa", "rascasse", "noel", "alba"] as const),
            ...(["juno", "cowboy", "rosa", "alba"] as const),
          ],
          seed,
        });
        world.me.safe = Infinity;
        world.panes.forEach((pane) => (pane.broken = true));
        const far = world.fighters.map(() => 0);
        const count = (e: WorldEvent) => {
          picks += +(e.type === "pick");
          alone += +(e.type === "plunge" && !e.by);
        };
        for (let s = 0; s < 60; s++) {
          const before = world.fighters.map(({ body }) => ({ ...body }));
          for (let i = 0; i < 60; i++) {
            const high = world.fighters.map(({ body }) => body.y);
            stepWorld(world, still, DT, count);
            world.fighters.forEach(({ body }, n) => {
              const passed = (y: number) => high[n]! >= y && body.y < y;
              const [through] = [MID, TOP].filter(
                (y) => passed(y - 1) && body.vy < -4,
              );
              moves.holes += +(through !== undefined);
            });
          }
          world.fighters.forEach(({ body, alive }, i) => {
            const { x, y, z } = before[i]!;
            far[i]! += Math.hypot(body.x - x, body.z - z);
            if (i > 0 && alive) {
              time[Math.max(0, Math.min(2, Math.round(body.y / 3.6)))]!++;
              moves.stairs += +(body.y - y > 1 && body.y - y < 4);
            }
          });
        }
        kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
        expect(Math.min(...far.slice(1))).toBeGreaterThan(15);
      }
      const all = time.reduce((a, b) => a + b);
      expect(kills).toBeGreaterThan(15);
      expect(picks).toBeGreaterThan(4);
      expect(Math.min(...time) / all).toBeGreaterThan(0.07);
      expect(moves.stairs).toBeGreaterThan(20);
      expect(moves.holes).toBeGreaterThan(3);
      // (seul un coup ou un souffle fait tomber un bot)
      expect(alone).toBeLessThan(3);
    },
    LONG,
  );
});
