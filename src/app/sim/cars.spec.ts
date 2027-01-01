import { ALLEY } from "./alley";
import { ARMS } from "./armory";
import { blastAt } from "./blast";
import { CAR, type CarSpot, carAt } from "./cars";
import { KARAOKE } from "./karaoke";
import { MANOR } from "./manor";
import { MINE, layMine } from "./mines";
import { castRay } from "./ray";
import type { Block, Room } from "./room";
import { applyEvent, packEvent } from "./wire";
import {
  PlayerInput,
  WorldEvent,
  createWorld,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const box = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "crate", min, max },
});
/** L'avant vers -z, face au tireur ; le capot, puis la cabine derrière */
const first: CarSpot = carAt(
  "sedan",
  0,
  0,
  0,
  "z+",
  [2.2, 0.9, 1.65],
  [0.75, 0.95],
);
const near: CarSpot = carAt(
  "kei",
  4,
  0,
  0,
  "z+",
  [2.2, 0.9, 1.65],
  [0.75, 0.95],
);
const wall = box([-20, 0, -20], [20, 4, -19]);
const YARD: Room = {
  ...{ id: "craft", pickups: [], targets: [], cars: [first, near] },
  spawn: { x: 0, y: 0, z: 12, yaw: 0 },
  spawns: [{ x: 0, y: 0, z: 12, yaw: 0 }],
  blocks: [
    box([-20, -1, -20], [20, 0, 20]),
    ...[0, 4].flatMap((x) => [
      box([x - 0.9, 0.2, -2.2], [x + 0.9, 0.95, 2.2]),
      box([x - 0.9, 0.95, -1.6], [x + 0.9, 1.65, 0.75]),
    ]),
    wall,
  ],
};

function setup(options: { mirror?: boolean; room?: Room } = {}) {
  const { mirror = false, room = YARD } = options;
  const world = createWorld(room, {
    ...{ bots: ["rosa", "noel"], mirror, set: ["nine"] },
  });
  const [me, prey, other] = world.fighters;
  for (const fighter of world.fighters) {
    fighter.brain = null;
    fighter.safe = 0;
  }
  Object.assign(me!.body, { x: 0, y: 0, z: 12 });
  Object.assign(prey!.body, { x: -2, y: 0, z: 1.5 });
  Object.assign(other!.body, { x: -15, y: 0, z: 15 });
  const log: WorldEvent[] = [];
  const emit = (event: WorldEvent) => void log.push(event);
  const run = (seconds: number, input = still) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, input, DT, emit);
    }
  };
  /** Tire jusqu'à ce que la voiture soit dans cet état ; faux s'il n'y arrive pas */
  const shootAt = (y: number, mode: string, seconds = 8) => {
    const pitch = Math.atan2(y - 1.62, 12 - 2.2);
    for (let t = 0; t < seconds && world.cars[0]!.mode !== mode; t += DT) {
      me!.weapon.spare = 99;
      run(DT, { ...still, pitch, fire: true });
    }
    return world.cars[0]!.mode === mode;
  };
  const states = () =>
    log.flatMap((e) => (e.type === "engine" ? [`${e.at} ${e.state}`] : []));
  return {
    ...{ world, log, emit, run, shootAt, states },
    ...{ me: me!, prey: prey!, other: other! },
  };
}

