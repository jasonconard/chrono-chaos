import { ARMS, DEFAULT_SET, SET_SIZE, WEAPONS, readSet } from "./armory";
import { createPath, traceArc } from "./arc";
import { FIGHT } from "./fighter";
import { ROOM } from "./room";
import { TOWN } from "./town";
import { BOW, WeaponDef, createWeapon, damageAt, stepWeapon } from "./weapon";
import { PlayerInput, WorldEvent, createWorld, hurt, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

/** Face à un bot inerte, à `gap` mètres devant et `off` mètres sur le côté */
function duel(def: WeaponDef, gap: number, off = 0) {
  const world = createWorld(ROOM, { bots: ["rosa", "noel"] });
  const [me, foe, third] = world.fighters as [
    ...[typeof world.me, typeof world.me, typeof world.me],
  ];
  const events: WorldEvent[] = [];
  foe.brain = third.brain = null;
  foe.remote = third.remote = true;
  me.weapon = createWeapon(def);
  Object.assign(me.body, { x: 0, y: 0, z: 7 });
  Object.assign(foe.body, { x: off, y: 0, z: 7 - gap });
  Object.assign(third.body, { x: -4, y: 0, z: -7 });
  const go = (seconds: number, over: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, { ...still, ...over }, DT, (e) => events.push(e));
    }
  };
  const count = (type: WorldEvent["type"]) =>
    events.filter((e) => e.type === type).length;
  return { world, me, foe, third, go, count, events };
}

describe("armurerie", () => {
  it("donne à chaque arme un numéro et un nom différents", () => {
    expect(new Set(WEAPONS.map(({ id }) => id)).size).toBe(WEAPONS.length);
    expect(WEAPONS.length).toBeGreaterThan(30);
    for (const def of WEAPONS) {
      expect(ARMS[def.id]).toBe(def);
    }
  });

  it("ne tue jamais d'un coup au corps, en face à face", () => {
    for (const def of WEAPONS.filter(
      ({ charge, blast }) => !charge && !blast,
    )) {
      expect(def.damage * 0.8).toBeLessThan(FIGHT.health);
    }
  });
});

describe("corps à corps", () => {
  it("touche de près, pas de loin", () => {
    const near = duel(ARMS.katana, 1.6);
    near.go(DT, { fire: true });
    near.go(DT);
    expect(near.foe.health).toBeLessThan(FIGHT.health);
    const far = duel(ARMS.katana, 4);
    far.go(DT, { fire: true });
    far.go(DT);
    expect(far.count("shot")).toBe(1);
    expect(far.foe.health).toBe(FIGHT.health);
  });

  it("balaie devant soi : pas besoin de viser juste", () => {
    const { foe, go } = duel(ARMS.axe, 1.4, 0.7);
    go(DT, { fire: true });
    go(DT);
    expect(foe.health).toBeLessThan(FIGHT.health);
  });

  it("frappe plus fort quand on a maintenu le tir", () => {
    const blow = (held: number) => {
      const { foe, go } = duel(ARMS.katana, 1.6);
      go(held, { fire: true });
      expect(foe.health).toBe(FIGHT.health);
      go(DT);
      return FIGHT.health - foe.health;
    };
    const [tap, half, full] = [blow(DT), blow(0.45), blow(1.2)];
    expect(half).toBeGreaterThan(tap * 1.15);
    expect(full).toBeGreaterThan(half * 1.15);
    expect(full).toBeCloseTo(tap * 1.8, 1);
  });

  it("garde son élan quand on est touché", () => {
    const { world, me, foe, go, count } = duel(ARMS.katana, 1.6);
    go(0.3, { fire: true });
    me.safe = 0;
    hurt(world, me, foe, "torso", "R", 5, () => undefined);
    go(DT);
    expect(count("shot")).toBe(1);
  });

  it("ne s'use pas et ne se recharge pas", () => {
    const w = createWeapon(ARMS.bat);
    const seen = new Set<string | null>();
    for (let i = 0; i < 60 * 20; i++) {
      seen.add(stepWeapon(w, i % 3 > 0, i % 50 === 0, DT));
    }
    expect(seen).toEqual(new Set(["shot", null]));
  });
});

