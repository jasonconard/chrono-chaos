import { revive } from "./fighter";
import { crackOf, gloomAt, phaseOf, poolOf } from "./grudge";
import { HORDE, noOne, troopsOf } from "./horde";
import { KARAOKE } from "./karaoke";
import type { Block, Room } from "./room";
import { SINK } from "./stunt";
import { trace } from "./trace";
import { WorldEvent, createWorld, hurt, stepWorld } from "./world";
import type { Zone } from "./zones";

const DT = 1 / 60;
const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const FLOOR: Block = {
  ...{ look: "plank", min: [-30, -1, -30], max: [30, 0, 30] },
};

/** Une plaine, un joueur au milieu, et Dame Rancune à `far` mètres au nord */
function duel(far: number, more: Partial<Room> = {}, walls: Block[] = []) {
  const spot = { x: 0, y: 0, z: 0, yaw: 0 };
  const room = {
    ...{ id: KARAOKE.id, blocks: [FLOOR, ...walls], targets: [] },
    ...{ spawn: spot, spawns: [spot], pickups: [], kits: [], ...more },
  } as unknown as Room;
  const world = createWorld(room, {
    ...{ bots: [{ name: "r", cast: "rancune" as const }], seed: 5 },
    rules: { mode: "horde" },
  });
  const { me } = world;
  const foe = world.fighters.find((f) => f !== me)!;
  const due = { ...noOne(), personne: 1 };
  Object.assign(world.siege!, { wave: 9, resting: false, wait: 999, due });
  revive(foe, { x: 0, y: 0, z: -far, yaw: Math.PI });
  Object.assign(foe, { safe: 0, health: 1000, since: 5 });
  revive(me, spot);
  me.safe = 0;
  foe.stunt!.wait = 0;
  const log: WorldEvent[] = [];
  const emit = (event: WorldEvent) => log.push(event);
  const go = (seconds: number, each = () => {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, still, DT, emit);
      each();
    }
  };
  const count = (type: WorldEvent["type"]) =>
    log.filter((event) => event.type === type).length;
  const hit = (zone: Zone = "torso", force = 5) =>
    hurt(world, foe, me, zone, "R", force, emit);
  return { world, me, foe, log, go, count, hit };
}

const gap = ({ me, foe }: ReturnType<typeof duel>) =>
  Math.hypot(me.body.x - foe.body.x, me.body.z - foe.body.z);