describe("les voitures", () => {
  it("place le moteur à l'avant, dans les quatre sens", () => {
    const at = (nose: NonNullable<Block["rise"]>) =>
      carAt("taxi_jp", 10, 1, 5, nose, [2.2, 0.9, 1.5], [1, 0.9]).engine;
    expect(at("x+")).toEqual({ min: [11, 1, 4.1], max: [12.2, 1.9, 5.9] });
    expect(at("x-")).toEqual({ min: [7.8, 1, 4.1], max: [9, 1.9, 5.9] });
    expect(at("z+")).toEqual({ min: [9.1, 1, 6], max: [10.9, 1.9, 7.2] });
    expect(at("z-")).toEqual({ min: [9.1, 1, 2.8], max: [10.9, 1.9, 4] });
  });

  it("fume, brûle, puis explose, avec le temps de s'éloigner", () => {
    const { world, prey, run, shootAt, states } = setup();
    expect(shootAt(0.6, "smoke")).toBe(true);
    run(4);
    expect(world.cars[0]!.mode).toBe("smoke");
    expect(shootAt(0.6, "burn")).toBe(true);
    run(CAR.burn - 0.1);
    expect(prey.health).toBe(100);
    run(0.2);
    expect(world.cars[0]!.mode).toBe("wreck");
    expect(states().slice(0, 3)).toEqual(["0 smoke", "0 burn", "0 wreck"]);
    expect(prey.health).toBeLessThan(100);
  });

  it("prend moins d'un chargeur de pistolet", () => {
    const { nine } = ARMS;
    expect(CAR.engine).toBeLessThan(nine.damage * nine.magazine);
    expect(CAR.engine).toBeGreaterThan(nine.damage * 6);
  });

  it("ne craint rien ailleurs que sur le moteur", () => {
    const { shootAt, world } = setup();
    expect(shootAt(1.45, "smoke")).toBe(false);
    expect(world.cars[0]!.hurt).toBe(0);
  });

  it("ne craint pas les coups de poing", () => {
    const { me, shootAt, world } = setup();
    Object.assign(me.weapon, { def: { ...ARMS.knuckles, range: 60 } });
    shootAt(0.6, "smoke", 3);
    expect(world.cars[0]!.hurt).toBe(0);
  });

  it("donne le point au tireur, et traverse sa propre carrosserie", () => {
    const { me, prey, run, shootAt, log } = setup();
    // (derrière la cabine, à l'opposé du moteur)
    Object.assign(prey.body, { x: 0, z: -2.7 });
    prey.health = 20;
    shootAt(0.6, "burn");
    run(CAR.burn + 0.1);
    expect(prey.alive).toBe(false);
    expect(prey.killer).toBe(me);
    expect(me.kills).toBe(1);
    expect(log.some((e) => e.type === "burst")).toBe(true);
  });

  it("n'atteint pas quelqu'un derrière un mur", () => {
    const shield = box([-1.5, 0, 0], [-1.2, 3, 4]);
    const room = { ...YARD, blocks: [...YARD.blocks, shield] };
    const { prey, run, shootAt } = setup({ room });
    shootAt(0.6, "burn");
    run(CAR.burn + 0.1);
    expect(prey.health).toBe(100);
  });

  it("met le feu à sa voisine, qui explose à son tour, une seule fois chacune", () => {
    const { run, shootAt, states, world, me, emit } = setup();
    shootAt(0.6, "burn");
    run(CAR.burn + 0.05);
    expect(world.cars[1]!.mode).toBe("burn");
    run(CAR.burn + 0.1);
    expect(world.cars.map(({ mode }) => mode)).toEqual(["wreck", "wreck"]);
    const count = states().length;
    const at = { x: 0, y: 1, z: 2, nx: 0, ny: 1, nz: 0 };
    blastAt(world, me, ARMS.dynamite, at, null, emit);
    shootAt(0.6, "burn", 2);
    run(3);
    expect(states()).toHaveLength(count);
  });

  it("prend feu d'un coup près d'une explosion ou d'un feu", () => {
    const { world, me, emit, run } = setup();
    const at = { x: 0, y: 0, z: 4, nx: 0, ny: 1, nz: 0 };
    blastAt(world, me, ARMS.launcher, at, null, emit);
    expect(world.cars.map(({ mode }) => mode)).toEqual(["burn", "whole"]);
    const fire = world.fires[0]!;
    Object.assign(fire, { by: me, def: ARMS.molotov, left: 5, radius: 2.3 });
    Object.assign(fire, { x: 4, y: 0, z: 4 });
    run(DT);
    expect(world.cars[1]!.mode).toBe("burn");
    expect(world.cars[1]!.by).toBe(me);
  });

  it("fait sauter une mine posée à côté", () => {
    const { world, me, emit, run, log } = setup();
    const spot = { x: 0, y: 0, z: 4, nx: 0, ny: 1, nz: 0 };
    layMine(world, me, spot, emit);
    run(MINE.arm);
    world.cars[0]!.mode = "burn";
    world.cars[0]!.by = me;
    run(CAR.burn + 0.1);
    expect(log.some((e) => e.type === "boom")).toBe(true);
  });

  it("redevient neuve à la partie suivante", () => {
    const { world, run, shootAt } = setup();
    shootAt(0.6, "burn");
    run(CAR.burn + 0.1);
    restart(world);
    expect(world.cars.map(({ mode, hurt }) => [mode, hurt])).toEqual([
      ["whole", 0],
      ["whole", 0],
    ]);
  });

  it("en ligne, attend l'hôte, puis souffle les siens sans les blesser", () => {
    const host = setup();
    const guest = setup({ mirror: true });
    guest.shootAt(0.6, "smoke", 4);
    expect(guest.world.cars[0]!.mode).toBe("whole");
    host.shootAt(0.6, "burn");
    host.run(CAR.burn + 0.05);
    const sent = host.log.flatMap((e) =>
      e.type === "engine" && e.at === 0 ? [packEvent(host.world, e)!] : [],
    );
    expect(sent).toHaveLength(3);
    const told: WorldEvent[] = [];
    guest.me.body.x = -2;
    guest.me.body.z = 2;
    const states = sent.map((wire) => {
      const event = applyEvent(guest.world, wire, (e) => told.push(e));
      return event?.type === "engine" ? event.state : null;
    });
    expect(states).toEqual(["smoke", "burn", "wreck"]);
    expect(guest.world.cars[0]!.mode).toBe("wreck");
    expect(told.some((e) => e.type === "burst")).toBe(true);
    expect(guest.me.body.vy).toBeGreaterThan(0);
    expect(guest.me.health).toBe(100);
    // (sa voisine attend aussi l'hôte)
    expect(guest.world.cars[1]!.mode).toBe("whole");
  });

  it("chez l'invité, le feu n'explose pas tout seul", () => {
    const { world, run } = setup({ mirror: true });
    world.cars[0]!.mode = "burn";
    world.cars[0]!.by = world.me;
    run(CAR.burn * 2);
    expect(world.cars[0]!.mode).toBe("burn");
  });

  it("ignore une annonce abîmée", () => {
    const { world } = setup({ mirror: true });
    for (const wire of [
      ["engine", 0, 9, 3],
      ["engine", 0, 0, 7],
      ["engine", 99, 0, 1],
      ["engine", 0, "0", 1],
      ["engine", 0, 0, 0],
    ] as const) {
      expect(applyEvent(world, wire)).toBeNull();
    }
    expect(world.cars[0]!.mode).toBe("whole");
  });

  it("fait fuir les bots quand elle brûle", () => {
    const { world, run } = setup();
    const lone = createWorld(YARD, { bots: ["rosa"], set: ["nine"] });
    const bot = lone.fighters[1]!;
    Object.assign(lone.me.body, { x: -18, z: -18 });
    Object.assign(bot.body, { x: -2, y: 0, z: 2 });
    bot.safe = 0;
    lone.cars[0]!.mode = "burn";
    lone.cars[0]!.by = lone.me;
    const gap = () => Math.hypot(bot.body.x, bot.body.z - 1.5);
    for (let i = 0; i < (CAR.burn - 0.1) / DT; i++) {
      stepWorld(lone, still, DT, () => undefined);
    }
    expect(gap()).toBeGreaterThan(CAR.def.blast!);
    run(0);
    expect(world.cars).toHaveLength(2);
  });
});

