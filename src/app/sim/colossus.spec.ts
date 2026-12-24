import { ARENAS } from "./arenas";
import type { CastId } from "./cast";
import { BODY } from "./collide";
import { GIANT, headroom } from "./colossus";
import type { Fighter } from "./fighter";
import { MAP_IDS } from "./maps";
import { eyeHeight, eyeOf } from "./player";
import { settled, wins } from "./score";
import { trace } from "./trace";
import {
  PlayerInput,
  Rules,
  WorldEvent,
  createWorld,
  hurt,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const TROUPE: CastId[] = [
  ...(["cowboy", "rosa", "rascasse", "goro", "hana", "lenny", "nyx"] as const),
];
/** Un bout de rue tranquille */
const ASIDE = { x: 3.3, y: 0, z: 2.8 };

const setup = (rules: Partial<Rules> = {}, count = 3, room = ARENAS.town) => {
  const world = createWorld(room, {
    ...{ bots: TROUPE.slice(0, count), seed: 5 },
    rules: { mode: "colossus", ...rules },
  });
  const events: WorldEvent[] = [];
  const emit = (event: WorldEvent) => events.push(event);
  const input: PlayerInput = {
    ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
    ...{ jump: false, fire: false, reload: false },
  };
  const go = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / DT) && !world.match!.over; i++) {
      stepWorld(world, input, DT, emit);
    }
  };
  const kill = (who: Fighter, by: Fighter) => {
    who.safe = 0;
    who.health = 1;
    hurt(world, who, by, "torso", "R", 90, emit);
  };
  const calm = () =>
    world.fighters.forEach((f, i) => {
      f.brain = null;
      Object.assign(f.body, { ...ASIDE, x: ASIDE.x + i * 2.2 });
    });
  const giant = () => world.reign!.who!;
  return { world, events, input, go, kill, calm, giant, emit, me: world.me };
};

