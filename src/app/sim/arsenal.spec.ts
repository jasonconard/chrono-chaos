import { equip, give, nextWeapon } from "./arsenal";
import { FIGHT, createFighter, revive } from "./fighter";
import { ROOM } from "./room";
import { BOW, PAIR, REVOLVER, createWeapon } from "./weapon";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const hero = () => createFighter(0, "", "rosa", ROOM.spawn, null);

describe("armes portées", () => {
  it("n'a rien d'autre que son revolver au départ", () => {
    expect(nextWeapon(hero())).toBeNull();
  });

  it("prend en main ce qu'on ramasse, et garde le reste", () => {
    const me = hero();
    me.weapon.ammo = 2;
    give(me, BOW);
    expect(me.weapon.def).toBe(BOW);
    expect(nextWeapon(me)).toMatchObject({ def: REVOLVER, ammo: 2 });
  });

  it("fait la paire avec le revolver, même rangé", () => {
    const me = hero();
    give(me, BOW);
    give(me, PAIR);
    expect(me.weapon.def).toBe(PAIR);
    expect(me.bag.map(({ def }) => def)).toEqual([BOW]);
  });

  it("ne prend en main que ce qu'on porte", () => {
    const me = hero();
    expect(equip(me, BOW)).toBe(false);
    expect(equip(me, REVOLVER)).toBe(true);
    give(me, BOW);
    expect(equip(me, REVOLVER)).toBe(true);
    expect(me.weapon.def).toBe(REVOLVER);
    expect(me.bag).toHaveLength(1);
  });

  it("range l'arme détendue, sans finir de la recharger", () => {
    const me = hero();
    Object.assign(me.weapon, { ammo: 1, reloading: 0.9 });
    give(me, BOW);
    me.weapon.drawn = 0.7;
    equip(me, REVOLVER);
    expect(me.weapon).toMatchObject({ ammo: 1, reloading: 0 });
    expect(nextWeapon(me)).toMatchObject({ def: BOW, drawn: 0 });
  });

  it("perd tout en tombant", () => {
    const me = hero();
    give(me, BOW);
    revive(me, ROOM.spawn);
    expect(me.weapon.def).toBe(REVOLVER);
    expect(nextWeapon(me)).toBeNull();
  });
});

describe("changer d'arme", () => {
  const setup = () => {
    const world = createWorld(ROOM, { bots: ["rosa"] });
    world.fighters[1]!.brain = null;
    const events: WorldEvent[] = [];
    const go = (seconds: number, over: Partial<PlayerInput> = {}) => {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        stepWorld(world, { ...still, ...over }, DT, (e) => events.push(e));
      }
    };
    const types = () => events.map(({ type }) => type);
    return { world, me: world.me, go, types };
  };

  it("passe de l'une à l'autre, et le signale", () => {
    const { me, go, types } = setup();
    give(me, BOW);
    go(DT, { swap: true });
    expect(me.weapon.def).toBe(REVOLVER);
    go(DT, { swap: true });
    expect(me.weapon.def).toBe(BOW);
    expect(types()).toEqual(["swap", "swap"]);
  });

  it("ne fait rien avec une seule arme", () => {
    const { go, types } = setup();
    go(DT, { swap: true });
    expect(types()).toEqual([]);
  });

  it("prend un instant avant de pouvoir tirer", () => {
    const { me, go, types } = setup();
    give(me, BOW);
    go(DT, { swap: true });
    go(0.2, { fire: true });
    expect(types()).not.toContain("shot");
    go(0.3, { fire: true });
    expect(types()).toContain("shot");
  });

  it("détend l'arc sans tirer", () => {
    const { me, go, types } = setup();
    give(me, BOW);
    go(0.6);
    go(0.5, { fire: true });
    expect(me.weapon.drawn).toBeGreaterThan(0);
    go(DT, { fire: true, swap: true });
    go(0.5);
    expect(types()).not.toContain("loose");
  });

  it("fait choisir aux bots l'arc de loin, les revolvers de près", () => {
    const held = (gap: number) => {
      const world = createWorld(ROOM, { bots: ["rosa"], seed: 3 });
      const [me, bot] = world.fighters as [typeof world.me, typeof world.me];
      give(bot, BOW);
      if (gap > 8) {
        equip(bot, REVOLVER);
      }
      for (let i = 0; i < 1.5 / DT; i++) {
        me.safe = 0;
        me.health = FIGHT.health;
        Object.assign(me.body, { x: 5, y: 0, z: 7 });
        Object.assign(bot.body, { x: 5 - gap, y: 0, z: 7 });
        if (i === 0) {
          bot.body.yaw = -Math.PI / 2;
        }
        stepWorld(world, still, DT, () => undefined);
      }
      return bot.weapon.def;
    };
    expect(held(4)).toBe(REVOLVER);
    expect(held(14)).toBe(BOW);
  });
});

it("garde la même arme tant qu'on ne demande rien", () => {
  const me = hero();
  me.weapon = createWeapon(PAIR);
  expect(nextWeapon(me)).toBeNull();
});