describe("tir dispersé", () => {
  it("fait mal de près, presque plus de loin", () => {
    const def = ARMS.sawed;
    expect(damageAt(def, 1)).toBe(def.damage);
    expect(damageAt(def, 10)).toBeLessThan(def.damage * 0.6);
    expect(damageAt(def, 40)).toBeGreaterThan(0);
    expect(damageAt(BOW, 40)).toBe(BOW.damage);
  });

  it("pardonne un écart que le revolver ne pardonne pas", () => {
    const off = 0.62;
    const wide = duel(ARMS.sawed, 5, off);
    wide.go(DT, { fire: true });
    expect(wide.foe.health).toBeLessThan(FIGHT.health);
    const thin = duel(ARMS.revolver, 5, off);
    thin.go(DT, { fire: true });
    expect(thin.foe.health).toBe(FIGHT.health);
  });
});

describe("explosion", () => {
  /** Lancée aux pieds de l'adversaire */
  const boom = (at: Partial<{ x: number; z: number }>) => {
    const { me, foe, third, go, count } = duel(ARMS.dynamite, 6);
    Object.assign(third.body, { x: 1.5, z: 1 }, at);
    go(0.5, { fire: true, pitch: -0.25 });
    go(2.5, { pitch: -0.25 });
    expect(count("strike")).toBe(1);
    return { me, foe, third };
  };

  it("touche tous ceux qui sont autour, pas le lanceur s'il est assez loin", () => {
    const { me, foe, third } = boom({});
    expect(foe.health).toBeLessThan(FIGHT.health);
    expect(third.health).toBeLessThan(FIGHT.health);
    expect(me.health).toBe(FIGHT.health);
  });

  /** Lâchée à ses propres pieds */
  const oops = (health: number = FIGHT.health) => {
    const all = duel(ARMS.dynamite, 12);
    all.me.health = health;
    all.go(DT, { fire: true, pitch: -1.4 });
    all.go(1.5, { pitch: -1.4 });
    return all;
  };

  it("blesse aussi celui qui l'a lancée trop près", () => {
    const { me, foe, count } = oops();
    expect(me.health).toBeLessThan(FIGHT.health - 40);
    expect(foe.health).toBe(FIGHT.health);
    expect(count("hurt")).toBe(1);
  });

  it("ne donne pas de point à celui qui se fait sauter", () => {
    const { me } = oops(20);
    expect(me).toMatchObject({ alive: false, kills: 0, deaths: 1 });
  });

  it("n'est pas lancée par un bot sur quelqu'un de tout proche", () => {
    const thrown = (gap: number) => {
      const cage = createWorld(ROOM, { bots: ["rosa"], seed: 5 });
      const prey = cage.me;
      const bot = cage.fighters[1]!;
      bot.weapon = createWeapon(ARMS.dynamite);
      let loosed = 0;
      for (let i = 0; i < 4 / DT; i++) {
        prey.health = FIGHT.health;
        prey.safe = 0;
        Object.assign(prey.body, { x: 5, y: 0, z: 7 });
        Object.assign(bot.body, { x: 5 - gap, y: 0, z: 7 });
        stepWorld(cage, still, DT, (e) => {
          loosed += e.type === "loose" && e.by === bot ? 1 : 0;
        });
      }
      return loosed;
    };
    expect(thrown(2)).toBe(0);
    expect(thrown(8)).toBeGreaterThan(0);
  });

  it("tombe là où l'arc annoncé finit", () => {
    for (const [pitch, held] of [
      ...([
        [-0.2, 0.2],
        [0.1, 0.4],
        [0.5, 1],
        [-0.9, 1],
      ] as const),
    ]) {
      const { world, me, foe, go, events } = duel(ARMS.dynamite, 6);
      foe.body.x = 9;
      go(held, { fire: true, pitch });
      const path = createPath();
      traceArc(world, me, path);
      expect(path.count).toBeGreaterThan(2);
      go(3, { pitch });
      const end = events.find((e) => e.type === "strike");
      if (end?.type !== "strike" || !path.hit) {
        throw new Error("rien touché");
      }
      const { x, y, z } = path.hit;
      const { hit } = end;
      expect(Math.hypot(x - hit.x, y - hit.y, z - hit.z)).toBeLessThan(0.3);
    }
  });

  it("ne montre rien au repos, ni pour un arc", () => {
    const path = createPath();
    const bomb = duel(ARMS.dynamite, 6);
    traceArc(bomb.world, bomb.me, path);
    expect(path.count).toBe(0);
    const bow = duel(BOW, 6);
    bow.go(0.5, { fire: true });
    traceArc(bow.world, bow.me, path);
    expect(path.count).toBe(0);
  });

  it("épargne ceux qui sont loin", () => {
    expect(boom({ x: -4, z: -7 }).third.health).toBe(FIGHT.health);
  });
});