describe("le Colosse", () => {
  it("arrive après quelques secondes, tiré au sort, et on l'annonce", () => {
    const { world, events, go, calm } = setup();
    calm();
    go(GIANT.wait - 0.5);
    expect(world.reign!.who).toBeNull();
    expect(world.fighters.every((f) => !f.giant)).toBe(true);
    go(1);
    const { who } = world.reign!;
    expect(who).not.toBeNull();
    expect(world.fighters.filter((f) => f.giant)).toEqual([who]);
    expect(who!.health).toBe(GIANT.health);
    expect(events.filter(({ type }) => type === "crown")).toHaveLength(1);
    // (il grandit sous nos yeux, puis le reste)
    expect(who!.body.grown).toBeLessThan(GIANT.size);
    go(1.5);
    expect(who!.body.grown).toBeCloseTo(GIANT.size, 2);
  });

  it("marque des secondes, et des points par victime", () => {
    const { world, go, calm, kill, giant } = setup();
    calm();
    go(GIANT.wait + 0.1);
    const king = giant();
    const other = world.fighters.find((f) => f !== king)!;
    const before = king.points;
    go(5);
    expect(king.points - before).toBeCloseTo(5, 1);
    expect(other.points).toBe(0);
    kill(other, king);
    go(DT);
    expect(king.points - before).toBeCloseTo(5 + GIANT.kill, 1);
  });

  it("passe la main à qui l'abat, aussitôt", () => {
    const { world, events, go, calm, kill, giant } = setup();
    calm();
    go(GIANT.wait + 0.1);
    const old = giant();
    const next = world.fighters.find((f) => f !== old)!;
    next.health = 12;
    kill(old, next);
    go(DT);
    expect(giant()).toBe(next);
    expect(next.health).toBe(GIANT.health);
    expect(old.giant).toBe(false);
    expect(events.at(-1)).toMatchObject({
      type: "crown",
      who: next,
      from: old,
    });
    // (celui qui tombe revient à sa taille)
    go(4);
    expect(old.alive).toBe(true);
    expect(old.body.grown ?? 1).toBe(1);
    expect(old.health).toBeLessThanOrEqual(100);
  });

  it("tombé tout seul, laisse la place au sort", () => {
    const { world, go, calm, giant } = setup();
    calm();
    go(GIANT.wait + 0.1);
    const old = giant();
    Object.assign(old, { alive: false, health: 0, since: 0, killer: null });
    go(GIANT.heir - 0.5);
    expect(world.reign!.who).toBeNull();
    go(1);
    expect(world.reign!.who).not.toBeNull();
    expect(world.reign!.who).not.toBe(old);
  });

  it("a tout le monde contre lui : entre eux, les autres ne se blessent pas", () => {
    const { world, go, calm, giant, emit } = setup({ friendly: true });
    calm();
    const [a, b] = world.fighters;
    hurt(world, a!, b!, "torso", "R", 50, emit);
    expect(a!.health).toBe(100);
    go(GIANT.wait + 2);
    const king = giant();
    const [c, d] = world.fighters.filter((f) => f !== king);
    hurt(world, c!, d!, "torso", "R", 50, emit);
    expect(c!.health).toBe(100);
    hurt(world, king, d!, "torso", "R", 50, emit);
    expect(king.health).toBeLessThan(GIANT.health);
    hurt(world, c!, king, "torso", "R", 50, emit);
    expect(c!.health).toBeLessThan(100);
  });

  it("ne tombe pas d'un seul coup, même quand un tir tue", () => {
    const { world, go, calm, giant, emit } = setup({ lethal: true });
    calm();
    go(GIANT.wait + 2);
    const king = giant();
    const other = world.fighters.find((f) => f !== king)!;
    hurt(world, king, other, "torso", "R", 30, emit);
    expect(king.alive).toBe(true);
    hurt(world, other, king, "torso", "R", 5, emit);
    expect(other.alive).toBe(false);
  });

  it("blesse qui le touche, sans l'achever d'un coup", () => {
    const { world, go, calm, giant } = setup();
    calm();
    go(GIANT.wait + 2);
    const king = giant();
    const other = world.fighters.find((f) => f !== king)!;
    Object.assign(other.body, {
      ...{ x: king.body.x + 1, y: king.body.y, z: king.body.z },
    });
    other.safe = 0;
    go(0.2);
    expect(other.health).toBeLessThan(90);
    expect(other.health).toBeGreaterThan(50);
  });

  it("ne se soigne pas, ne roule pas, ne se cache pas", () => {
    const { world, go, calm, me, input } = setup({}, 1);
    calm();
    world.reign!.wait = 0;
    const [, bot] = world.fighters;
    bot!.alive = false;
    bot!.since = -99;
    go(1);
    expect(me.giant).toBe(true);
    me.health = 40;
    const kit = world.kits.find(({ gives }) => gives === "health")!;
    Object.assign(me.body, { x: kit.x, y: kit.y, z: kit.z });
    go(0.2);
    expect(me.health).toBe(40);
    Object.assign(input, { moveY: 1, crouch: true, cover: true });
    go(0.6);
    expect(["slide", "roll", "cover"]).not.toContain(me.body.stance.mode);
  });

  it("gagne en arrivant au but, et une nouvelle partie repart de zéro", () => {
    const { world, go, calm, giant } = setup({ points: 30 });
    calm();
    go(GIANT.wait + 1);
    const king = giant();
    king.points = 30;
    expect(settled(world)).toBe(true);
    expect(wins(world, king)).toBe(true);
    go(DT);
    expect(world.match!.over).toBe(true);
    restart(world);
    expect(world.reign).toMatchObject({ who: null });
    expect(world.fighters.every((f) => !f.giant && f.points === 0)).toBe(true);
    expect(world.fighters.every((f) => f.health === 100)).toBe(true);
  });
});

