import { ARMS } from "./armory";
import { damageOf, loose } from "./arrows";
import { FIGHT } from "./fighter";
import { Level } from "./level";
import { ROOM } from "./room";
import { BOW, createWeapon, lower, stepWeapon } from "./weapon";
import { PlayerInput, WorldEvent, createWorld, hurt, stepWorld } from "./world";

const DT = 1 / 60;
const FULL = BOW.charge!.time;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

describe("arc : la charge", () => {
  const setup = () => {
    const w = createWeapon(BOW);
    const events: string[] = [];
    const go = (seconds: number, fire: boolean, reload = false) => {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        const event = stepWeapon(w, fire, reload, DT);
        if (event) {
          events.push(event);
        }
      }
    };
    return { w, events, go };
  };

  it("se tend tant que c'est tenu, et ne tire qu'en relâchant", () => {
    const { w, events, go } = setup();
    go(FULL / 2, true);
    expect(events).toEqual([]);
    expect(w.drawn).toBeCloseTo(0.5, 1);
    go(DT, false);
    expect(events).toEqual(["shot"]);
    expect(w.power).toBeCloseTo(0.5, 1);
    expect(w.drawn).toBe(0);
  });

  it("ne dépasse pas la charge complète, et la garde", () => {
    const { w, events, go } = setup();
    go(FULL * 4, true);
    expect(w.drawn).toBe(1);
    expect(events).toEqual([]);
  });

  it("tire faiblement sur un appui bref", () => {
    const { w, events, go } = setup();
    go(DT, true);
    go(DT, false);
    expect(events).toEqual(["shot"]);
    expect(w.power).toBe(BOW.charge!.least);
  });

  it("encoche une nouvelle flèche avant de se retendre", () => {
    const { w, events, go } = setup();
    go(0.3, true);
    go(DT, false);
    go(BOW.interval + BOW.reload / 2, true);
    expect(w.drawn).toBe(0);
    go(BOW.reload / 2 + 0.2, true);
    expect(events).toEqual(["shot", "reload", "loaded"]);
    expect(w.drawn).toBeGreaterThan(0);
  });

  it("se détend sans tirer si on recharge, jusqu'au prochain appui", () => {
    const { w, events, go } = setup();
    go(0.5, true);
    go(DT, true, true);
    expect(w.drawn).toBe(0);
    go(0.5, true);
    expect(w.drawn).toBe(0);
    go(DT, false);
    expect(events).toEqual([]);
    go(0.2, true);
    expect(w.drawn).toBeGreaterThan(0);
  });

  it("se détend sans tirer quand on la baisse", () => {
    const { w, events, go } = setup();
    go(0.5, true);
    lower(w);
    go(0.2, false);
    expect(events).toEqual([]);
    expect(w.ammo).toBe(1);
  });
});

