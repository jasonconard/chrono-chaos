import { FIGHT, Fighter } from "./fighter";
import type { Level } from "./level";
import { ROOM } from "./room";
import { ZONES, Zone } from "./zones";
import {
  PlayerInput,
  Rules,
  World,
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
const setup = (seed = 1) => {
  const world = createWorld(ROOM, {
    bots: ["cowboy", "rosa", "rascasse"],
    seed,
  });
  const events: WorldEvent[] = [];
  const go = (seconds: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, { ...still, ...input }, DT, (e) => events.push(e));
    }
  };
  const hit = (who: Fighter, zone: Zone, by: Fighter = world.me) =>
    hurt(world, who, by, zone, "L", 50, (e) => events.push(e));
  return { world, events, go, hit };
};
/** Fige les bots pour observer une seule chose à la fois */
const freeze = (world: World) => {
  world.fighters.forEach((f) => (f.brain = null));
  return world.fighters;
};

describe("dégâts", () => {
  it("font plus mal à la tête qu'au pied", () => {
    expect(ZONES.head.damage).toBeGreaterThan(ZONES.torso.damage);
    expect(ZONES.torso.damage).toBeGreaterThan(ZONES.foot.damage);
  });

  it("laissent survivre à un seul tir, même à la tête : le gag se voit", () => {
    const { world, hit } = setup();
    hit(world.fighters[1]!, "head");
    expect(world.fighters[1]!.alive).toBe(true);
  });

  it("comptent la mort et le point", () => {
    const { world, events, hit } = setup();
    const rosa = world.fighters[2]!;
    hit(rosa, "head");
    hit(rosa, "leg");
    expect(rosa).toMatchObject({ alive: false, deaths: 1 });
    expect(world.me.kills).toBe(1);
    const last = events.filter(({ type }) => type === "hurt").at(-1);
    expect(last).toMatchObject({ type: "hurt", dead: true });
  });

  it("n'atteignent pas quelqu'un qui vient de réapparaître", () => {
    const { world, hit } = setup();
    world.fighters[1]!.safe = 1;
    hit(world.fighters[1]!, "head");
    expect(world.fighters[1]!.health).toBe(FIGHT.health);
  });
});

describe("gags", () => {
  it("restent brefs", () => {
    for (const { gag } of Object.values(ZONES)) {
      expect(gag).toBeLessThan(1.5);
    }
  });

  it("empêchent un bot de bouger et de tirer, puis passent", () => {
    const { world, go, hit } = setup();
    const bot = world.fighters[1]!;
    hit(bot, "foot");
    expect(bot.gag).toMatchObject({ zone: "foot", side: "L" });
    const { x, z } = bot.body;
    const { ammo } = bot.weapon;
    go(ZONES.foot.gag - 0.1);
    expect(Math.hypot(bot.body.x - x, bot.body.z - z)).toBeLessThan(0.1);
    expect(bot.weapon.ammo).toBe(ammo);
    go(0.2);
    expect(bot.gag?.zone).not.toBe("foot");
  });

  it("font reculer celui qui prend un tir dans le ventre", () => {
    const { world, go, hit } = setup();
    const bot = freeze(world)[1]!;
    Object.assign(bot.body, { x: 0, z: 0 });
    Object.assign(world.me.body, { x: 0, z: 3 });
    hit(bot, "torso");
    go(0.6);
    expect(bot.body.z).toBeLessThan(-0.3);
  });

  it("ne coupent jamais les commandes du joueur", () => {
    const { world, hit } = setup();
    hit(world.me, "leg", world.fighters[1]);
    expect(world.me.gag).toBeNull();
  });
});

describe("réapparition", () => {
  it("rend la santé, un chargeur plein et une courte protection", () => {
    const { world, events, go, hit } = setup();
    const bot = freeze(world)[1]!;
    hit(bot, "head");
    hit(bot, "head");
    bot.weapon.ammo = 1;
    go(FIGHT.respawn + 0.05);
    expect(bot).toMatchObject({ alive: true, health: FIGHT.health });
    expect(bot.weapon.ammo).toBe(6);
    expect(bot.safe).toBeGreaterThan(0);
    expect(events.some((e) => e.type === "respawn")).toBe(true);
  });

  it("place loin des adversaires", () => {
    const { world, go, hit } = setup();
    const all = freeze(world);
    all.forEach((f) => Object.assign(f.body, { x: 9, z: 7 }));
    hit(all[1]!, "head");
    hit(all[1]!, "head");
    go(FIGHT.respawn + 0.05);
    const { x, z } = all[1]!.body;
    expect(Math.hypot(x - 9, z - 7)).toBeGreaterThan(9);
  });
});

