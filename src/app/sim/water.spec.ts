import { BLAME } from "./abyss";
import { ARMS } from "./armory";
import { FIGHT } from "./fighter";
import { ignite } from "./hazards";
import { Nav } from "./nav";
import { MOVE } from "./player";
import { type Block, ROOM, type Room, type Water } from "./room";
import { depthAt, WATER } from "./water";
import { applyEvent, packEvent } from "./wire";
import {
  type PlayerInput,
  type WorldEvent,
  createWorld,
  hurt,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const soil = (x0: number, x1: number, top: number): Block => ({
  ...{ look: "sand", soil: true, min: [x0, -4, -20], max: [x1, top, 20] },
  ...(top < -1.05 ? { brink: true as const } : {}),
});
const water = (x0: number, x1: number): Water => ({
  ...{ x0, x1, z0: -20, z1: 20, y: -0.05 },
});
/** Des douves, d'ouest en est : 2,5 m d'eau, 30 cm, 5 cm, puis 1,1 m */
const DEEP = -6;
const [SHALLOW, THIN, WAIST] = [6, 13, 19];
const MOATS: Room = {
  ...ROOM,
  ...{ targets: [], pickups: [], kits: [] },
  spawn: { x: 0, y: 0, z: 0, yaw: 0 },
  spawns: [
    { x: 0, y: 0, z: 0, yaw: 0 },
    { x: 1, y: 0, z: 12, yaw: 0 },
  ],
  blocks: [
    ...[soil(-20, -10, 0), soil(-10, -2, -2.55), soil(-2, 2, 0)],
    ...[soil(2, 10, -0.35), soil(10, 11, 0), soil(11, 15, -0.1)],
    ...[soil(15, 16, 0), soil(16, 22, -1.15), soil(22, 30, 0)],
  ],
  waters: [water(-10, -2), water(2, 10), water(11, 15), water(16, 22)],
};

function start(room: Room = MOATS, mirror = false) {
  const world = createWorld(room, {
    ...{ bots: ["grok"], rules: { time: 999 }, mirror },
  });
  const other = world.fighters[1]!;
  other.remote = true;
  const events: WorldEvent[] = [];
  const run = (steps: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < steps; i++) {
      stepWorld(world, { ...still, ...input }, DT, (e) => events.push(e));
    }
  };
  const go = (x: number, y = 0, z = 0) =>
    Object.assign(world.me.body, { x, y, z });
  const splashes = (hard: boolean) =>
    events.filter((e) => e.type === "splash" && e.hard === hard).length;
  const falls = () => events.filter(({ type }) => type === "plunge");
  return { world, me: world.me, other, events, run, go, splashes, falls };
}
const speedOf = ({ vx, vz }: { vx: number; vz: number }) => Math.hypot(vx, vz);

describe("la profondeur de l'eau", () => {
  it("se compte au-dessus des pieds, et nulle part ailleurs que dans l'eau", () => {
    expect(depthAt(MOATS, SHALLOW, -0.35, 0)).toBeCloseTo(0.3);
    expect(depthAt(MOATS, SHALLOW, 0.4, 0)).toBe(0);
    expect(depthAt(MOATS, 0, -3, 0)).toBe(0);
    expect(depthAt({}, SHALLOW, -0.35, 0)).toBe(0);
  });
});