describe("arc : la flèche", () => {
  const setup = (distance = 6) => {
    const world = createWorld(ROOM, { bots: ["rosa"] });
    const { me } = world;
    const foe = world.fighters[1]!;
    foe.brain = null;
    me.weapon = createWeapon(BOW);
    Object.assign(me.body, { x: 0, y: 0, z: 3, yaw: 0 });
    Object.assign(foe.body, { x: 0, y: 0, z: 3 - distance, yaw: 0 });
    const events: WorldEvent[] = [];
    const go = (seconds: number, over: Partial<PlayerInput> = {}) => {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        stepWorld(world, { ...still, ...over }, DT, (e) => events.push(e));
      }
    };
    const shoot = (charge: number, pitch: number) => {
      go(charge * FULL, { fire: true, pitch });
      go(DT, { pitch });
      go(1.5);
    };
    const types = () => events.map((e) => e.type);
    const lost = () => {
      const { health } = foe;
      return FIGHT.health - health;
    };
    return { world, me, foe, events, go, shoot, types, lost };
  };
  /** Vers la tête et vers le ventre, à 6 m */
  const HEAD = 0.02;
  const BELLY = -0.06;

  it("tue d'un coup en pleine tête, arc tendu à fond", () => {
    const { foe, shoot, events } = setup();
    shoot(1.1, HEAD);
    expect(foe).toMatchObject({ alive: false, fatal: "head" });
    expect(events.find((e) => e.type === "hurt")).toMatchObject({
      dead: true,
    });
  });

  it("demande deux flèches dans le corps", () => {
    const { foe, shoot, lost } = setup();
    shoot(1.1, BELLY);
    expect(foe.alive).toBe(true);
    expect(lost()).toBeGreaterThanOrEqual(50);
  });

  it("blesse en proportion de la charge", () => {
    const damage = (charge: number) => {
      const { shoot, lost } = setup(3);
      shoot(charge, -0.1);
      return lost();
    };
    expect(damage(0.5) / damage(1.1)).toBeCloseTo(0.5, 1);
  });

  it("met du temps à arriver", () => {
    const { go, types } = setup();
    go(FULL * 1.1, { fire: true, pitch: HEAD });
    go(DT, { pitch: HEAD });
    expect(types()).toContain("loose");
    expect(types()).not.toContain("hurt");
    go(0.4);
    expect(types()).toContain("strike");
    expect(types()).toContain("hurt");
  });

  it("vole plus vite et tombe moins quand l'arc est bien tendu", () => {
    const drop = (charge: number) => {
      const { world, foe, shoot, events } = setup();
      foe.body.x = 8;
      world.me.body.z = 3;
      shoot(charge, 0);
      const strike = events.find((e) => e.type === "strike");
      return strike?.type === "strike" ? 1.62 - strike.hit.y : NaN;
    };
    expect(drop(1.1)).toBeGreaterThan(0);
    expect(drop(1.1)).toBeLessThan(0.5);
    expect(drop(0.3)).toBeGreaterThan(drop(1.1) * 2);
  });

  it("n'atteint pas quelqu'un à travers un mur", () => {
    const { me, foe, shoot, lost } = setup();
    // (la porte devant le départ : ses côtés sont pleins)
    Object.assign(me.body, { x: 2, z: 7 });
    Object.assign(foe.body, { x: 2, z: 1 });
    shoot(1.1, HEAD);
    expect(lost()).toBe(0);
  });

  it("part toujours, même si l'archer tombe juste après", () => {
    const { world, me, foe, go } = setup();
    go(FULL * 1.1, { fire: true, pitch: HEAD });
    go(DT, { pitch: HEAD });
    me.safe = 0;
    hurt(world, me, foe, "head", "R", 999, () => undefined);
    go(0.5);
    expect(foe.alive).toBe(false);
  });

  it("reste tendue quand l'archer est touché", () => {
    const { world, me, foe, go, types } = setup();
    go(0.6, { fire: true });
    me.safe = 0;
    hurt(world, me, foe, "foot", "R", 10, () => undefined);
    expect(me.weapon.drawn).toBeCloseTo(0.6, 1);
    go(0.5, { fire: true });
    expect(me.weapon.drawn).toBe(1);
    go(DT);
    expect(types()).toContain("loose");
  });

  it("n'est pas tirée si l'archer tombe en la tendant", () => {
    const { world, me, foe, go, types } = setup();
    go(0.6, { fire: true });
    me.safe = 0;
    hurt(world, me, foe, "head", "R", 999, () => undefined);
    expect(me.weapon.drawn).toBe(0);
    go(0.5);
    expect(types()).not.toContain("loose");
  });

  it("fait plus mal lancée d'en haut, pas d'en bas", () => {
    const dart = { id: 1, def: BOW, power: 1, floor: 3 };
    expect(damageOf(dart, 3)).toBe(BOW.damage);
    expect(damageOf(dart, 6)).toBe(BOW.damage);
    expect(damageOf(dart, 0)).toBeCloseTo(BOW.damage * 1.24, 5);
    expect(damageOf(dart, -40)).toBeCloseTo(BOW.damage * 1.4, 5);
    // (une bombe explose pareil d'où qu'elle tombe)
    const bomb = { ...dart, def: ARMS.dynamite };
    expect(damageOf(bomb, 0)).toBe(ARMS.dynamite.damage);
  });

  it("compte la hauteur de l'archer au départ", () => {
    const lost = (floor: number) => {
      const { world, me, foe, go, lost } = setup();
      const from = { x: 0, y: 1.2, z: 2, dx: 0, dy: 0, dz: -1 };
      me.body.y = floor;
      loose(world, me, from, 1, () => undefined);
      me.body.y = 0;
      go(0.5);
      expect(foe.alive).toBe(true);
      return lost();
    };
    expect(lost(3) / lost(0)).toBeCloseTo(1.24, 2);
  });

  it("n'est pas tirée par un bot qui encaisse ou qui roule", () => {
    const { world, me, foe, go, types } = setup();
    foe.weapon = createWeapon(BOW);
    foe.weapon.drawn = 0.8;
    foe.safe = 0;
    hurt(world, foe, me, "leg", "R", 10, () => undefined);
    go(1);
    foe.weapon.drawn = 0.8;
    foe.body.stance.mode = "roll";
    go(1);
    expect(types()).not.toContain("loose");
  });

  it("attend d'être à découvert pour partir", () => {
    const { world, me, go, types } = setup();
    const { stance } = me.body;
    const { x, z } = me.body;
    stance.mode = "cover";
    stance.cover = { x, z, hide: 0.9, peek: 1.5, leanX: 0, leanZ: 0 };
    stance.drop = 0.7;
    stance.settled = true;
    go(DT, { fire: true, cover: true });
    go(DT, { cover: true });
    expect(types()).not.toContain("loose");
    go(0.4, { cover: true });
    expect(types()).toContain("loose");
    expect(world.arrows.length).toBeGreaterThan(0);
  });
});

describe("arc : les bots", () => {
  const play = (level: Level) => {
    const world = createWorld(ROOM, { bots: ["rosa", "noel"], seed: 4 });
    world.level = level;
    const [, ...bots] = world.fighters;
    const powers: number[] = [];
    let hits = 0;
    let blind = 0;
    for (let i = 0; i < 60 / DT; i++) {
      for (const bot of bots) {
        if (bot.weapon.def !== BOW) {
          bot.weapon = createWeapon(BOW);
        }
      }
      stepWorld(world, still, DT, (e) => {
        if (e.type === "loose") {
          powers.push(e.arrow.power);
          blind += e.by.brain?.visible ? 0 : 1;
        }
        hits += e.type === "hurt" ? 1 : 0;
      });
    }
    return { powers, hits, blind };
  };

  it("tendent leur arc avant de tirer, et touchent parfois", () => {
    const { powers, hits, blind } = play("normal");
    expect(powers.length).toBeGreaterThan(10);
    const mean = powers.reduce((a, b) => a + b, 0) / powers.length;
    expect(mean).toBeGreaterThan(0.55);
    expect(hits).toBeGreaterThan(2);
    expect(hits).toBeLessThan(powers.length);
    // (ils ne tirent pas dans le vide quand l'adversaire disparaît)
    expect(blind).toBe(0);
  });
});