describe("la taille du Colosse", () => {
  const crown = (room = ARENAS.town) => {
    const game = setup({}, 1, room);
    const { world, me } = game;
    world.fighters[1]!.brain = null;
    Object.assign(world.fighters[1]!, { alive: false, since: -1e9 });
    world.reign!.wait = 0;
    game.go(1.5);
    expect(me.giant).toBe(true);
    return game;
  };

  it("se touche là où on le voit", () => {
    const { world, me } = crown();
    const by = world.fighters[1]!;
    const { x, y, z } = me.body;
    const ray = (up: number) => ({
      ...{ x, y: y + up, z: z - 6, dx: 0, dy: 0, dz: 1 },
    });
    me.body.yaw = 0;
    expect(trace(world, by, ray(1.7 * GIANT.size), 9)?.zone).toBe("head");
    expect(trace(world, by, ray(1.1 * GIANT.size), 9)?.zone).toBe("torso");
    expect(trace(world, by, ray(2.02 * GIANT.size), 9)?.fighter).toBeFalsy();
    expect(eyeHeight(me.body)).toBeCloseTo(y + BODY.eye * GIANT.size, 1);
  });

  it("se baisse sous un plafond, et ses yeux n'y entrent jamais", () => {
    // Un couloir de 2 m de haut, puis l'air libre
    const blocks = [
      { min: [-20, -1, -20], max: [20, 0, 20] },
      { min: [-3, 2, -10], max: [3, 3, -4] },
    ] as const;
    const room = { ...ARENAS.town, blocks, kits: [], pickups: [], panes: [] };
    const { world, me, input, go } = crown({
      ...room,
      ...{ doors: [], props: [], bases: undefined },
      ...{ spawns: [{ x: 0, y: 0, z: 6, yaw: 0 }] },
    } as never);
    Object.assign(me.body, { x: 0, y: 0, z: 2, yaw: 0 });
    input.moveY = 1;
    let low = Infinity;
    for (let i = 0; i < 180; i++) {
      go(DT);
      if (me.body.z < -4 && me.body.z > -10) {
        low = Math.min(low, eyeHeight(me.body));
        expect(eyeHeight(me.body)).toBeLessThan(1.95);
      }
    }
    // (il est passé, sans perdre son allure, et il est de nouveau grand)
    expect(low).toBeLessThan(1.9);
    expect(me.body.z).toBeLessThan(-11);
    expect(world.reign!.who).toBe(me);
    expect(me.body.grown).toBeCloseTo(GIANT.size, 2);
    expect(me.body.stance.stoop).toBe(false);
  });

  it("passe partout où passent les autres, sur les six cartes", () => {
    for (const id of MAP_IDS) {
      const room = ARENAS[id];
      const world = createWorld(room, {
        ...{ bots: TROUPE.slice(0, 5), seed: 9 },
        rules: { mode: "colossus", points: 1e9, time: 1e9 },
      });
      world.me.safe = Infinity;
      const still: PlayerInput = {
        ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
        ...{ jump: false, fire: false, reload: false },
      };
      const eye = { x: 0, y: 0, z: 0 };
      let inside = 0;
      let stuck = 0;
      let last = { x: 0, z: 0 };
      for (let i = 0; i < 60 * 60; i++) {
        stepWorld(world, still, DT, () => undefined);
        const who = world.reign!.who;
        if (!who?.alive) {
          continue;
        }
        eyeOf(who.body, eye);
        const { x: ex, y: ey, z: ez } = eye;
        const buried = room.blocks.some(
          ({ min, max, rise }) =>
            !rise && [ex, ey, ez].every((v, k) => v > min[k]! && v < max[k]!),
        );
        inside += buried ? 1 : 0;
        if (i % 600 === 0) {
          const { x, z } = who.body;
          stuck += Math.hypot(x - last.x, z - last.z) < 0.3 ? 1 : 0;
          last = { x, z };
        }
      }
      expect(inside, id).toBe(0);
      expect(stuck, id).toBeLessThan(3);
    }
  }, 60_000);

  it("connaît la hauteur libre au-dessus de lui", () => {
    const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grounded: true };
    const roof = { min: [-1, 2.2, -1], max: [1, 3, 1] } as never;
    expect(headroom(body, [roof])).toBeCloseTo(2.2);
    expect(headroom({ ...body, x: 5 }, [roof])).toBe(Infinity);
    // (il voit venir le linteau)
    expect(headroom({ ...body, x: 2, vx: -6 }, [roof])).toBeCloseTo(2.2);
  });
});

describe("les bots contre le Colosse", () => {
  it("le chassent, l'abattent, et le trône change de mains", () => {
    const game = setup({ points: 1e6, time: 600 }, 7, ARENAS.castle);
    game.world.me.safe = Infinity;
    game.go(150);
    const crowned = game.events.filter(({ type }) => type === "crown");
    expect(crowned.length).toBeGreaterThan(2);
    expect(
      game.world.fighters.filter((f) => f.points > 5).length,
    ).toBeGreaterThan(1);
  }, 60_000);
});
