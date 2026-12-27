import { ARENAS } from "./arenas";
import { BOOST, BOOST_KINDS, boostOf, boostSpots, hidden } from "./boosts";
import { navIn } from "./nav-in";
import { MOVE } from "./player";
import { ROOM, Room } from "./room";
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
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const HALL: Room = {
  ...ROOM,
  ...{ pickups: [], kits: [] },
  boosts: [
    { x: 0, y: 0, z: -2 },
    { x: 8.6, y: 0, z: 4.6 },
  ],
};

const setup = (rules: Partial<Rules> = {}, mirror = false) => {
  const world = createWorld(HALL, {
    ...{ bots: ["rosa"], mirror },
    rules: { boosts: true, ...rules },
  });
  world.fighters.forEach((f) => (f.brain = null));
  const events: WorldEvent[] = [];
  const emit = (event: WorldEvent) => events.push(event);
  const go = (seconds: number, input = still) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, input, DT, emit);
    }
  };
  const { me } = world;
  const foe = world.fighters[1]!;
  const take = (who = me, at = 0) => {
    const { x, y, z } = world.boosts[at]!;
    world.boosts[at]!.wait = 0;
    Object.assign(who.body, { x, y, z });
    go(DT);
  };
  return { world, me, foe, events, emit, go, take };
};

describe("les bonus", () => {
  it("n'existent que si la règle les veut", () => {
    expect(createWorld(HALL, { bots: ["rosa"] }).boosts).toEqual([]);
    expect(setup().world.boosts).toHaveLength(2);
  });

  it("arrive après un moment, se prend, et revient en changeant de sorte", () => {
    const { world, me, events, go, take } = setup();
    const [boost] = world.boosts;
    expect(boost!.wait).toBe(BOOST.first);
    const first = boost!.gives;
    take();
    expect(events).toContainEqual({ type: "boost", who: me, at: 0 });
    expect(boostOf(me)).toBe(first);
    expect(boost!.gives).toBe(BOOST_KINDS[1]);
    me.body.x += 3;
    go(BOOST.lasts[first] + 0.1);
    expect(boostOf(me)).toBeNull();
    go(BOOST.back);
    expect(boost!.wait).toBe(0);
    restart(world);
    expect(boost).toMatchObject({ gives: first, wait: BOOST.first });
  });

  it("se perd en tombant", () => {
    const { me, foe, emit, take } = setup();
    take();
    hurt(createWorld(HALL), me, foe, "torso", "L", 1, emit);
    me.safe = 0;
    me.health = 0;
    me.alive = false;
    expect(boostOf(me)).toBeNull();
  });

  it("double les dégâts", () => {
    const { world, me, foe, emit } = setup();
    const loss = () => {
      foe.health = 100;
      foe.safe = 0;
      hurt(world, foe, me, "torso", "L", 10, emit);
      return 100 - foe.health;
    };
    const usual = loss();
    Object.assign(me, { boost: "force", boosted: 5 });
    expect(loss()).toBeCloseTo(usual * 2);
  });

  it("fait courir plus vite", () => {
    const far = (boost: boolean) => {
      const { me, go } = setup();
      Object.assign(me.body, { x: 0, y: 0, z: 4 });
      Object.assign(me, { boost: "speed", boosted: boost ? 5 : 0 });
      go(0.5, { ...still, moveY: 1 });
      return Math.hypot(me.body.vx, me.body.vz);
    };
    expect(far(false)).toBeCloseTo(MOVE.speed, 1);
    expect(far(true)).toBeCloseTo(MOVE.speed * BOOST.speed, 1);
  });

  it("tire deux fois plus vite et recharge en un éclair", () => {
    const count = (boost: boolean) => {
      const { me, events, go } = setup();
      Object.assign(me, { boost: "rapid", boosted: boost ? 9 : 0 });
      me.weapon.ammo = 1;
      go(1, { ...still, reload: true });
      const ready = me.weapon.ammo === me.weapon.def.magazine;
      me.weapon.ammo = 99;
      for (let i = 0; i < 60; i++) {
        go(DT, { ...still, fire: i % 2 === 0 });
      }
      return { ready, shots: events.filter((e) => e.type === "shot").length };
    };
    const [slow, fast] = [count(false), count(true)];
    expect([slow.ready, fast.ready]).toEqual([false, true]);
    expect(fast.shots).toBeGreaterThan(slow.shots * 1.6);
  });

  it("cache jusqu'au prochain tir", () => {
    const { me, go } = setup();
    Object.assign(me, { boost: "ghost", boosted: 9 });
    go(DT);
    expect(hidden(me)).toBe(true);
    go(DT, { ...still, fire: true });
    expect(hidden(me)).toBe(false);
    go(BOOST.shown + 0.1);
    expect(hidden(me)).toBe(true);
  });

  it("n'est distribué que par l'hôte", () => {
    const { me, take } = setup({}, true);
    take();
    expect(boostOf(me)).toBeNull();
  });
});

describe("places choisies toutes seules", () => {
  it.each(Object.keys(ARENAS) as (keyof typeof ARENAS)[])(
    "à plat, jamais sur un escalier : %s",
    (id) => {
      const nav = navIn(ARENAS[id]);
      const spots = boostSpots(ARENAS[id], nav);
      expect(spots.length).toBe(2);
      for (const { x, y, z } of spots) {
        for (const [dx, dz] of [
          [0.5, 0],
          [-0.5, 0],
          [0, 0.5],
          [0, -0.5],
        ]) {
          expect(nav.heightAt(x + dx!, z + dz!, y)).toBeCloseTo(y, 1);
        }
      }
    },
  );
});