describe("set d'armes de la carte", () => {
  const set = ["katana", "kalash", "sawed", "bow", "dynamite"] as const;

  it("donne la première à tous, et pose les autres dans l'arène", () => {
    const world = createWorld(TOWN, { bots: ["rosa"], set });
    for (const { weapon, bag } of world.fighters) {
      expect(weapon.def).toBe(ARMS.katana);
      expect(bag).toEqual([]);
    }
    const found = new Set(
      world.pickups.filter((p) => !p.loot).map(({ gives }) => gives.id),
    );
    expect([...found].sort()).toEqual([...set.slice(1)].sort());
  });

  it("rend la première après une chute", () => {
    const world = createWorld(TOWN, { bots: ["rosa"], set });
    const { me } = world;
    me.alive = false;
    me.since = FIGHT.respawn;
    stepWorld(world, still, DT, () => undefined);
    expect(me.alive).toBe(true);
    expect(me.weapon.def).toBe(ARMS.katana);
  });

  it("vérifie un set reçu ou enregistré", () => {
    expect(DEFAULT_SET).toHaveLength(SET_SIZE);
    expect(readSet([...set])).toEqual(set);
    expect(readSet([...set.slice(0, 4), "katana"])).toBeNull();
    expect(readSet(["katana"])).toBeNull();
    expect(readSet([...set.slice(0, 4), "canon"])).toBeNull();
    expect(readSet(null)).toBeNull();
  });
});

describe("les bots et leurs armes", () => {
  it("vont au contact avec une arme de corps à corps", () => {
    const world = createWorld(ROOM, { bots: ["rosa"], seed: 4, set: null });
    const [me, bot] = world.fighters as [typeof world.me, typeof world.me];
    bot.weapon = createWeapon(ARMS.katana);
    Object.assign(me.body, { x: 0, y: 0, z: 7 });
    Object.assign(bot.body, { x: 0, y: 0, z: 0, yaw: Math.PI });
    let blows = 0;
    for (let i = 0; i < 60 * 12; i++) {
      me.safe = 0;
      me.health = FIGHT.health;
      Object.assign(me.body, { x: 0, y: 0, z: 7 });
      stepWorld(world, still, DT, (e) => {
        blows += e.type === "hurt" && e.who === me ? 1 : 0;
      });
    }
    expect(blows).toBeGreaterThan(1);
  });

  it("tirent par rafales avec une arme automatique", () => {
    const world = createWorld(ROOM, { bots: ["rosa"], seed: 4 });
    const [me, bot] = world.fighters as [typeof world.me, typeof world.me];
    bot.weapon = createWeapon(ARMS.kalash);
    let shots = 0;
    for (let i = 0; i < 60 * 6; i++) {
      me.safe = 0;
      me.health = FIGHT.health;
      Object.assign(me.body, { x: 0, y: 0, z: 7 });
      Object.assign(bot.body, { x: 0, y: 0, z: 0 });
      stepWorld(world, still, DT, (e) => {
        shots += e.type === "shot" && e.by === bot ? 1 : 0;
      });
    }
    expect(shots).toBeGreaterThan(14);
  });
});
