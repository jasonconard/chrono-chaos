import type { Fighter } from "../sim/fighter";
import { campTotal, isOut } from "../sim/score";
import { packPose } from "../sim/wire";
import { World, hurt } from "../sim/world";
import { HALL, MOBILE, setup } from "./net-play.testing";

/** Les modes à plusieurs : l'invité voit la même partie que l'hôte */
describe("les modes en ligne", () => {
  const kill = (world: World, who: Fighter, by: Fighter) => {
    Object.assign(who, { safe: 0, health: 1, armor: 0 });
    return (emit: Parameters<typeof hurt>[6]) =>
      hurt(world, who, by, "torso", "R", 90, emit);
  };
  /** Un coup chez l'hôte, raconté comme pendant une partie */
  const strike = (
    { world, host }: ReturnType<typeof setup>,
    who: number,
    by: number,
  ) =>
    kill(
      world,
      world.fighters[who]!,
      world.fighters[by]!,
    )((event) => host["tell"](event));

  it("met chacun dans le camp qu'il a choisi, et partage les bots", () => {
    const bots = ["hana", "goro", "ada", "eddie"] as const;
    const play = setup(MOBILE, bots, 2, { mode: "teams" }, HALL, [0, 1, 0]);
    for (const w of [play.world, ...play.others.map((o) => o.world)]) {
      const camps = w.fighters.map(({ camp }) => camp);
      expect(camps.slice(0, 3)).toEqual([0, 1, 0]);
      expect(camps.filter((camp) => camp === 0)).toHaveLength(4);
    }
    // (deux personnes ne partent jamais du même endroit)
    const spots = play.world.fighters.map(({ body }) => `${body.x} ${body.z}`);
    expect(new Set(spots).size).toBe(7);
  });

  it("met des amis ensemble contre les bots", () => {
    const bots = ["hana", "goro", "ada"] as const;
    const { world } = setup(MOBILE, bots, 2, { mode: "teams" }, HALL, [
      ...([1, 1, 1] as const),
    ]);
    expect(world.fighters.map(({ camp }) => camp)).toEqual([1, 1, 1, 0, 0, 0]);
  });

  it("compte les points d'un camp, et finit au total, chez tous", () => {
    const rules = { mode: "teams", goal: 5 } as const;
    const play = setup(MOBILE, [], 3, rules, HALL, [0, 0, 1, 1]);
    play.go(0.5);
    for (let i = 0; i < 4; i++) {
      strike(play, 2, i % 2);
      play.world.fighters[2]!.alive = true;
      play.go(0.3);
      for (const { world } of play.others) {
        world.fighters[2]!.alive = true;
      }
    }
    for (const { world } of play.others) {
      expect(campTotal(world, 0)).toBe(4);
      expect(world.match!.over).toBe(false);
    }
    strike(play, 3, 1);
    play.go(0.5);
    for (const { world } of play.others) {
      expect(world.match!.over).toBe(true);
    }
  });

  it("élimine un invité sans vies, qui regarde les autres finir", () => {
    const rules = { mode: "survival", lives: 1 } as const;
    const play = setup(MOBILE, [], 2, rules);
    play.go(0.5);
    strike(play, 1, 0);
    play.go(6);
    const { me } = play.guest.world;
    expect(me.alive).toBe(false);
    expect(isOut(play.guest.world, me)).toBe(true);
    expect(play.guest.world.match!.over).toBe(false);
    strike(play, 2, 0);
    play.go(0.5);
    expect(play.others.every(({ world }) => world.match!.over)).toBe(true);
  });

  it("montre à chacun les mêmes chronos, sans fin prévue", () => {
    const rules = { mode: "countdown", clock: 30, bonus: 20 } as const;
    const play = setup(MOBILE, [], 2, rules);
    play.go(0.5);
    strike(play, 1, 0);
    play.go(3);
    for (const { world } of play.others) {
      world.fighters.forEach(({ clock }, i) =>
        expect(clock).toBeCloseTo(play.world.fighters[i]!.clock, 0),
      );
      expect(world.match!.left).toBe(Infinity);
    }
    expect(play.guest.world.fighters[0]!.clock).toBeGreaterThan(40);
  });

  it("raconte à tous celui dont le chrono s'arrête", () => {
    const rules = { mode: "countdown", clock: 30 } as const;
    const play = setup(MOBILE, [], 2, rules);
    play.go(0.5);
    play.world.fighters[1]!.clock = 0.1;
    play.go(1);
    for (const { world } of play.others) {
      const who = world.fighters[1]!;
      expect(who).toMatchObject({ alive: false, deaths: 1, clock: 0 });
      expect(world.match!.over).toBe(false);
    }
    const heard = play.log.filter(({ event }) => event.type === "expire");
    expect(heard.map(({ at }) => at)).toEqual(["host", 0, 1]);
    // Un nouveau départ rend son temps à chacun
    play.host.again();
    play.go(0.6);
    for (const { world } of play.others) {
      expect(world.fighters[1]!.alive).toBe(true);
      expect(world.fighters[1]!.clock).toBeGreaterThan(28);
    }
  });

  it("ignore un état de partie abîmé", () => {
    const play = setup(MOBILE, [], 1, { mode: "countdown", clock: 30 });
    play.go(0.5);
    const poses = play.world.fighters.map(packPose);
    for (const state of [null, [1], ["a", 2], [NaN, 3], [-5, 4, 3]]) {
      play.guest.play["hear"](["s", 99, 1, poses, state]);
    }
    expect(play.guest.world.fighters[0]!.clock).toBeGreaterThan(25);
  });
});
