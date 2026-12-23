import { createBrain, driveBot } from "./bot";
import { CAST, Fighter, createFighter } from "./fighter";
import { Hideout, findHideouts, pickHideout } from "./hideouts";
import type { Level } from "./level";
import { Nav } from "./nav";
import { eyeOf, stepPlayer } from "./player";
import { castRay } from "./ray";
import { createRng } from "./rng";
import { ROOM } from "./room";
import { STANCE, pullTrigger } from "./stance";
import { PlayerInput, createWorld, hurt, stepWorld } from "./world";
import { rayZones } from "./zones";

const DT = 1 / 60;
const { blocks } = ROOM;
const nav = new Nav(blocks);
const hideouts = findHideouts(nav, blocks);
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const foe = { x: 0, y: 0, z: 7 };
const seen = (spot: Hideout, up: number, lean: number) => {
  const { cover, y } = spot;
  const eye = { x: foe.x, y: foe.y + 1.6, z: foe.z };
  const dx = cover.x + cover.leanX * lean - eye.x;
  const dy = y + up - eye.y;
  const dz = cover.z + cover.leanZ * lean - eye.z;
  const far = Math.hypot(dx, dy, dz);
  const ray = { ...eye, dx: dx / far, dy: dy / far, dz: dz / far };
  return !castRay(ray, blocks, [], far);
};

describe("cachettes", () => {
  it("se trouvent autour des caisses et des coins de l'arène", () => {
    expect(hideouts.length).toBeGreaterThan(10);
    expect(hideouts.some((h) => h.cover.leanX || h.cover.leanZ)).toBe(true);
    expect(hideouts.some((h) => !h.cover.leanX && !h.cover.leanZ)).toBe(true);
  });

  it("protègent de l'adversaire, mais laissent le viser", () => {
    let found = 0;
    for (const [x, z] of [
      [3, -3],
      [-8, 0],
      [7, 2],
      [-4, -4],
    ] as const) {
      const spot = pickHideout({ x, y: 0, z }, foe, hideouts, blocks, 7);
      if (spot) {
        found++;
        expect(seen(spot, spot.cover.hide, 0)).toBe(false);
        expect(seen(spot, spot.cover.peek, 1)).toBe(true);
      }
    }
    expect(found).toBeGreaterThan(1);
  });

  it("ne se cherchent pas trop loin", () => {
    const far = { x: 0, y: 0, z: 8 };
    expect(pickHideout(far, foe, hideouts, blocks, 0.5)).toBeNull();
  });
});

describe("roulade", () => {
  const roll = (side: -1 | 1) => {
    const bot = createFighter(
      1,
      "",
      "rosa",
      { x: 0, y: 0, z: 0, yaw: 0 },
      null,
    );
    const { body } = bot;
    let low = 9;
    let fired = false;
    for (let t = 0; t < STANCE.rollTime + 0.3; t += DT) {
      const input = { ...still, roll: t === 0 ? side : (0 as const) };
      stepPlayer(body, input, blocks, DT);
      low = Math.min(low, eyeOf(body, { x: 0, y: 0, z: 0 }).y);
      fired ||= body.stance.mode === "roll" && pullTrigger(body.stance, true);
    }
    return { body, low, fired };
  };

  it("déplace de côté, tout près du sol, puis relève", () => {
    const { body, low } = roll(1);
    expect(body.x).toBeGreaterThan(2);
    expect(Math.abs(body.z)).toBeLessThan(0.1);
    expect(low).toBeLessThan(0.9);
    expect(body.stance.mode).toBe("stand");
    expect(roll(-1).body.x).toBeLessThan(-2);
  });

  it("empêche de tirer le temps de rouler", () => {
    expect(roll(1).fired).toBe(false);
  });

  it("fait passer un tir au-dessus de la tête", () => {
    const { body } = createFighter(1, "", "rosa", ROOM.spawn, null);
    stepPlayer(body, { ...still, roll: 1 }, blocks, DT);
    for (let i = 0; i < 20; i++) {
      stepPlayer(body, still, blocks, DT);
    }
    const out = {
      t: 0,
      zone: "torso",
      side: "R",
      nx: 0,
      ny: 0,
      nz: 0,
    } as const;
    const ray = { x: body.x, y: 1.4, z: body.z - 5, dx: 0, dy: 0, dz: 1 };
    expect(rayZones(ray, body, CAST.rosa, { ...out })).toBe(false);
  });

  it("s'arrête net si un tir touche", () => {
    const world = createWorld(ROOM, { bots: ["rosa"] });
    const bot = world.fighters[1]!;
    stepPlayer(bot.body, { ...still, roll: 1 }, blocks, DT);
    expect(bot.body.stance.mode).toBe("roll");
    hurt(world, bot, world.me, "arm", "L", 10, () => undefined);
    expect(bot.body.stance.mode).toBe("stand");
    stepPlayer(bot.body, { ...still, roll: 1 }, blocks, DT);
    hurt(world, bot, world.me, "head", "L", 999, () => undefined);
    expect(bot).toMatchObject({ alive: false });
    expect(bot.body.stance.mode).toBe("stand");
  });
});

