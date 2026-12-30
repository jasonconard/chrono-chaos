import { ARENAS } from "./arenas";
import { DRILL, RACE, RANGE, cardsOf, createDrill, leftOf } from "./drill";
import { DRILLS } from "./drills";
import { createRunner } from "./drill-runner";
import type { MapId } from "./maps";
import { Nav } from "./nav";
import { TARGET } from "./targets";
import { castRay } from "./ray";
import { PlayerInput, World, command, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const play = (map: MapId, id: keyof typeof DRILLS, start: string, time = 90) =>
  createWorld(ARENAS[map], {
    ...{ drill: DRILLS[id], set: [start as "nine"], seed: 3 },
    rules: { mode: "solo", goal: 999, time },
  });

/** L'œil sur un point : le lacet et le tangage qu'il faut */
function aim(world: World, to: { x: number; y: number; z: number }) {
  const { body } = world.me;
  const [x, y, z] = [to.x - body.x, to.y - body.y - 1.6, to.z - body.z];
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}

describe("le stand de tir", () => {
  it.each([
    ["stand-ville", "town"],
    ["stand-chateau", "castle"],
    ["stand-alley", "alley"],
    ["stand-planete", "planet"],
    ["stand-karaoke", "karaoke"],
  ] as const)("%s : douze cartons au moins, bien en vue", (id, map) => {
    const { blocks, leap } = ARENAS[map];
    const plan = DRILLS[id];
    const cards = cardsOf(plan, new Nav(blocks, leap), blocks);
    expect(cards.length).toBeGreaterThanOrEqual(12);
    const { start } = plan;
    for (const { x, y, z } of cards) {
      // (la tête et les genoux aussi, pas seulement le centre)
      for (const up of [0.5, TARGET.center, 1.6]) {
        const way = [x - start.x, y + up - start.y - 1.6, z - start.z];
        const far = Math.hypot(...way);
        const [dx, dy, dz] = way.map((v) => v / far) as [
          number,
          number,
          number,
        ];
        const eye = { x: start.x, y: start.y + 1.6, z: start.z, dx, dy, dz };
        expect(castRay(eye, blocks, [], far)).toBeNull();
        expect(far).toBeLessThanOrEqual(RANGE.far + 1);
      }
    }
  });

  it("compte à rebours, vagues, points et série, puis fin", () => {
    const world = play("town", "stand-ville", "nine", 20);
    const seen: string[] = [];
    const emit = (e: { type: string }) => void seen.push(e.type);
    for (let t = 0; t < DRILL.ready - 0.05; t += DT) {
      stepWorld(world, { ...command(), moveY: 1 }, DT, emit);
    }
    expect(world.targets.some(({ up }) => up)).toBe(false);
    expect(seen.filter((type) => type === "ready")).toHaveLength(3);
    for (let t = 0; t < 25 && !world.match!.over; t += DT) {
      const foe = world.targets.find((c) => c.up && !c.card!.friend);
      const input: PlayerInput = { ...command(), ...world.me.body };
      if (foe) {
        const middle = { ...foe, y: foe.y + TARGET.center };
        Object.assign(input, aim(world, middle), { fire: true });
      }
      Object.assign(input, { moveX: 0, moveY: 0 });
      stepWorld(world, input, DT, emit);
    }
    expect(world.match!.over).toBe(true);
    expect(world.drill!.score).toBeGreaterThan(1000);
    expect(seen).toContain("pop");
    expect(seen).toContain("gain");
  });

  it("retire des points pour un passant, et casse la série", () => {
    const world = play("town", "stand-ville", "nine");
    const drill = world.drill!;
    Object.assign(drill, { wait: 0, score: 250, streak: 7, pause: 99 });
    const [card] = world.targets;
    Object.assign(card!, { up: true, since: 0, health: 0 });
    Object.assign(card!.card!, { friend: true, stay: 99 });
    const input = { ...command(), fire: true };
    Object.assign(input, aim(world, { ...card!, y: card!.y + 1.5 }));
    for (let i = 0; i < 30 && card!.up; i++) {
      stepWorld(world, input, DT, () => undefined);
    }
    expect([card!.up, drill.score, drill.streak]).toEqual([false, 150, 0]);
  });

  it("ne laisse pas quitter son poste", () => {
    const world = play("town", "stand-ville", "nine");
    world.drill!.wait = 0;
    for (let i = 0; i < 200; i++) {
      stepWorld(world, { ...command(), moveY: 1 }, DT, () => undefined);
    }
    const { start } = DRILLS["stand-ville"];
    const { x, z } = world.me.body;
    expect(Math.hypot(x - start.x, z - start.z)).toBeLessThan(RANGE.pen + 0.2);
  });
});

describe("le casse-tout", () => {
  const rooms = [
    ["saloon", "town", "pair"],
    ["cuisines", "castle", "pan"],
    ["bureaux", "tower", "uzi"],
    ["salle-a-manger", "manor", "katana"],
    ["comptoir", "karaoke", "mic"],
  ] as const;
  it.each(rooms)("%s : de quoi faire, à portée de main", (id, map, start) => {
    const world = play(map, id, start);
    const { nav, drill, props } = world;
    expect(drill!.aims.length).toBeGreaterThanOrEqual(18);
    expect(drill!.aims.length).toBeLessThanOrEqual(36);
    for (const at of drill!.aims) {
      const { x, y, z } = props[at]!;
      const cell = nav.near(x, y, z);
      expect(cell).toBeGreaterThanOrEqual(0);
    }
  });

  it.each(rooms)("%s : se finit avant l'heure", (id, map, start) => {
    const world = play(map, id, start);
    const run = createRunner();
    const { drill, match } = world;
    while (!match!.over) {
      stepWorld(world, run(world, DT), DT, () => undefined);
    }
    expect(leftOf(world)).toBe(0);
    expect(drill!.done).toBe(true);
    // (l'enchaînement a compté)
    expect(drill!.score).toBeGreaterThan(drill!.aims.length * 10);
  });
});

describe("la course", () => {
  it.each([
    ["toits", "town"],
    ["remparts", "castle"],
    ["ravin", "planet"],
    ["cave-au-grenier", "manor"],
    ["dernier-metro", "karaoke"],
  ] as const)("%s : quelqu'un la court du début à la fin", (id, map) => {
    const world = play(map, id, "nine");
    const run = createRunner();
    const passed: number[] = [];
    while (!world.match!.over) {
      stepWorld(world, run(world, DT), DT, (e) => {
        if (e.type === "ring") {
          passed.push(e.at);
        }
      });
    }
    expect(passed).toEqual(DRILLS[id].rings.map((_, i) => i));
    expect(world.match!.played).toBeLessThan(80);
  });

  it("ne compte que l'anneau suivant", () => {
    const world = play("town", "toits", "nine");
    world.drill!.wait = 0;
    const [first, second] = world.drill!.rings;
    const go = (to: object) => {
      Object.assign(world.me.body, to, { vx: 0, vy: 0, vz: 0 });
      stepWorld(world, command(), DT, () => undefined);
    };
    go(second!);
    expect(world.drill!.next).toBe(0);
    go(first!);
    go(second!);
    expect(world.drill!.next).toBe(2);
    expect(RACE.radius).toBeGreaterThan(1);
  });
});

describe("un défi", () => {
  it("se rejoue comme au premier jour", () => {
    const world = play("town", "saloon", "pair");
    const drill = createDrill(DRILLS.saloon, world.props, world.nav);
    expect(world.drill!.aims).toEqual(drill.aims);
    expect(world.pickups.filter(({ loot }) => !loot)).toHaveLength(0);
  });

  it("n'existe pas à plusieurs", () => {
    const world = createWorld(ARENAS.town, {
      ...{ drill: DRILLS.saloon, bots: ["cowboy"] },
    });
    expect(world.drill).toBeNull();
  });
});
