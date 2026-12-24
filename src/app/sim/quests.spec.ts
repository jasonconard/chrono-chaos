import { ARENAS } from "./arenas";
import type { CastId } from "./cast";
import { FIGHT, Fighter } from "./fighter";
import { MAP_IDS } from "./maps";
import { QUEST, isSick } from "./quests";
import { byRank, settled, wins } from "./score";
import {
  PlayerInput,
  Rules,
  WorldEvent,
  createWorld,
  hurt,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const TROUPE: CastId[] = [
  ...(["cowboy", "rosa", "rascasse", "goro", "hana", "lenny", "nyx"] as const),
];

const setup = (rules: Partial<Rules>, count = 3, room = ARENAS.town) => {
  const world = createWorld(room, {
    ...{ bots: TROUPE.slice(0, count), rules, seed: 5 },
  });
  const events: WorldEvent[] = [];
  const emit = (event: WorldEvent) => events.push(event);
  const input: PlayerInput = {
    ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
    ...{ jump: false, fire: false, reload: false },
  };
  const go = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / DT) && !world.match!.over; i++) {
      stepWorld(world, input, DT, emit);
    }
  };
  // Personne ne bouge ni ne tire, chacun dans son coin de la rue
  const freeze = () =>
    world.fighters.forEach((f, i) => {
      f.brain = null;
      Object.assign(f.body, { x: 15.8 + i * 2, y: 0, z: -2.3 });
    });
  const move = (
    who: Fighter,
    { x, y, z }: { x: number; y: number; z: number },
  ) => Object.assign(who.body, { x, y, z });
  const kill = (who: Fighter, by: Fighter) => {
    who.safe = 0;
    who.health = 1;
    hurt(world, who, by, "torso", "R", 90, emit);
  };
  const heard = (type: WorldEvent["type"]) =>
    events.filter((event) => event.type === type).length;
  return { world, events, input, go, freeze, move, kill, heard };
};

describe("le sablier", () => {
  const start = (rules: Partial<Rules> = {}, count = 3) => {
    const game = setup({ mode: "hourglass", points: 60, ...rules }, count);
    game.freeze();
    return { ...game, sand: game.world.sand! };
  };

  it("se ramasse au passage, et rapporte un point par seconde", () => {
    const { world, sand, go, move, heard } = start();
    go(2);
    expect(world.fighters.map(({ points }) => points)).toEqual([0, 0, 0, 0]);
    move(world.me, sand);
    go(5);
    expect(sand.holder).toBe(world.me);
    expect(heard("take")).toBe(1);
    expect(world.me.points).toBeCloseTo(5, 1);
  });

  it("ralentit celui qui le porte", () => {
    const { world, sand, input, go, move } = start();
    input.moveY = 1;
    go(0.6);
    const free = Math.hypot(world.me.body.vx, world.me.body.vz);
    input.moveY = 0;
    move(world.me, sand);
    go(0.5);
    input.moveY = 1;
    go(0.6);
    const { vx, vz } = world.me.body;
    expect(Math.hypot(vx, vz) / free).toBeCloseTo(QUEST.burden, 2);
  });

  it("tombe avec son porteur, puis rentre si personne n'en veut", () => {
    const { world, sand, go, move, kill, heard } = start();
    const home = { ...sand };
    move(world.me, sand);
    go(1);
    move(world.me, { x: 27.8, y: 0, z: -2.3 });
    go(0.1);
    kill(world.me, world.fighters[1]!);
    go(0.1);
    expect(sand.holder).toBeNull();
    expect(sand.x).toBeCloseTo(27.8, 0);
    expect(heard("lose")).toBe(1);
    const { points } = world.me;
    world.fighters.forEach((f) => move(f, { x: -17, y: 0, z: -2.3 }));
    go(QUEST.lost + 0.5);
    expect(sand.x).toBe(home.x);
    expect(heard("home")).toBe(1);
    expect(world.me.points).toBe(points);
  });

  it("finit au premier qui l'a tenu assez longtemps", () => {
    const { world, sand, go, move } = start({ points: 30 });
    world.fighters[1]!.kills = 9;
    move(world.me, sand);
    go(29);
    expect(world.match!.over).toBe(false);
    go(2);
    expect(settled(world)).toBe(true);
    expect([...world.fighters].sort(byRank(world))[0]).toBe(world.me);
    expect(world.fighters.map((f) => wins(world, f))).toEqual([
      ...[true, false, false, false],
    ]);
    restart(world);
    expect([world.me.points, sand.holder]).toEqual([0, null]);
  });
});

