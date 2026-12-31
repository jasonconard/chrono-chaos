import type { CastId } from "./cast";
import { FIGHT, Fighter } from "./fighter";
import { ROOM } from "./room";
import { TOWN } from "./town";
import { TWIST, Twists } from "./twists";
import {
  PlayerInput,
  Rules,
  WorldEvent,
  createWorld,
  hurt,
  restart,
  stepWorld,
} from "./world";
import { ARMS } from "./armory";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const TROUPE: CastId[] = ["rosa", "rascasse", "goro", "hana", "lenny", "nyx"];

const setup = (
  twists: Twists,
  rules: Partial<Rules> = {},
  { count = 3, room = ROOM, seed = 1, mirror = false, humans = 1 } = {},
) => {
  const world = createWorld(room, {
    ...{ rules, seed, twists, mirror },
    bots: TROUPE.slice(0, count),
    humans: Array.from({ length: humans }, (_, i) => ({
      name: `J${i}`,
      cast: "cowboy" as const,
    })),
  });
  const events: WorldEvent[] = [];
  const emit = (event: WorldEvent) => events.push(event);
  const go = (seconds: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, { ...still, ...input }, DT, emit);
    }
  };
  world.fighters.forEach((f) => (f.brain = null));
  const hit = (who: Fighter, by: Fighter, zone: "head" | "torso", n = 999) => {
    who.safe = 0;
    hurt(world, who, by, zone, "R", n, emit);
  };
  return { world, events, go, hit };
};

describe("les règles tordues", () => {
  it("ne valent jamais en ligne", () => {
    const twists = { single: true, headOnly: true } as const;
    expect(setup(twists).world.twists).toEqual(twists);
    expect(setup(twists, {}, { mirror: true }).world.twists).toBeNull();
    expect(setup(twists, {}, { humans: 2 }).world.twists).toBeNull();
  });

  it("met mon camp en sous-effectif, chacun de son côté", () => {
    const { world } = setup(
      ...([{ allies: 2 }, { mode: "teams" }] as const),
      ...([{ count: 6, room: TOWN }] as const),
    );
    expect(world.fighters.map(({ camp }) => camp)).toEqual([
      ...[0, 0, 1, 1, 1, 1, 1],
    ]);
    const spots = () =>
      new Set(world.fighters.map(({ body: { x, z } }) => `${x} ${z}`)).size;
    expect(spots()).toBe(7);
    restart(world);
    expect(spots()).toBe(7);
  });

  it("ne me laisse qu'une balle par chargeur, sans m'en voler", () => {
    const { world, events, go } = setup({ single: true });
    const { me } = world;
    const all = me.weapon.ammo + me.weapon.spare;
    go(0.1);
    expect(me.weapon).toMatchObject({ ammo: 1, spare: all - 1 });
    go(1, { fire: true });
    const shots = () =>
      events.filter((e) => e.type === "shot" && e.by === me).length;
    expect(shots()).toBe(1);
    go(3, { fire: true });
    expect(shots()).toBeGreaterThan(1);
    expect(shots()).toBeLessThan(5);
    // (les autres gardent leur chargeur)
    expect(world.fighters[1]!.weapon.ammo).toBeGreaterThan(1);
  });

  it("recharge un fusil à pompe cartouche par cartouche, une seule fois", () => {
    const { world, go } = setup({ single: true });
    const { me } = world;
    me.weapon = { ...me.weapon, def: ARMS.pump, ammo: 0, spare: 5 };
    go(4);
    expect(me.weapon).toMatchObject({ ammo: 1, spare: 4, reloading: 0 });
  });

  it("ne compte que les tirs à la tête", () => {
    const { world, events, hit } = setup({ headOnly: true });
    const [me, foe] = world.fighters as [Fighter, Fighter];
    hit(foe, me, "torso");
    expect(foe.health).toBe(FIGHT.health);
    expect(events).toEqual([]);
    hit(foe, me, "head");
    expect(foe.alive).toBe(false);
  });

  it("fait perdre de la vie à qui ne bouge pas, jusqu'à en mourir", () => {
    const { world, go } = setup({ restless: true });
    const { me } = world;
    go(TWIST.patience - 0.1);
    expect(me.health).toBe(FIGHT.health);
    go(2);
    expect(me.health).toBeLessThan(FIGHT.health);
    const { health } = me;
    go(2, { moveY: 1, yaw: 0.6 });
    expect(health - me.health).toBeLessThanOrEqual(TWIST.sting);
    go(20);
    expect(me.deaths).toBeGreaterThan(0);
    expect(me.kills).toBe(0);
  });

  it("me désarme après chaque victime, au pas suivant", () => {
    const { world, events, hit, go } = setup({ disarm: true });
    const [me, foe] = world.fighters as [Fighter, Fighter];
    me.bag = [];
    hit(foe, me, "torso");
    // (le tir qui vient de partir se montre encore avec son arme)
    expect(me.weapon.def.id).toBe("revolver");
    go(DT);
    expect(me.weapon.def.id).toBe("pan");
    expect(me.bag).toEqual([]);
    expect(events.some((e) => e.type === "swap" && e.who === me)).toBe(true);
  });

  it("me laisse une seule arme, que rien ne remplace", () => {
    const { world, go } = setup({ only: "pan" });
    const { me } = world;
    const { x, y, z } = world.pickups[0]!;
    Object.assign(me.body, { x, y, z });
    go(0.2);
    expect(me.weapon.def.id).toBe("pan");
    expect(me.bag).toEqual([]);
    expect(world.fighters[1]!.weapon.def.id).toBe("revolver");
  });

  it("ne commence jamais une partie de virus avec moi", () => {
    for (let seed = 1; seed < 40; seed++) {
      const options = { seed, count: 5 };
      const { world } = setup({ healthy: true }, { mode: "virus" }, options);
      expect(world.me.sick).toBe(false);
      expect(world.fighters.filter(({ sick }) => sick)).toHaveLength(1);
    }
  });

  it("une réserve sans fond ne sert que moi", () => {
    const { world, go } = setup({ only: "revolver", endless: true });
    const [me, other] = world.fighters;
    me!.weapon.spare = other!.weapon.spare = 0;
    go(DT);
    expect(me!.weapon.spare).toBe(me!.weapon.def.spare);
    expect(other!.weapon.spare).toBe(0);
  });
});
