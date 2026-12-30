import { CASTS, type CastId, UNDEAD } from "./cast";
import { type Fighter, revive } from "./fighter";
import { HORDE, noOne, strideOf, troopsOf } from "./horde";
import { MANOR } from "./manor";
import { FALL, PERKS, PERK_OF, debutsAt, perkOf, sunk } from "./perks";
import type { Block, Room } from "./room";
import { trace } from "./trace";
import { WorldEvent, createWorld, hurt, stepWorld } from "./world";

const DT = 1 / 60;
const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const slab = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "plank" as const, min, max },
});
const FLOOR = slab([-30, -1, -30], [30, 0, 30]);

/** Une plaine nue, un joueur au milieu, et un seul mort-vivant à `far` mètres */
function duel(cast: CastId, far: number, walls: Block[] = [], wave = 9) {
  const spot = { x: 0, y: 0, z: 0, yaw: 0 };
  const room = {
    ...{ id: MANOR.id, blocks: [FLOOR, ...walls], targets: [] },
    ...{ spawn: spot, spawns: [spot], pickups: [], kits: [] },
  } as unknown as Room;
  const world = createWorld(room, {
    bots: [{ name: cast, cast, undead: UNDEAD[cast]! }],
    rules: { mode: "horde" },
    seed: 5,
  });
  const { me } = world;
  const foe = world.fighters.find((f) => f !== me)!;
  Object.assign(world.siege!, {
    wave,
    resting: false,
    wait: 999,
    due: { ...noOne(), zombie: 1 },
  });
  revive(foe, { x: 0, y: 0, z: -far, yaw: Math.PI });
  Object.assign(foe, { safe: 0, health: 1000, since: 5 });
  revive(me, spot);
  me.safe = 0;
  if (foe.stunt) {
    foe.stunt.wait = 0;
  }
  const log: WorldEvent[] = [];
  const go = (seconds: number, each = () => {}) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, still, DT, (event) => log.push(event));
      each();
    }
  };
  const count = (type: WorldEvent["type"]) =>
    log.filter((event) => event.type === type).length;
  const leg = () =>
    hurt(world, foe, me, "leg", "R", 5, (event) => log.push(event));
  return { world, me, foe, log, go, count, leg };
}

describe("les atouts de la horde", () => {
  it("en donnent un à chaque mort-vivant, parfois le même à deux", () => {
    const dead = CASTS.filter((id) => UNDEAD[id]);
    expect(dead.every((id) => PERK_OF[id])).toBe(true);
    expect(PERK_OF.frisson).toBe("howl");
    expect(new Set(dead.map((id) => PERK_OF[id])).size).toBe(4);
    expect(PERK_OF.compost).toBe(PERK_OF.girolle);
    expect(PERK_OF.rosa).toBeUndefined();
  });

  it("un créé prend celui d'un des siens", () => {
    const made = { id: "x" } as never;
    const { id, cast } = { id: 4, cast: "bruno" as const };
    const zombie = perkOf({ id, cast, made, undead: "zombie" });
    expect(["rush", "howl", "acid", "brute"]).toContain(zombie);
    expect(["acid", "brute"]).toContain(
      perkOf({ id, cast, made, undead: "mutant" }),
    );
    expect(perkOf({ id, cast, made, undead: null })).toBeNull();
  });

  it("arrivent peu à peu, une vague plus tard en facile", () => {
    const world = createWorld(MANOR, {
      ...{ bots: troopsOf(9), rules: { mode: "horde" } },
    });
    const all = () =>
      [1, 2, 3, 4, 5, 6, 7].map((wave) => debutsAt(world, wave).join());
    expect(all()).toEqual(["", "", "rush", "howl", "acid", "brute", ""]);
    world.level = "easy";
    expect(all()).toEqual(["", "", "", "rush", "howl", "acid", "brute"]);
    const early = duel("suaire", 7, [], 2);
    early.go(3);
    expect(early.count("stunt")).toBe(0);
  });

  it("la ruée : elle se ramasse sur place, puis file plus vite que le joueur", () => {
    const { foe, go, log } = duel("suaire", 8);
    go(0.1);
    expect(log[0]).toMatchObject({ type: "stunt", perk: "rush" });
    const from = foe.body.z;
    go(PERKS.rush.windup - 0.2);
    expect(Math.abs(foe.body.z - from)).toBeLessThan(0.3);
    let top = 0;
    go(0.8, () => (top = Math.max(top, foe.body.vz)));
    expect(top).toBeGreaterThan(6.5);
  });

  it("la ruée va tout droit : un pas de côté l'évite", () => {
    const { me, foe, go } = duel("suaire", 8);
    go(PERKS.rush.windup + 0.1);
    me.body.x = 4;
    go(0.7);
    expect(Math.abs(foe.body.x)).toBeLessThan(0.5);
  });

  it("un coup dans les jambes coupe son élan", () => {
    const { foe, go, leg } = duel("suaire", 8);
    go(0.3);
    leg();
    go(0.1);
    expect(foe.stunt).toMatchObject({ since: null });
    expect(foe.stunt!.wait).toBeGreaterThan(5);
  });

  it("le hurlement presse les autres, pas elle", () => {
    const { world, foe, go, count } = duel("rogaton", 9);
    const pal = { ...foe, id: 7, hasty: 0, stunt: null };
    (world.fighters as Fighter[]).push(pal);
    const before = strideOf(world, pal);
    go(PERKS.howl.windup + 0.1);
    expect(count("howl")).toBe(1);
    expect(pal.hasty).toBeGreaterThan(4);
    expect(foe.hasty).toBe(0);
    expect(strideOf(world, pal)).toBeGreaterThan(before * 1.2);
  });

  it("l'acide touche qui reste en place, et manque qui bouge", () => {
    const stays = duel("compost", 9);
    stays.go(2);
    expect(stays.count("spit")).toBe(1);
    expect(stays.count("splat")).toBe(1);
    expect(stays.me.health).toBeCloseTo(100 - PERKS.acid.damage * 0.8, 0);
    const moves = duel("compost", 9);
    moves.go(PERKS.acid.windup + 0.1);
    moves.me.body.x = 3;
    moves.go(1.5);
    expect(moves.count("splat")).toBe(1);
    expect(moves.me.health).toBe(100);
  });

  it("personne ne crache à travers un mur", () => {
    const wall = slab([-20, 0, -5], [20, 4, -4]);
    const { go, count } = duel("compost", 9, [wall]);
    go(1.5);
    expect(count("spit")).toBe(0);
  });

  it("le revers projette, puis il lui faut souffler", () => {
    const { me, go, count } = duel("canape", 1);
    let far = 0;
    go(0.6, () => (far = Math.max(far, me.body.z)));
    expect(count("claw")).toBe(1);
    expect(far).toBeGreaterThan(1);
    const soft = duel("suaire", 1);
    soft.go(0.6);
    // (au contact, les corps se poussent toujours un peu)
    expect(Math.abs(soft.me.body.z)).toBeLessThan(0.8);
  });
});

