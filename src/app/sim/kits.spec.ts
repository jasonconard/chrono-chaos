import { createBrain } from "./bot";
import { FIGHT } from "./fighter";
import { KIT } from "./kits";
import { createRng } from "./rng";
import { ZONES } from "./zones";
import { ROOM, Room } from "./room";
import {
  PlayerInput,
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
  pickups: [],
  kits: [
    { x: 0, y: 0, z: -2, gives: "health" },
    { x: 8.6, y: 0, z: 4.6, gives: "armor" },
  ],
};

const setup = (mirror = false) => {
  const world = createWorld(HALL, { bots: ["rosa"], mirror });
  world.fighters.forEach((f) => (f.brain = null));
  const events: WorldEvent[] = [];
  const emit = (event: WorldEvent) => events.push(event);
  const go = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, still, DT, emit);
    }
  };
  const stand = (who: number, kit: number) => {
    const { x, y, z } = world.kits[kit]!;
    Object.assign(world.fighters[who]!.body, { x, y, z });
  };
  const { me } = world;
  const foe = world.fighters[1]!;
  foe.strength = 1;
  const hit = (zone: "torso" | "head", damage: number) =>
    hurt(world, me, foe, zone, "L", damage, emit);
  return { world, me, foe, events, go, stand, hit };
};

describe("santé", () => {
  it("ne remonte pas toute seule", () => {
    const { me, go } = setup();
    me.health = 40;
    go(20);
    expect(me.health).toBe(40);
  });
});

describe("kit de soin", () => {
  it("rend de la santé, puis disparaît un moment", () => {
    const { world, me, events, go, stand } = setup();
    me.health = 30;
    stand(0, 0);
    go(DT);
    expect(me.health).toBe(30 + KIT.heal);
    expect(events).toContainEqual({ type: "kit", who: me, at: 0 });
    go(KIT.back - 1);
    expect(me.health).toBe(30 + KIT.heal);
    expect(world.kits[0]!.wait).toBeGreaterThan(0);
    go(1.1);
    expect(me.health).toBe(FIGHT.health);
  });

  it("reste là pour qui n'en a pas besoin", () => {
    const { world, me, go, stand } = setup();
    stand(0, 0);
    go(1);
    expect(world.kits[0]!.wait).toBe(0);
    expect(me.health).toBe(FIGHT.health);
  });

  it("ne relève pas un vaincu", () => {
    const { world, me, go, stand } = setup();
    Object.assign(me, { alive: false, health: 0 });
    stand(0, 0);
    go(1);
    expect(world.kits[0]!.wait).toBe(0);
  });

  it("revient à la partie suivante", () => {
    const { world, me, go, stand } = setup();
    me.health = 10;
    stand(0, 0);
    go(DT);
    restart(world);
    expect(world.kits[0]!.wait).toBe(0);
  });

  it("n'est distribué que par l'hôte", () => {
    const { me, go, stand } = setup(true);
    me.health = 30;
    stand(0, 0);
    go(1);
    expect(me.health).toBe(30);
  });
});

describe("armure", () => {
  it("se porte en marchant dessus, et encaisse avant la santé", () => {
    const { me, go, stand, hit } = setup();
    stand(0, 1);
    go(DT);
    expect(me.armor).toBe(KIT.armor);
    hit("torso", 20);
    expect(me.health).toBe(FIGHT.health);
    expect(me.armor).toBeCloseTo(KIT.armor - 20 * ZONES.torso.damage);
  });

  it("laisse passer ce qu'elle ne peut plus encaisser", () => {
    const { me, hit } = setup();
    me.armor = 10;
    hit("torso", 30);
    expect(me.armor).toBe(0);
    expect(me.health).toBeCloseTo(FIGHT.health + 10 - 30 * ZONES.torso.damage);
  });

  it("ne protège pas la tête", () => {
    const { me, hit } = setup();
    me.armor = KIT.armor;
    hit("head", 10);
    expect(me.armor).toBe(KIT.armor);
    expect(me.health).toBeLessThan(FIGHT.health);
  });

  it("se perd en mourant", () => {
    const { me, go, hit } = setup();
    me.armor = KIT.armor;
    hit("head", 500);
    go(FIGHT.respawn + 0.1);
    expect(me).toMatchObject({ alive: true, armor: 0 });
  });
});

describe("un bot blessé", () => {
  it("va chercher un kit de soin", () => {
    let healed = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { world, me, foe, go } = setup();
      me.alive = false;
      me.since = -100;
      foe.brain = createBrain(createRng(seed));
      foe.health = 25;
      go(12);
      healed += foe.health > 25 ? 1 : 0;
      expect(world.fighters).toContain(foe);
    }
    expect(healed).toBe(6);
  });
});