describe("les zones", () => {
  const start = (rules: Partial<Rules> = {}) => {
    const game = setup({ mode: "zones", points: 200, ...rules });
    game.freeze();
    return game;
  };

  it("se jouent en deux camps", () => {
    const { world } = start();
    expect(world.fighters.map(({ camp }) => camp)).toEqual([0, 1, 0, 1]);
    expect(world.areas).toHaveLength(3);
  });

  it("se prennent en y restant, et rapportent même quand on s'en va", () => {
    const { world, go, move, heard } = start();
    const [a] = world.areas;
    move(world.me, a!);
    go(QUEST.capture - 0.2);
    expect(a!.owner).toBeNull();
    go(0.4);
    expect(a!.owner).toBe(0);
    expect(world.me.deeds).toBe(1);
    expect(heard("claim")).toBe(1);
    move(world.me, { x: 15.8, y: 0, z: -2.3 });
    go(10);
    expect(world.tally[0]).toBeCloseTo(10.2, 0);
    expect(world.tally[1]).toBe(0);
  });

  it("restent en l'état tant que les deux camps y sont", () => {
    const { world, go, move } = start();
    const [a] = world.areas;
    move(world.me, a!);
    move(world.fighters[1]!, { ...a!, x: a!.x + 1.5 });
    go(QUEST.capture * 2);
    expect(a!.owner).toBeNull();
    move(world.fighters[1]!, { x: 15.8, y: 0, z: -2.3 });
    go(QUEST.capture + 0.1);
    expect(a!.owner).toBe(0);
    // L'autre camp la reprend
    move(world.me, { x: 17.8, y: 0, z: -2.3 });
    move(world.fighters[1]!, a!);
    go(QUEST.capture + 0.1);
    expect(a!.owner).toBe(1);
  });

  it("font gagner le camp qui arrive au score", () => {
    const { world, go } = start({ points: 30 });
    world.areas.forEach((area) => (area.owner = 1));
    go(9.8);
    expect(world.match!.over).toBe(false);
    go(0.5);
    expect(world.match!.over).toBe(true);
    expect(world.fighters.map((f) => wins(world, f))).toEqual([
      ...[false, true, false, true],
    ]);
    restart(world);
    expect(world.tally).toEqual([0, 0]);
    expect(world.areas.every(({ owner }) => owner === null)).toBe(true);
  });

  it("ont leur place sur chaque carte, au large et loin les unes des autres", () => {
    for (const id of MAP_IDS) {
      const { world } = setup({ mode: "zones" }, 3, ARENAS[id]);
      const { nav, areas } = world;
      for (const { x, y, z } of areas) {
        let [free, all] = [0, 0];
        for (let i = -6; i <= 6; i++) {
          for (let j = -6; j <= 6; j++) {
            const [dx, dz] = [i / 2, j / 2];
            if (Math.hypot(dx, dz) <= QUEST.radius) {
              all++;
              const floor = nav.heightAt(x + dx, z + dz, y + 0.3);
              free += Math.abs(floor - y) < 0.3 ? 1 : 0;
            }
          }
        }
        expect(free / all, `${id} ${x} ${z}`).toBeGreaterThan(0.85);
        for (const other of areas) {
          const far = Math.hypot(other.x - x, other.z - z);
          expect(nav.path(other, { x, y, z }, [])).toBe(true);
          expect(other.x === x || far > 10, `${id} ${x} ${z}`).toBe(true);
        }
      }
    }
  }, 20_000);
});