describe("patauger", () => {
  it("ralentit à 70 % dans 30 cm d'eau, et pas du tout au bord", () => {
    for (const [x, y, pace] of [
      [SHALLOW, -0.35, WATER.pace],
      [WAIST, -1.15, WATER.pace],
      [THIN, -0.1, 1],
      [0, 0, 1],
    ] as const) {
      const { me, run, go } = start();
      go(x, y);
      run(40, { moveY: 1 });
      expect(me.body.y).toBeCloseTo(y);
      expect(speedOf(me.body)).toBeCloseTo(MOVE.speed * pace, 1);
    }
  });

  it("ne laisse ni glisser ni rouler", () => {
    for (const [x, y, free] of [
      [SHALLOW, -0.35, false],
      [0, 0, true],
    ] as const) {
      for (const [mode, wish] of [
        ["slide", { crouch: true }],
        ["roll", { roll: 1 as const }],
      ] as const) {
        const { me, run, go } = start();
        go(x, y);
        run(30, { moveY: 1 });
        run(2, { moveY: 1, ...wish });
        expect(me.body.stance.mode === mode).toBe(free);
      }
    }
  });

  it("arrête une glissade ou une roulade qui y arrive", () => {
    for (const wish of [{ crouch: true }, { roll: 1 as const }]) {
      const { me, run, go } = start();
      go(0.2);
      const east = { moveY: 1, yaw: -Math.PI / 2 };
      run(wish.crouch ? 14 : 1, east);
      run(1, wish.crouch ? { ...east, ...wish } : wish);
      expect(["slide", "roll"]).toContain(me.body.stance.mode);
      for (let i = 0; i < 40 && me.body.x < 2.2; i++) {
        run(1, wish.crouch ? { ...east, ...wish } : {});
      }
      expect(me.body.x).toBeGreaterThan(2);
      run(2, wish.crouch ? { ...east, ...wish } : {});
      expect(["slide", "roll"]).not.toContain(me.body.stance.mode);
    }
  });

  it("éclabousse au rythme des pas, et d'un grand plouf en y tombant", () => {
    const { run, go, splashes } = start();
    go(SHALLOW, -0.35);
    run(60);
    // (les pieds dans l'eau, une fois)
    expect([splashes(false), splashes(true)]).toEqual([1, 0]);
    run(120, { moveY: 1 });
    expect(splashes(false)).toBeGreaterThan(5);
    expect(splashes(false)).toBeLessThan(12);
    const before = splashes(false);
    run(1, { jump: true });
    run(80);
    expect(splashes(true)).toBe(1);
    expect(splashes(false)).toBeLessThan(before + 2);
  });

  it("garde l'allure de l'eau pendant un saut", () => {
    const { me, run, go } = start();
    go(SHALLOW, -0.35);
    run(30, { moveY: 1 });
    run(20, { moveY: 1, jump: true });
    expect(me.body.y).toBeGreaterThan(0.2);
    expect(speedOf(me.body)).toBeCloseTo(MOVE.speed * WATER.pace, 1);
  });

  it("n'éclabousse pas au bord, ni sans eau", () => {
    const thin = start();
    thin.go(THIN, -0.1);
    thin.run(90, { moveY: 1 });
    const dry = start({ ...MOATS, waters: undefined });
    dry.go(SHALLOW, -0.35);
    dry.run(90, { moveY: 1 });
    expect(speedOf(dry.me.body)).toBeCloseTo(MOVE.speed);
    for (const { events } of [thin, dry]) {
      expect(events.filter(({ type }) => type === "splash")).toEqual([]);
    }
  });
});

describe("se noyer", () => {
  it("arrive au-delà de 1,2 m, pas avant", () => {
    const { me, run, go, falls, splashes } = start();
    go(WAIST, -1.15);
    run(120, { moveY: 1 });
    expect(me.alive).toBe(true);
    go(DEEP);
    run(60);
    expect(me).toMatchObject({ alive: false, kills: -1, deaths: 1 });
    expect(me.killer).toBeNull();
    expect(falls()).toEqual([{ type: "plunge", who: me, by: null, wet: true }]);
    expect(splashes(true)).toBe(1);
  });

  it.each([
    [BLAME - 1, 1, 0],
    [BLAME + 0.1, 0, -1],
  ])("touché il y a %s s : %s point pour l'autre", (age, theirs, mine) => {
    const { me, other, run, go } = start();
    Object.assign(me, { foe: other, hurtAge: age });
    go(DEEP);
    run(40);
    expect(me).toMatchObject({ alive: false, kills: mine, deaths: 1 });
    expect(other.kills).toBe(theirs);
    expect(me.killer).toBe(theirs ? other : null);
  });

  it("fait revenir au sec", () => {
    const { me, run, go } = start();
    go(DEEP);
    run(60 * (FIGHT.respawn + 1));
    expect(me.alive).toBe(true);
    expect(me.body.y).toBe(0);
  });

  it("ne se décide que chez l'hôte", () => {
    const { me, run, go, falls, splashes } = start(MOATS, true);
    go(DEEP);
    run(60);
    expect(me.alive).toBe(true);
    expect(falls()).toEqual([]);
    // (l'éclaboussure, chacun la voit de lui-même)
    expect(splashes(true)).toBe(1);
  });

  it("se raconte aux invités, et rien d'autre", () => {
    const host = start();
    const guest = start(MOATS, true);
    const { me, other } = host;
    const told = { type: "plunge", who: other, by: me, wet: true } as const;
    const wire = packEvent(host.world, told)!;
    expect(wire).toEqual(["plunge", 1, 0, 1]);
    const heard = applyEvent(guest.world, JSON.parse(JSON.stringify(wire)));
    expect(heard).toEqual({
      ...told,
      ...{ who: guest.world.fighters[1], by: guest.world.fighters[0] },
    });
    expect(guest.world.fighters[1]!.alive).toBe(false);
    const splash = { type: "splash", who: me, hard: true } as const;
    expect(packEvent(host.world, splash)).toBeNull();
    // (une chute dans le vide reste une chute)
    const dry = applyEvent(guest.world, ["plunge", 0, -1, "1"]);
    expect(dry).toEqual({ type: "plunge", who: guest.me, by: null });
  });
});

