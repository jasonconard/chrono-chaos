import type { CastId } from "./cast";
import { FIGHT, Fighter } from "./fighter";
import { ROOM } from "./room";
import {
  allied,
  byRank,
  campScore,
  isOut,
  livesLeft,
  settled,
  wins,
} from "./score";
import { TOWN } from "./town";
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
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const TROUPE: CastId[] = [
  ...(["cowboy", "rosa", "rascasse", "goro", "hana", "lenny", "nyx"] as const),
];

const setup = (rules: Partial<Rules>, count = 3, room = ROOM, seed = 1) => {
  const bots = TROUPE.slice(0, count);
  const world = createWorld(room, { bots, rules, seed });
  const events: WorldEvent[] = [];
  const emit = (event: WorldEvent) => events.push(event);
  const go = (seconds: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, { ...still, ...input }, DT, emit);
    }
  };
  const freeze = () => world.fighters.forEach((f) => (f.brain = null));
  const kill = (who: Fighter, by: Fighter) => {
    who.safe = 0;
    who.health = 1;
    hurt(world, who, by, "torso", "R", 90, emit);
  };
  return { world, events, go, freeze, kill };
};

describe("match à mort en équipe", () => {
  const teams = { mode: "teams" } as const;

  it("partage les places en deux camps, au plus à un près", () => {
    for (const [count, mine] of [
      [1, 1],
      [2, 2],
      [3, 2],
      [7, 4],
    ] as const) {
      const { fighters, me } = setup(teams, count).world;
      expect(fighters.filter(({ camp }) => camp === me.camp)).toHaveLength(
        mine,
      );
    }
    const alone = setup({}).world.fighters;
    expect(alone.every(({ camp }) => camp === null)).toBe(true);
    expect(allied(alone[0]!, alone[1]!)).toBe(false);
  });

  it("fait partir chaque camp de son côté", () => {
    const { fighters } = setup(teams, 7, TOWN).world;
    const gap = (a: Fighter, b: Fighter) =>
      Math.hypot(a.body.x - b.body.x, a.body.z - b.body.z);
    const mean = (same: boolean) => {
      const gaps = fighters.flatMap((a) =>
        fighters
          .filter((b) => a !== b && allied(a, b) === same)
          .map((b) => gap(a, b)),
      );
      return gaps.reduce((sum, g) => sum + g, 0) / gaps.length;
    };
    expect(mean(true)).toBeLessThan(mean(false) * 0.75);
    const spots = fighters.map(({ body }) => `${body.x} ${body.z}`);
    expect(new Set(spots).size).toBe(8);
  });

  it("additionne les points d'un camp, et finit au total", () => {
    const { world, freeze, kill, go } = setup({ ...teams, goal: 2 });
    freeze();
    const [me, foe, ally, other] = world.fighters as Fighter[];
    expect(allied(me!, ally!)).toBe(true);
    kill(foe!, me!);
    expect(settled(world)).toBe(false);
    kill(other!, ally!);
    expect(campScore(world.fighters, me!.camp!)).toBe(2);
    go(DT);
    expect(world.match!.over).toBe(true);
    expect(world.fighters.map((f) => wins(world, f))).toEqual([
      ...[true, false, true, false],
    ]);
    expect([...world.fighters].sort(byRank(world)).map(({ id }) => id)).toEqual(
      [...[0, 2, 1, 3]],
    );
  });

  it("laisse passer les balles à travers ses alliés, sauf tir allié", () => {
    for (const friendly of [false, true]) {
      const { world, freeze, go } = setup({ ...teams, friendly });
      freeze();
      const [me, foe, ally, other] = world.fighters as Fighter[];
      Object.assign(me!.body, { x: 0, y: 0, z: 7, yaw: 0 });
      Object.assign(ally!.body, { x: 0, y: 0, z: 4 });
      Object.assign(foe!.body, { x: 0, y: 0, z: 1 });
      Object.assign(other!.body, { x: 6, y: 0, z: 7 });
      world.fighters.forEach((f) => (f.safe = 0));
      go(DT, { fire: true, pitch: -0.05 });
      expect(ally!.health < FIGHT.health).toBe(friendly);
      expect(foe!.health < FIGHT.health).toBe(!friendly);
    }
  });

  it("protège les alliés d'une explosion, jamais son lanceur", () => {
    const { world, freeze } = setup(teams);
    freeze();
    const [me, , ally] = world.fighters as Fighter[];
    me!.safe = ally!.safe = 0;
    hurt(world, ally!, me!, "torso", "R", 30, () => {});
    hurt(world, me!, me!, "torso", "R", 30, () => {});
    expect(ally!.health).toBe(FIGHT.health);
    expect(me!.health).toBeLessThan(FIGHT.health);
  });

  it("ne donne aucun point pour un allié abattu", () => {
    const { world, freeze, kill } = setup({ ...teams, friendly: true });
    freeze();
    const [me, , ally] = world.fighters as Fighter[];
    kill(ally!, me!);
    expect(ally!.alive).toBe(false);
    expect(me!.kills).toBe(0);
  });

  it("ne lance jamais les bots contre leur camp", () => {
    const { world, go } = setup({ ...teams, goal: 99, time: 999 }, 7, TOWN);
    let fights = 0;
    for (let i = 0; i < 80; i++) {
      go(0.25);
      for (const bot of world.fighters) {
        const enemy = bot.brain?.enemy;
        if (enemy) {
          fights++;
          expect(allied(bot, enemy)).toBe(false);
        }
      }
    }
    expect(fights).toBeGreaterThan(20);
  });

  it("retient le tir d'un bot quand un allié est devant", () => {
    const shots = (blocked: boolean) => {
      const { world, go, events } = setup({ ...teams, friendly: true });
      const [me, foe, ally, other] = world.fighters as Fighter[];
      ally!.brain = null;
      other!.brain = null;
      foe!.brain!.rollRest = foe!.brain!.hideRest = Infinity;
      let count = 0;
      for (let i = 0; i < 240; i++) {
        // (l'adversaire vise le joueur ; son propre allié est entre les deux)
        me!.health = other!.health = FIGHT.health;
        Object.assign(foe!.body, { x: 0, y: 0, z: -3 });
        Object.assign(me!.body, { x: 0, y: 0, z: 4 });
        Object.assign(other!.body, { x: blocked ? 0 : 7, y: 0, z: 0 });
        Object.assign(ally!.body, { x: -7, y: 0, z: 7 });
        go(DT);
        count = events.filter((e) => e.type === "shot" && e.by === foe).length;
      }
      return count;
    };
    expect(shots(false)).toBeGreaterThan(0);
    expect(shots(true)).toBe(0);
  });
});