/** Une minute de partie, le joueur immobile au centre : ce que font les bots */
const watch = (level: Level, seed: number) => {
  const world = createWorld(ROOM, {
    bots: ["cowboy", "rosa", "rascasse"],
    seed,
  });
  world.level = level;
  const seenIn = { cover: 0, hidden: 0, rolls: 0, shots: 0, alive: 0 };
  const modes = new Map<Fighter, string>();
  let longest = 0;
  const stay = new Map<Fighter, number>();
  for (let i = 0; i < 3600; i++) {
    // (à court de munitions, ils attaqueraient à la poêle)
    world.fighters.forEach(({ weapon }) => (weapon.spare = weapon.def.spare));
    stepWorld(world, still, DT, (e) => {
      if (e.type === "shot" && e.by.body.stance.mode === "cover") {
        seenIn.shots++;
      }
    });
    for (const f of world.fighters.slice(1)) {
      const { mode, hidden } = f.body.stance;
      seenIn.alive += f.alive ? 1 : 0;
      seenIn.cover += f.alive && mode === "cover" ? 1 : 0;
      seenIn.hidden += f.alive && mode === "cover" && hidden ? 1 : 0;
      seenIn.rolls += mode === "roll" && modes.get(f) !== "roll" ? 1 : 0;
      modes.set(f, mode);
      stay.set(f, f.alive && mode === "cover" ? (stay.get(f) ?? 0) + DT : 0);
      longest = Math.max(longest, stay.get(f)!);
    }
  }
  return { ...seenIn, longest };
};
const sum = (level: Level) => {
  const all = [1, 2, 3, 4, 5].map((seed) => watch(level, seed));
  const of = (key: keyof (typeof all)[0]) =>
    all.reduce((total, one) => total + one[key], 0);
  return {
    ...{ cover: of("cover") / of("alive"), hidden: of("hidden") },
    ...{ rolls: of("rolls") / 5, shots: of("shots") / 5 },
    longest: Math.max(...all.map((one) => one.longest)),
  };
};

describe("ruses des bots", () => {
  const normal = sum("normal");

  it("se couvrent, se cachent et tirent depuis leur abri", () => {
    expect(normal.cover).toBeGreaterThan(0.06);
    expect(normal.cover).toBeLessThan(0.5);
    expect(normal.hidden).toBeGreaterThan(0);
    expect(normal.shots).toBeGreaterThan(2);
  });

  it("ne restent pas cachés sans fin", () => {
    expect(normal.longest).toBeLessThan(14);
  });

  it("roulent de temps en temps, sans en abuser", () => {
    expect(normal.rolls).toBeGreaterThan(2);
    expect(normal.rolls).toBeLessThan(20);
  });

  it("rusent davantage en difficile", () => {
    const [easy, hard] = [sum("easy"), sum("hard")];
    expect(easy.rolls).toBeLessThan(hard.rolls);
    expect(easy.cover).toBeLessThan(hard.cover);
  });

  it("ne roulent ni dans un mur ni dans le vide", () => {
    const bot = createFighter(
      1,
      "",
      "rosa",
      { x: 0, y: 0, z: 0, yaw: 0 },
      null,
    );
    const enemy = createFighter(0, "", "cowboy", { ...foe, yaw: 0 }, null);
    const around = {
      fighters: [bot, enemy],
      blocks,
      nav,
      hideouts,
      pickups: [],
      kits: [],
    } as const;
    // (dans le couloir de la porte, il n'y a pas la place)
    Object.assign(bot.body, { x: 0, z: 4.3, yaw: Math.PI });
    const brain = createBrain(createRng(4));
    for (let i = 0; i < 1200; i++) {
      const out = { ...still };
      driveBot(bot, brain, { ...around, level: "hard" }, DT, out);
      expect(out.roll ?? 0).toBe(0);
    }
  });
});