describe("partie", () => {
  it("s'arrête au score à atteindre, et plus rien ne bouge", () => {
    const { world, events, go, hit } = setup();
    world.me.kills = world.match!.goal - 1;
    hit(world.fighters[1]!, "head");
    hit(world.fighters[1]!, "head");
    go(DT);
    expect(world.match!.over).toBe(true);
    expect(events.at(-1)?.type).toBe("over");
    const { left } = world.match!;
    go(0.5);
    expect(world.match!.left).toBe(left);
  });

  it("recommence à zéro, chacun à sa place", () => {
    const { world, go, hit } = setup();
    hit(world.fighters[1]!, "head");
    hit(world.fighters[1]!, "head");
    world.match!.over = true;
    restart(world);
    expect(world.match).toMatchObject({ over: false, left: 180 });
    expect(world.fighters.every((f) => f.alive && f.kills === 0)).toBe(true);
    go(1);
    expect(world.match!.left).toBeCloseTo(179, 1);
  });

  it("s'arrête à la fin du temps", () => {
    const { world, go } = setup();
    freeze(world);
    world.match!.left = 0.1;
    go(0.2);
    expect(world.match!.over).toBe(true);
  });
});

describe("bots", () => {
  it("se trouvent, se tirent dessus et marquent, sans se coincer", () => {
    const { world, events, go } = setup(7);
    // (le joueur se cache : ils se débrouillent entre eux)
    world.me.safe = Infinity;
    const far = new Map(world.fighters.map((f) => [f, 0]));
    for (let s = 0; s < 60; s++) {
      const before = world.fighters.map((f) => ({ ...f.body }));
      go(1);
      world.fighters.forEach((f, i) => {
        const b = before[i]!;
        far.set(f, far.get(f)! + Math.hypot(f.body.x - b.x, f.body.z - b.z));
      });
    }
    const kills = world.fighters.reduce((sum, f) => sum + f.kills, 0);
    expect(kills).toBeGreaterThan(1);
    expect(events.filter((e) => e.type === "shot").length).toBeGreaterThan(20);
    for (const bot of world.fighters.slice(1)) {
      expect(far.get(bot)).toBeGreaterThan(25);
      expect(bot.body.y).toBeGreaterThan(-0.1);
    }
  });

  it("jouent la même partie avec la même graine", () => {
    const run = () => {
      const { world, go } = setup(3);
      go(5);
      return world.fighters.map((f) => [f.body.x, f.body.z, f.health]);
    };
    expect(run()).toEqual(run());
  });

  it("visent de mieux en mieux avec la difficulté", () => {
    const share = (level: Level) => {
      let shots = 0;
      let hits = 0;
      for (let seed = 1; seed <= 5; seed++) {
        const { world, events, go } = setup(seed);
        world.level = level;
        go(40);
        for (const event of events) {
          if (event.type === "shot") {
            shots++;
            hits += event.hit?.fighter ? 1 : 0;
          }
        }
      }
      return hits / shots;
    };
    const [easy, normal, hard] = [
      share("easy"),
      share("normal"),
      share("hard"),
    ];
    expect(easy).toBeLessThan(normal * 0.8);
    expect(hard).toBeGreaterThan(normal * 1.1);
  });

  it("mettent du temps à abattre un joueur immobile", () => {
    // (assez de parties pour que le hasard se compense)
    const games = 20;
    let total = 0;
    for (let seed = 1; seed <= games; seed++) {
      const { world, go } = setup(seed);
      let t = 0;
      while (world.me.deaths === 0 && t < 60) {
        go(0.25);
        t += 0.25;
      }
      total += t;
    }
    expect(total / games).toBeGreaterThan(5);
    expect(total / games).toBeLessThan(45);
  });
});

describe("les règles choisies", () => {
  const play = (rules: Partial<Rules>) => {
    const world = createWorld(ROOM, { bots: ["cowboy", "rosa"], rules });
    const go = (seconds: number) => {
      for (let i = 0; i < seconds / DT; i++) {
        stepWorld(world, still, DT, () => {});
      }
    };
    freeze(world);
    return { world, go };
  };

  it("restent celles d'origine sans choix", () => {
    expect(play({}).world.match).toMatchObject({ goal: 10, left: 180 });
  });

  it("changent le score à atteindre et la durée, revanche comprise", () => {
    const { world, go } = play({ goal: 2, time: 300 });
    expect(world.match).toMatchObject({ goal: 2, left: 300 });
    world.me.kills = 2;
    go(0.1);
    expect(world.match!.over).toBe(true);
    restart(world);
    expect(world.match).toMatchObject({ goal: 2, left: 300, over: false });
  });

  it("peuvent rendre chaque tir mortel, même à travers une armure", () => {
    const { world } = play({ lethal: true });
    const rosa = world.fighters[2]!;
    rosa.armor = 50;
    hurt(world, rosa, world.me, "foot", "L", 5, () => {});
    expect(rosa).toMatchObject({ alive: false, health: 0 });
  });

  it("peuvent retirer les soins de la carte", () => {
    const { world, go } = play({ kits: false });
    expect(world.kits).toHaveLength(0);
    go(0.1);
  });
});