describe("sans limite de temps", () => {
  it("la partie ne finit qu'au score, et le temps passé se compte", () => {
    const { world, freeze, go } = setup({ time: Infinity, goal: 2 });
    freeze();
    go(20);
    expect(world.match!.over).toBe(false);
    expect(world.match!.played).toBeCloseTo(20, 3);
    world.me.kills = 2;
    go(DT);
    expect(world.match!.over).toBe(true);
    restart(world);
    expect(world.match).toMatchObject({ left: Infinity, played: 0 });
  });
});

describe("survie", () => {
  const survival = { mode: "survival", lives: 2 } as const;

  it("fait revenir tant qu'il reste des vies, puis plus", () => {
    const { world, freeze, kill, go } = setup(survival);
    freeze();
    const [me, foe] = world.fighters as Fighter[];
    kill(foe!, me!);
    expect(livesLeft(world, foe!)).toBe(1);
    go(FIGHT.respawn + 0.1);
    expect(foe!.alive).toBe(true);
    kill(foe!, me!);
    expect(isOut(world, foe!)).toBe(true);
    go(FIGHT.respawn * 3);
    expect(foe!.alive).toBe(false);
    expect(world.match!.over).toBe(false);
  });

  it("s'arrête au dernier debout, même s'il a moins de victimes", () => {
    const { world, freeze, kill, go } = setup({ ...survival, lives: 1 });
    freeze();
    const [me, a, b, c] = world.fighters as Fighter[];
    kill(me!, a!);
    go(0.5);
    kill(b!, a!);
    go(0.5);
    kill(a!, c!);
    go(0.5);
    expect(world.match!.over).toBe(true);
    expect(settled(world)).toBe(true);
    // (le premier tombé finit dernier)
    expect([...world.fighters].sort(byRank(world)).map(({ id }) => id)).toEqual(
      [...[3, 1, 2, 0]],
    );
    expect(world.fighters.map((f) => wins(world, f))).toEqual([
      ...[false, false, false, true],
    ]);
  });

  it("ne s'arrête pas au nombre de victimes", () => {
    const { world, freeze, go } = setup({ ...survival, goal: 5 });
    freeze();
    world.me.kills = 50;
    go(0.1);
    expect(world.match!.over).toBe(false);
  });

  it("départage au temps par les vies, puis les victimes", () => {
    const { world, freeze, kill, go } = setup({ ...survival, time: 1 });
    freeze();
    const [me, a, b, c] = world.fighters as Fighter[];
    kill(a!, b!);
    go(1.1);
    expect(world.match!.over).toBe(true);
    expect(settled(world)).toBe(false);
    const order = [...world.fighters].sort(byRank(world));
    expect(order[0]).toBe(b);
    expect(order.at(-1)).toBe(a);
    expect(wins(world, b!)).toBe(true);
    expect([me!, c!].some((f) => wins(world, f))).toBe(false);
  });

  it("rend toutes ses vies à la revanche", () => {
    const { world, freeze, kill } = setup({ ...survival, lives: 1 });
    freeze();
    kill(world.fighters[1]!, world.me);
    restart(world);
    expect(world.fighters.map((f) => livesLeft(world, f))).toEqual([
      1, 1, 1, 1,
    ]);
  });

  it("se joue jusqu'au bout entre bots", () => {
    const { world, go } = setup({ ...survival, lives: 1, time: 600 });
    for (let i = 0; i < 60 && !world.match!.over; i++) {
      go(5);
    }
    expect(settled(world)).toBe(true);
    expect(world.fighters.filter(({ alive }) => alive).length).toBeLessThan(2);
  });
});