describe("ce qui tombe dans l'eau profonde", () => {
  it("l'arme d'un vaincu flotte, à portée du bord", () => {
    const { world, me, other, events, run, go } = start();
    go(-3, -0.9);
    hurt(world, me, other, "torso", "R", 999, () => undefined);
    const [loot] = world.pickups.filter(({ loot, wait }) => loot && wait === 0);
    expect(loot!.y).toBeCloseTo(-0.05);
    Object.assign(other.body, { x: -1.8, y: 0, z: 0 });
    other.weapon.spare = 0;
    run(1);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "pick", who: other }),
    );
  });

  it("le feu n'y prend pas", () => {
    const { world, me } = start();
    const events: WorldEvent[] = [];
    const fall = (x: number, y: number) =>
      ignite(
        ...([world, me, { def: ARMS.molotov }] as const),
        { x, y, z: 0, nx: 0, ny: 1, nz: 0 },
        (event) => events.push(event),
      );
    fall(SHALLOW, -0.35);
    expect(events).toEqual([]);
    fall(0, 0);
    expect(events).toHaveLength(1);
  });
});

describe("les chemins des bots au bord de l'eau", () => {
  it("coincés, ils s'écartent au hasard, mais jamais dans l'eau profonde", () => {
    const { world, other, run, falls } = start();
    world.me.safe = Infinity;
    other.remote = false;
    Object.assign(other.body, { x: -0.4, y: 0, z: 0 });
    // (vers l'ouest)
    Object.assign(other.brain!, { stray: 0.8, veer: Math.PI / 2 });
    run(60);
    expect(falls()).toEqual([]);
    expect(other.alive).toBe(true);
  });

  it("ne frôlent pas une eau profonde, mais traversent la peu profonde", () => {
    const nav = new Nav(MOATS.blocks, undefined, (_, y) => y === 0);
    expect(nav.walkable(DEEP, 0, 0)).toBe(false);
    expect(nav.walkable(-1.75, 0, 0)).toBe(false);
    expect(nav.walkable(-1.25, 0, 0)).toBe(true);
    expect(nav.walkable(SHALLOW, 0, 0)).toBe(true);
    const over = { x: 12, y: 0, z: 0 };
    expect(nav.path({ x: 0, y: 0, z: 0 }, over, [])).toBe(true);
  });

  it("passent sur un ponton, sans en frôler le bord", () => {
    const pier: Block = {
      look: "plank",
      min: [-10, -0.2, -1],
      max: [-2, 0, 1],
    };
    const blocks = [...MOATS.blocks, pier];
    const nav = new Nav(blocks, undefined, (_, y) => y === 0);
    const [from, to] = [-14, 0].map((x) => ({ x, y: 0, z: 0 }));
    expect(nav.path(from!, to!, [])).toBe(true);
    expect(nav.walkable(DEEP, 0.25, 0)).toBe(true);
    expect(nav.walkable(DEEP, 0.75, 0)).toBe(false);
  });
});
