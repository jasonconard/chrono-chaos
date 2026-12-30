import { FALL, claimFall, harmOf } from "./falls";
import { revive } from "./fighter";
import type { Block, Room } from "./room";
import { shove } from "./shove";
import { TOWN } from "./town";
import { type Rules, type WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const FLOOR: Block = {
  ...{ look: "plank", min: [-30, -1, -30], max: [30, 0, 30] },
};

function cliff(more: Partial<Room> = {}, rules: Partial<Rules> = {}) {
  const spots = [0, 12].map((x) => ({ x, y: 0, z: 0, yaw: 0 }));
  const room = {
    ...{ id: TOWN.id, blocks: [FLOOR], targets: [] },
    ...{ spawn: spots[0]!, spawns: spots, pickups: [], kits: [], ...more },
  } as unknown as Room;
  const world = createWorld(room, { bots: ["goro"], seed: 3, rules });
  const { me } = world;
  const foe = world.fighters.find((f) => f !== me)!;
  const log: WorldEvent[] = [];
  const emit = (event: WorldEvent) => log.push(event);
  revive(me, spots[0]!);
  /** Tombe de là, et rend ce que cela a coûté */
  const from = (y: number, who = me, before = () => {}) => {
    who.safe = 0;
    foe.weapon.wait = 99;
    foe.weapon.ammo = 0;
    Object.assign(who.body, { x: 0, y, z: 0, vy: 0, grounded: false });
    before();
    const full = who.health;
    for (let i = 0; i < 240 && !who.body.grounded; i++) {
      stepWorld(world, still, DT, emit);
    }
    return full - who.health;
  };
  return { world, me, foe, log, emit, from };
}
const speedOf = (high: number) => Math.sqrt(2 * 20 * high);

describe("les dégâts de chute", () => {
  it("rien jusqu'à 5 m, puis 12 points par mètre, 80 au plus", () => {
    expect(harmOf(speedOf(4.9))).toBe(0);
    expect(harmOf(speedOf(7.2))).toBeCloseTo(26.4, 1);
    expect(harmOf(speedOf(11.3))).toBeCloseTo(75.6, 1);
    expect(harmOf(speedOf(40))).toBe(FALL.most);
  });

  it("on tombe d'un étage sans mal, mais pas d'un toit", () => {
    expect(cliff().from(4.4)).toBe(0);
    const { from, log, me } = cliff();
    const lost = from(8);
    expect(lost).toBeGreaterThan(30);
    expect(lost).toBeLessThan(40);
    const hits = log.filter((event) => event.type === "hurt");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ who: me, by: me, fall: true });
  });

  it("l'armure amortit", () => {
    const { from, me } = cliff();
    me.armor = 100;
    expect(from(8)).toBe(0);
    expect(me.armor).toBeLessThan(70);
  });

  it("ni un souffle, ni un tremplin, ni l'eau ne comptent", () => {
    const blown = cliff();
    const { me } = blown;
    expect(blown.from(9, me, () => shove(me, 0, 0, 1, 0))).toBe(0);
    const thrown = cliff();
    expect(thrown.from(9, thrown.me, () => (thrown.me.body.soft = true))).toBe(
      0,
    );
    // (la fois d'après, elle compte de nouveau)
    expect(thrown.from(9)).toBeGreaterThan(30);
    const wet = cliff({
      waters: [{ x0: -5, x1: 5, z0: -5, z1: 5, y: 0.6 }],
    } as unknown as Partial<Room>);
    expect(wet.from(9)).toBe(0);
  });

  it("ni les bots, ni celui qui vient d'apparaître, ni celui qui est seul", () => {
    const { from, foe, me } = cliff();
    expect(from(9, foe)).toBe(0);
    expect(from(9, me, () => (me.safe = 9))).toBe(0);
  });

  it("une chute mortelle va à celui qui l'avait touché", () => {
    const { from, me, foe, log } = cliff();
    me.health = 10;
    Object.assign(me, { foe, hurtAge: 1 });
    from(9);
    expect(me.alive).toBe(false);
    expect(foe.kills).toBe(1);
    expect(log.find((event) => event.type === "hurt")).toMatchObject({
      ...{ by: foe, dead: true, fall: true },
    });
    const alone = cliff();
    alone.me.health = 10;
    alone.from(9);
    expect(alone.me.alive).toBe(false);
    expect(alone.foe.kills).toBe(0);
  });

  it("un coup, une mort : tomber ne tue pas pour autant", () => {
    const { from, me } = cliff({}, { lethal: true });
    expect(from(7)).toBeLessThan(30);
    expect(me.alive).toBe(true);
  });

  it("l'hôte ne croit pas n'importe quoi", () => {
    const { world, me, emit } = cliff();
    me.safe = 0;
    for (const odd of ["x", NaN, -20, null, 3]) {
      claimFall(world, me, odd, emit);
    }
    expect(me.health).toBe(100);
    claimFall(world, me, 1e9, emit);
    expect(me.health).toBe(100 - FALL.most);
  });
});
