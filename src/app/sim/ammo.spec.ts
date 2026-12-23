import { ARMS, WEAPONS } from "./armory";
import { LAST, give, nextWeapon } from "./arsenal";
import { FIGHT } from "./fighter";
import { LOOT } from "./pickups";
import { ROOM } from "./room";
import { BOW, PAIR, REVOLVER, createWeapon, stepWeapon } from "./weapon";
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

describe("réserve de munitions", () => {
  it("est limitée pour toutes les armes, sauf au corps à corps", () => {
    for (const def of WEAPONS.filter(({ melee }) => !melee)) {
      expect(def.spare).toBeGreaterThan(0);
      expect(createWeapon(def).spare).toBe(def.spare);
    }
  });

  it("donne au chargeur ce qui lui manque, puis s'épuise", () => {
    const w = createWeapon(REVOLVER);
    Object.assign(w, { ammo: 2, spare: 3 });
    const go = (fire: boolean, reload = false) => {
      let shots = 0;
      for (let i = 0; i < 6 / DT; i++) {
        shots += stepWeapon(w, fire, reload && i === 0, DT) === "shot" ? 1 : 0;
      }
      return shots;
    };
    go(false, true);
    expect(w).toMatchObject({ ammo: 5, spare: 0 });
    expect(go(true)).toBe(5);
    expect(w).toMatchObject({ ammo: 0, spare: 0, reloading: 0 });
    expect(go(true)).toBe(0);
  });
});

const setup = (bots = 2) => {
  const names = (["rosa", "noel"] as const).slice(0, bots);
  const world = createWorld(ROOM, { bots: names });
  const { me } = world;
  world.fighters.forEach((f, i) => {
    f.brain = null;
    f.safe = 0;
    Object.assign(f.body, { x: 2 * i, y: 0, z: 7 });
  });
  const foe = world.fighters[1]!;
  const events: WorldEvent[] = [];
  const go = (seconds: number, over: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, { ...still, ...over }, DT, (e) => events.push(e));
    }
  };
  const kill = (who = foe, by = me) =>
    hurt(world, who, by, "head", "R", 999, (e) => events.push(e));
  const drops = () => world.pickups.filter((p) => p.loot && p.wait === 0);
  return { world, me, foe, events, go, kill, drops };
};

describe("à court de munitions", () => {
  it("passe tout seul à une arme encore chargée", () => {
    const { me, go, events } = setup();
    give(me, BOW);
    Object.assign(me.weapon, { ammo: 0, spare: 0 });
    go(DT);
    expect(me.weapon.def).toBe(REVOLVER);
    expect(events.map((e) => e.type)).toContain("swap");
    // (l'arc vide ne revient pas en changeant d'arme)
    expect(nextWeapon(me)).toBeNull();
  });

  it("sort la poêle quand il ne reste rien", () => {
    const { me, go } = setup();
    Object.assign(me.weapon, { ammo: 0, spare: 0 });
    go(DT);
    expect(me.weapon.def).toBe(LAST);
  });

  it("n'arrive jamais à l'entraînement", () => {
    const world = createWorld(ROOM);
    world.me.weapon.spare = 0;
    stepWorld(world, still, DT, () => undefined);
    expect(world.me.weapon.spare).toBe(REVOLVER.spare);
  });
});

describe("butin", () => {
  it("tombe avec le vaincu : son arme et la moitié d'une réserve", () => {
    const { me, foe, go, kill, drops } = setup();
    give(foe, BOW);
    foe.body.x = 6;
    kill();
    expect(drops()).toHaveLength(1);
    expect(drops()[0]).toMatchObject({ x: 6, z: 7, gives: BOW });
    go(DT);
    expect(nextWeapon(me)).toBeNull();
    me.body.x = 6 - LOOT.reach + 0.1;
    go(DT);
    // (dans le sac : elle ne remplace pas celle qu'on tient)
    expect(me.weapon.def).toBe(REVOLVER);
    expect(nextWeapon(me)).toMatchObject({
      ...{ def: BOW, ammo: 1, spare: Math.floor(BOW.spare / 2) },
    });
    expect(drops()).toHaveLength(0);
  });

  it("complète la réserve d'une arme qu'on a déjà, sans la dépasser", () => {
    const { me, foe, go, kill } = setup();
    me.weapon.spare = 1;
    foe.body.x = 1;
    kill();
    go(DT);
    expect(me.weapon.spare).toBe(1 + REVOLVER.spare / 2);
    expect(me.bag).toHaveLength(0);
    me.weapon.spare = REVOLVER.spare - 1;
    const third = setup();
    third.me.weapon.spare = REVOLVER.spare - 1;
    third.foe.body.x = 1;
    third.kill();
    third.go(DT);
    expect(third.me.weapon.spare).toBe(REVOLVER.spare);
  });

  it("donne les balles d'un revolver à celui qui a la paire", () => {
    const { me, foe, go, kill } = setup();
    me.weapon = createWeapon(PAIR);
    me.weapon.spare = 0;
    foe.body.x = 1;
    kill();
    go(DT);
    expect(me.weapon).toMatchObject({ def: PAIR, spare: REVOLVER.spare / 2 });
    expect(me.bag).toHaveLength(0);
  });

  it("reste au sol si on n'en a pas besoin, puis disparaît", () => {
    const { foe, go, kill, drops } = setup();
    foe.body.x = 1;
    kill();
    go(1);
    expect(drops()).toHaveLength(1);
    go(LOOT.stay);
    expect(drops()).toHaveLength(0);
  });

  it("remplace la poêle de secours dans la main", () => {
    const { me, foe, go, kill } = setup();
    Object.assign(me.weapon, { ammo: 0, spare: 0 });
    go(DT);
    foe.body.x = 1;
    kill();
    go(DT);
    expect(me.weapon).toMatchObject({ def: REVOLVER });
    expect(me.weapon.spare).toBeGreaterThan(0);
  });

  it("tombe au sol, même d'un saut", () => {
    const { foe, kill, drops } = setup();
    Object.assign(foe.body, { x: 6, y: 1.1 });
    kill();
    expect(drops()[0]!.y).toBeCloseTo(0, 2);
  });

  it("n'en laisse que quelques-uns, et rien à la revanche", () => {
    const { world, foe, kill, drops } = setup();
    for (let i = 0; i < 12; i++) {
      Object.assign(foe, { alive: true, health: FIGHT.health });
      foe.body.x = -6 + i;
      kill();
    }
    expect(drops()).toHaveLength(LOOT.most);
    expect(drops().some(({ x }) => x === 5)).toBe(true);
    restart(world);
    expect(drops()).toHaveLength(0);
  });
});

describe("armes de la carte", () => {
  it("refont le plein de celui qui en porte déjà une entamée", () => {
    const { world, me, go } = setup();
    const at = world.pickups.findIndex((p) => p.gives === BOW);
    const { x, y, z } = world.pickups[at]!;
    give(me, BOW);
    me.weapon.spare = 2;
    Object.assign(me.body, { x, y, z });
    go(DT);
    expect(me.weapon).toMatchObject({ def: BOW, spare: BOW.spare });
    expect(world.pickups[at]!.wait).toBeGreaterThan(0);
  });
});

it("une bombe se compte à l'unité", () => {
  expect(ARMS.dynamite.spare).toBeLessThan(8);
});