describe("le virus", () => {
  const start = (rules: Partial<Rules> = {}, count = 3) => {
    const game = setup({ mode: "virus", time: 180, ...rules }, count);
    game.freeze();
    game.world.fighters.forEach((f, i) => {
      Object.assign(f.body, { x: 25 + i * 1.7, y: 0, z: -2.3 });
    });
    const sick = game.world.fighters.find(isSick)!;
    const well = game.world.fighters.filter((f) => !isSick(f));
    return { ...game, sick, well };
  };
  const beside = ({ body }: Fighter) => ({ ...body, z: body.z + 0.9 });

  it("part d'un seul contaminé, qui n'est pas toujours le même", () => {
    const first = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => {
      const world = createWorld(ARENAS.town, {
        ...{ bots: TROUPE.slice(0, 3), seed, rules: { mode: "virus" } },
      });
      expect(world.fighters.filter(isSick)).toHaveLength(1);
      return world.fighters.findIndex(isSick);
    });
    expect(new Set(first).size).toBeGreaterThan(1);
  }, 20_000);

  it("laisse le temps de se sauver, puis se transmet au toucher", () => {
    const { sick, well, go, move, heard } = start();
    move(sick, beside(well[0]!));
    go(QUEST.grace - 0.2);
    expect(isSick(well[0]!)).toBe(false);
    go(0.4);
    expect(isSick(well[0]!)).toBe(true);
    expect(sick.deeds).toBe(1);
    expect(heard("infect")).toBe(1);
  });

  it("couve un moment avant de passer au suivant", () => {
    const { sick, well, go, move } = start();
    move(sick, beside(well[0]!));
    go(QUEST.grace + 0.2);
    move(sick, { x: 17.8, y: 0, z: -2.3 });
    move(well[0]!, beside(well[1]!));
    go(QUEST.brood - 0.5);
    expect(isSick(well[1]!)).toBe(false);
    go(0.6);
    expect(isSick(well[1]!)).toBe(true);
  });

  it("affaiblit : les tirs des sains font plus mal", () => {
    const { world, sick, well } = start();
    const by = well[0]!;
    by.strength = 1;
    sick.safe = 0;
    hurt(world, sick, by, "torso", "R", 10, () => undefined);
    const lost = FIGHT.health - sick.health;
    sick.health = FIGHT.health;
    sick.sick = false;
    hurt(world, sick, by, "torso", "R", 10, () => undefined);
    expect(lost / (FIGHT.health - sick.health)).toBeCloseTo(QUEST.frail, 5);
  });

  it("reste après une chute, et ne se soigne pas", () => {
    const { sick, well, go, kill } = start();
    kill(sick, well[0]!);
    expect(well[0]!.kills).toBe(1);
    go(FIGHT.respawn + 0.2);
    expect([sick.alive, isSick(sick)]).toEqual([true, true]);
  });

  it("désarme et accélère, sans tir allié entre les sains", () => {
    const { world, input, go, move, kill, heard } = start({ friendly: true });
    world.fighters.forEach((f) => {
      f.sick = f === world.me;
      f.camp = f.sick ? 1 : 0;
    });
    move(world.me, { x: 17.8, y: 0, z: -2.3 });
    input.fire = true;
    input.moveY = 1;
    go(0.3);
    expect(heard("shot")).toBe(0);
    const { vx, vz } = world.me.body;
    expect(Math.hypot(vx, vz)).toBeGreaterThan(6.6);
    const pair = world.fighters.filter((f) => f !== world.me);
    pair.forEach((f) => (f.safe = 0));
    kill(pair[0]!, pair[1]!);
    expect(pair[0]!.alive).toBe(true);
  });

  it("finit quand tout le monde est pris : le dernier sain gagne", () => {
    const { world, sick, well, go, move } = start();
    for (const next of well) {
      move(sick, beside(next));
      go(next === well[0] ? QUEST.grace + 0.1 : 0.5);
      sick.safe = 0;
    }
    expect(world.match!.over).toBe(true);
    const last = well.at(-1)!;
    expect([...world.fighters].sort(byRank(world))[0]).toBe(last);
    expect(world.fighters.filter((f) => wins(world, f))).toEqual([last]);
    restart(world);
    expect(world.fighters.filter(isSick)).toHaveLength(1);
    expect(world.match!.over).toBe(false);
  });

  it("à la fin du temps, tous les sains ont gagné", () => {
    const { world, sick, go } = start({ time: 5 });
    go(6);
    expect(world.match!.over).toBe(true);
    expect(world.fighters.filter((f) => !wins(world, f))).toEqual([sick]);
  });
});

describe("les bots savent y jouer", () => {
  const bots = (rules: Partial<Rules>, room = ARENAS.town, seconds = 90) => {
    const game = setup({ time: 600, points: 500, ...rules }, 7, room);
    game.go(seconds);
    return game.world;
  };

  it("se disputent le sablier", () => {
    for (const id of ["town", "tower"] as const) {
      const { fighters } = bots({ mode: "hourglass" }, ARENAS[id]);
      const held = fighters.map(({ points }) => points);
      const sum = held.reduce((a, b) => a + b);
      expect(sum, id).toBeGreaterThan(30);
      expect(held.filter((n) => n > 1).length, id).toBeGreaterThan(1);
    }
  }, 30_000);

  it("prennent les zones, des deux côtés", () => {
    for (const id of ["town", "alley"] as const) {
      const { tally, fighters } = bots({ mode: "zones" }, ARENAS[id]);
      expect(tally[0] + tally[1], id).toBeGreaterThan(60);
      expect(Math.min(...tally), id).toBeGreaterThan(5);
      const claims = fighters.reduce((sum, { deeds }) => sum + deeds, 0);
      expect(claims, id).toBeGreaterThan(4);
    }
  }, 30_000);

  it("se contaminent, sans que ce soit fini en dix secondes", () => {
    const world = bots({ mode: "virus" }, ARENAS.castle, 300);
    expect(world.fighters.filter(isSick).length).toBeGreaterThan(5);
    expect(world.match!.played).toBeGreaterThan(20);
  }, 30_000);
});