describe("Dame Rancune", () => {
  it("sanglote, disparaît, puis surgit tout près et projette", () => {
    const one = duel(10);
    const { me, foe, log, go, count } = one;
    const full = me.health;
    go(0.1);
    expect(log[0]).toMatchObject({ type: "stunt", perk: "sink" });
    expect(phaseOf(foe)).toBe("dive");
    expect(poolOf(foe)).toBeNull();
    go(SINK.windup);
    expect(phaseOf(foe)).toBe("under");
    expect(count("pool")).toBe(1);
    // (la flaque dit où, assez longtemps pour s'écarter)
    expect(gap(one)).toBeGreaterThan(1);
    expect(gap(one)).toBeLessThan(2.2);
    expect(poolOf(foe)).toMatchObject({ x: foe.body.x, z: foe.body.z });
    go(SINK.pool);
    expect(phaseOf(foe)).toBe("surge");
    expect(me.health).toBe(full);
    go(SINK.strike);
    expect(count("claw")).toBe(1);
    expect(count("buffet")).toBe(1);
    expect(me.health).toBeLessThan(full);
    // (il a le temps de s'éloigner)
    go(1.4);
    expect(count("claw")).toBe(1);
  });

  it("surgit surtout dans le dos", () => {
    const { me, foe, go } = duel(10);
    me.body.yaw = 0;
    go(SINK.windup + 0.1);
    // (le joueur regarde vers z-)
    expect(foe.body.z).toBeGreaterThan(0.5);
  });

  it("un pas de côté l'évite", () => {
    const { me, foe, go, count } = duel(10);
    go(SINK.windup + 0.2);
    me.body.x = -foe.body.x * 4 - 3;
    me.body.z = -4;
    go(SINK.pool + SINK.strike);
    expect(count("claw")).toBe(0);
  });

  it("sous l'encre, on ne touche que la flaque : elle en sort sonnée", () => {
    const { world, me, foe, go, hit, count } = duel(10);
    go(SINK.windup + 0.2);
    const { x, z } = foe.body;
    const over = { dx: 0, dy: 0, dz: -1, x, y: 1.2, z: z + 5 };
    expect(trace(world, me, over, 20)).toBeNull();
    const down = { dx: 0, dy: -1, dz: 0, x: x + 0.3, y: 1.6, z };
    const seen = trace(world, me, down, 20)!;
    expect(seen.fighter).toBe(foe);
    expect(seen.y).toBeLessThan(0.1);
    hit(seen.zone!);
    expect(count("daze")).toBe(1);
    expect(phaseOf(foe)).toBeNull();
    // (sonnée, son masque encaisse double)
    const before = foe.health;
    hit("head");
    const stunned = before - foe.health;
    go(SINK.daze - 0.2);
    expect(count("claw")).toBe(0);
    expect(foe.stunt!.daze).not.toBeNull();
    go(0.4);
    expect(foe.stunt!.daze).toBeNull();
    const after = foe.health;
    hit("head");
    expect(stunned).toBeCloseTo((after - foe.health) * SINK.frail);
  });

  it("à mi-vie, son masque se fend et elle surgit trois fois", () => {
    const { me, foe, go, count, hit } = duel(10);
    foe.stunt!.wait = 99;
    foe.health = HORDE.health.rancune / 2 + 1;
    go(0.1);
    expect(crackOf(foe)).toBe(false);
    hit("torso", 20);
    go(0.05);
    expect(count("crack")).toBe(1);
    go(SINK.split);
    expect(crackOf(foe)).toBe(true);
    const all = SINK.crack + SINK.windup + 3 * (SINK.pool + SINK.rise) + 0.3;
    go(all, () => (me.health = 100));
    expect(count("pool")).toBe(3);
    expect(phaseOf(foe)).toBeNull();
    // (une seule fois ; ensuite, elle recommence à surgir une par une)
    go(0.5);
    expect(count("crack")).toBe(1);
    expect(foe.stunt!.left).toBeLessThan(2);
  });

  it("une balle ne l'arrête pas", () => {
    const { foe, go, hit } = duel(10);
    go(0.4);
    hit();
    go(0.05);
    expect(foe.gag).toBeNull();
    expect(phaseOf(foe)).toBe("dive");
  });

  it("un passage fermé par un talisman l'arrête", () => {
    // (un mur sur toute la largeur, une seule porte)
    const wall = (from: number, to: number): Block => ({
      ...{ look: "plank", min: [from, 0, -4.2], max: [to, 3, -3.8] },
    });
    const door = {
      ...{ x: 0.25, y: 0, z: -4, along: "x", wide: 2, high: 2.5, marks: [] },
    };
    const two = [wall(-30, -0.75), wall(1.25, 30)];
    const shut = duel(8, { wards: [door], charms: [] } as never, two);
    Object.assign(shut.world.wards!.spots[0]!, { open: false, left: 99 });
    shut.go(3);
    expect(shut.count("stunt")).toBe(0);
    const open = duel(8, { wards: [door], charms: [] } as never, two);
    open.go(3);
    expect(open.count("stunt")).toBe(1);
    expect(open.count("pool")).toBe(1);
  });

  it("baisse les lumières de qui l'a près de soi", () => {
    const { world, me, go } = duel(10);
    expect(gloomAt(world.fighters, me.body)).toBe(0);
    go(1);
    expect(gloomAt(world.fighters, me.body)).toBeGreaterThan(0.5);
    expect(gloomAt(world.fighters, { x: 25, z: 25 })).toBe(0);
  });

  it("vient une vague sur deux dès la 8, puis à deux dès la 12", () => {
    const casts = troopsOf(9, [], "karaoke").map(({ cast }) => cast);
    expect(casts.filter((one) => one === "rancune")).toHaveLength(2);
    const world = createWorld(KARAOKE, {
      ...{ bots: troopsOf(9, [], "karaoke"), rules: { mode: "horde" } },
      seed: 11,
    });
    const due = (wave: number) => {
      const siege = world.siege!;
      Object.assign(siege, { wave: wave - 1, resting: true, wait: 0 });
      Object.assign(world.me, { health: 100, safe: 1 });
      let seen = 0;
      stepWorld(world, still, DT, (event) => {
        seen = event.type === "wave" ? siege.due.rancune : seen;
      });
      return seen;
    };
    expect([5, 7, 8, 11, 12, 20].map(due)).toEqual([0, 0, 1, 0, 2, 2]);
  });
});