describe("les faux pas", () => {
  it("un tir dans la jambe étale un zombie, le temps de se relever", () => {
    const { foe, go, leg, count } = duel("canape", 1);
    leg();
    expect(foe.gag).toMatchObject({ fall: true, length: FALL.length });
    go(FALL.length - 0.1);
    expect(count("claw")).toBe(0);
    go(0.5);
    expect(foe.gag).toBeNull();
    expect(count("claw")).toBe(1);
  });

  it("déjà au sol, il ne retombe pas de plus belle", () => {
    const { foe, go, leg } = duel("canape", 5);
    leg();
    go(1);
    leg();
    expect(foe.gag!.since).toBeGreaterThan(0.9);
  });

  it("un mutant encaisse, un vivant réagit comme avant", () => {
    const { foe, leg } = duel("demesure", 5);
    leg();
    expect(foe.gag).toBeNull();
    const world = createWorld(MANOR, { bots: ["rosa"] });
    const rosa = world.fighters.find((f) => f !== world.me)!;
    rosa.safe = 0;
    hurt(world, rosa, world.me, "leg", "R", 5, () => undefined);
    expect(rosa.gag!.fall).toBeUndefined();
  });

  it("au sol, on le touche au sol", () => {
    const { world, me, foe, go, leg } = duel("canape", 6);
    leg();
    go(1);
    expect(sunk(foe)).toBeCloseTo(FALL.drop);
    const { x, z } = foe.body;
    const shot = (y: number) =>
      trace(world, me, { x, y, z: z + 4, dx: 0, dy: 0, dz: -1 }, 10);
    expect(shot(1.55)?.fighter).toBeUndefined();
    expect(shot(0.75)?.fighter).toBe(foe);
  });

  it("il trébuche parfois tout seul, jamais un mutant", () => {
    const falls = (cast: CastId) => {
      const { me, foe, go, count } = duel(cast, 20, [], 1);
      me.safe = Infinity;
      // (toujours loin : il ne fait que marcher)
      go(240, () => {
        foe.body.z = foe.body.z > -8 ? -20 : foe.body.z;
        foe.since = 5;
      });
      return count("stumble");
    };
    expect(falls("canape")).toBeGreaterThan(10);
    expect(falls("canape")).toBeLessThan(35);
    expect(falls("demesure")).toBe(0);
  });

  it("personne ne bouge en sortant de terre", () => {
    const { world, foe } = duel("suaire", 8);
    foe.since = HORDE.rise / 2;
    expect(strideOf(world, foe)).toBe(0);
  });
});
