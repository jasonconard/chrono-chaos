import { ARENAS } from "./arenas";
import type { CastId } from "./cast";
import type { Fighter } from "./fighter";
import { HEIST, basesOf } from "./heist";
import { MAP_IDS } from "./maps";
import { campTotal, settled, wins } from "./score";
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

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
/** Un bout de rue tranquille */
const ASIDE: Place = { x: 3.3, y: 0, z: 2.8 };

const setup = (
  rules: Partial<Rules> = {},
  count = 3,
  room = ARENAS.town,
  seed = 5,
) => {
  const world = createWorld(room, {
    ...{ bots: TROUPE.slice(0, count), seed },
    rules: { mode: "heist", ...rules },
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
  const move = (who: Fighter, { x, y, z }: Place) =>
    Object.assign(who.body, { x, y, z, vx: 0, vy: 0, vz: 0 });
  const kill = (who: Fighter, by: Fighter) => {
    who.safe = 0;
    who.health = 1;
    hurt(world, who, by, "torso", "R", 90, emit);
  };
  const heard = (type: WorldEvent["type"]) =>
    events.filter((event) => event.type === type).length;
  return { world, events, input, go, move, kill, heard };
};

describe("le magot", () => {
  /** Personne ne bouge, chacun à l'écart des deux sacs */
  const start = (rules: Partial<Rules> = {}) => {
    const game = setup(rules);
    const { world } = game;
    world.fighters.forEach((f, i) => {
      f.brain = null;
      game.move(f, { ...ASIDE, x: ASIDE.x + i * 1.6 });
    });
    const [ours, theirs] = world.bags;
    return { ...game, me: world.me, ours: ours!, theirs: theirs! };
  };

  it("pose un sac par camp, et chacun part de son côté", () => {
    const { world } = setup({}, 7);
    expect(world.bags.map(({ camp }) => camp)).toEqual([0, 1]);
    for (const { camp, body } of world.fighters) {
      const [own, other] = [world.bags[camp!]!, world.bags[1 - camp!]!];
      const far = ({ x, z }: Place) => Math.hypot(body.x - x, body.z - z);
      expect(far(own)).toBeLessThan(far(other));
    }
  });

  it("se vole au passage, ralentit son voleur, et l'empêche de glisser", () => {
    const { me, theirs, input, go, move, heard } = start();
    move(me, theirs);
    go(0.05);
    expect(theirs.holder).toBe(me);
    expect(heard("grab")).toBe(1);
    move(me, ASIDE);
    input.moveY = 1;
    go(0.7);
    expect(Math.hypot(me.body.vx, me.body.vz) / 6.5).toBeCloseTo(
      HEIST.burden,
      2,
    );
    input.crouch = true;
    go(0.1);
    expect(me.body.stance.mode).not.toBe("slide");
  });

  it("ne se ramasse pas soi-même : le sien reste à sa place", () => {
    const { me, ours, go, move } = start();
    move(me, ours);
    go(0.5);
    expect(ours.holder).toBeNull();
    expect(ours.out).toBe(false);
  });

  it("rapporte un point une fois ramené, et retourne chez l'autre", () => {
    const { world, me, ours, theirs, go, move, heard } = start();
    move(me, theirs);
    go(0.05);
    move(me, ours);
    go(0.05);
    expect(world.tally).toEqual([1, 0]);
    expect(me.deeds).toBe(1);
    expect(heard("bank")).toBe(1);
    expect([theirs.holder, theirs.out]).toEqual([null, false]);
    expect(theirs.x).toBe(theirs.home.x);
  });

  it("ne rapporte rien tant que le nôtre n'est pas à sa place", () => {
    const { world, me, ours, theirs, go, move, kill } = start();
    const [, thief, , mate] = [...world.fighters];
    move(thief!, ours);
    move(me, theirs);
    go(0.05);
    expect(ours.holder).toBe(thief);
    move(thief!, ASIDE);
    move(me, ours.home);
    go(1);
    expect(world.tally).toEqual([0, 0]);
    // Le voleur tombe, un allié touche le sac : il rentre, et le point compte aussitôt
    kill(thief!, me);
    go(0.05);
    expect([ours.holder, ours.out]).toEqual([null, true]);
    expect(mate!.camp).toBe(1);
    move(world.fighters[2]!, ours);
    go(0.05);
    expect(ours.out).toBe(false);
    expect(world.tally).toEqual([1, 0]);
  });

  it("rentre tout seul s'il reste par terre", () => {
    const { me, world, theirs, go, move, kill, heard } = start();
    move(me, theirs);
    go(0.05);
    move(me, ASIDE);
    go(0.05);
    kill(me, world.fighters[1]!);
    world.fighters.forEach((f) => f !== me && move(f, { ...ASIDE, x: 15.8 }));
    go(HEIST.lost - 1);
    expect(heard("spill")).toBe(1);
    // (revenu en jeu, il ne le reprend pas : il est loin)
    expect(theirs.out).toBe(true);
    go(1.5);
    expect(theirs.out).toBe(false);
    expect(heard("return")).toBe(1);
  });

  it("finit au nombre de sacs demandé, sinon au meilleur score", () => {
    const { world, me, ours, theirs, go, move } = start({ bags: 2 });
    for (let i = 0; i < 2; i++) {
      expect(world.match!.over).toBe(false);
      move(me, theirs);
      go(0.05);
      move(me, ours);
      go(0.05);
    }
    expect(world.match!.over).toBe(true);
    expect(settled(world)).toBe(true);
    expect(campTotal(world, 0)).toBe(2);
    expect(world.fighters.map((f) => wins(world, f))).toEqual([
      ...[true, false, true, false],
    ]);
    restart(world);
    expect([...world.tally, me.deeds]).toEqual([0, 0, 0]);
    expect(world.bags.every(({ out }) => !out)).toBe(true);
  });

  it("revient de son côté après une chute", () => {
    const { world, me, ours, theirs, kill, go } = start();
    for (let i = 0; i < 4; i++) {
      kill(me, world.fighters[1]!);
      go(3.4);
      expect(me.alive).toBe(true);
      const far = ({ x, z }: Place) => Math.hypot(me.body.x - x, me.body.z - z);
      // (à un départ du milieu près)
      expect(far(ours.home)).toBeLessThan(far(theirs.home) + 2);
    }
  });
});

describe("les bases du magot", () => {
  it("sont loin l'une de l'autre, au large, et jamais dans un cul-de-sac", () => {
    for (const id of MAP_IDS) {
      const room = ARENAS[id];
      expect(room.bases, id).toHaveLength(2);
      const { nav } = setup({}, 3, room).world;
      const [a, b] = basesOf(room);
      const length = (from: Place, to: Place) => {
        const cells: number[] = [];
        expect(nav.path(from, to, cells), id).toBe(true);
        return cells.reduce((sum, cell, i) => {
          const last = cells[i - 1] ?? cell;
          const dx = nav.x(cell) - nav.x(last);
          return sum + Math.hypot(dx, nav.z(cell) - nav.z(last));
        }, 0);
      };
      const [there, back] = [length(a, b), length(b, a)];
      expect(Math.min(there, back), id).toBeGreaterThan(27);
      expect(Math.max(there, back), id).toBeLessThan(75);
      // (presque aussi long à l'aller qu'au retour : aucun vrai raccourci à sens unique)
      expect(Math.abs(there - back), id).toBeLessThan(6);
      for (const base of [a, b]) {
        expect(
          Math.abs(nav.heightAt(base.x, base.z, base.y) - base.y),
        ).toBeLessThan(0.1);
        // Selon où l'on va, on n'en part pas du même côté
        const doors = room.spawns.flatMap((spot) => {
          const cells: number[] = [];
          nav.path(base, spot, cells);
          const away = (cell: number) =>
            Math.hypot(nav.x(cell) - base.x, nav.z(cell) - base.z);
          return cells.find((cell) => away(cell) > 5) ?? [];
        });
        const apart = doors.flatMap((one) =>
          doors.map((two) =>
            Math.hypot(nav.x(one) - nav.x(two), nav.z(one) - nav.z(two)),
          ),
        );
        expect(Math.max(...apart), `${id} ${base.x}`).toBeGreaterThan(5);
      }
    }
  }, 20_000);
});

describe("les bots au magot", () => {
  it("volent, ramènent et défendent, des deux côtés", () => {
    // (deux parties par carte : dans une seule, le hasard peut priver d'un retour)
    for (const id of ["town", "tower"] as const) {
      const games = [5, 6].map((seed) => {
        const game = setup({ bags: 10, time: 600 }, 7, ARENAS[id], seed);
        game.world.me.brain = null;
        game.go(240);
        return game;
      });
      const heard = (type: WorldEvent["type"]) =>
        games.reduce((sum, game) => sum + game.heard(type), 0);
      expect(heard("grab"), id).toBeGreaterThan(4);
      expect(heard("bank"), id).toBeGreaterThan(0);
      expect(heard("return"), id).toBeGreaterThan(0);
    }
  }, 120_000);

  it("ne restent pas plantés au-dessus d'un trou où descendre", () => {
    // (blessé, il veut le soin de la cave du bunker, juste sous ses pieds)
    const { world, move, go, heard } = setup({}, 1, ARENAS.planet);
    const bot = world.fighters[1]!;
    world.me.safe = Infinity;
    move(world.me, { x: -36, y: 0, z: 0 });
    move(bot, { x: 30.75, y: 0, z: 10.35 });
    bot.health = 8;
    go(30);
    expect(heard("kit")).toBeGreaterThan(0);
  });
});