describe.each([
  ["Bourbon Alley", ALLEY, 13],
  ["Karaoké-chō", KARAOKE, 4],
  ["Villa Sépulcre", MANOR, 1],
] as const)("les voitures de %s", (_, room, count) => {
  const { cars = [], blocks } = room;

  it("sont toutes là", () => {
    expect(cars).toHaveLength(count);
  });

  it("ont leurs blocs, et un moteur qu'on peut toucher de face", () => {
    for (const { body, engine, nose, model, x, z } of cars) {
      const own = blocks.filter(({ min, max }) =>
        [0, 1, 2].every(
          (k) =>
            min[k]! >= body.min[k]! - 0.01 && max[k]! <= body.max[k]! + 0.01,
        ),
      );
      expect(own.length, model).toBeGreaterThan(0);
      const way = nose[1] === "+" ? 1 : -1;
      const [dx, dz] = nose[0] === "x" ? [way, 0] : [0, way];
      const y = engine.max[1] - 0.25;
      const at = { x: x + dx * 4, y, z: z + dz * 4, dx: -dx, dy: 0, dz: -dz };
      const hit = castRay(at, blocks, [], 4);
      const k = nose[0] === "x" ? 0 : 2;
      const face = (way > 0 ? engine.max : engine.min)[k]!;
      expect(hit && (k === 0 ? hit.x : hit.z), model).toBeCloseTo(face, 1);
    }
  });
});
