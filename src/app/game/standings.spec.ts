import type { Look } from "../sim/look";
import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { placeOf, scoreboard, standings } from "./standings";

describe("standings", () => {
  it("classe par points, puis par morts", () => {
    const world = createWorld(ROOM, { bots: ["cowboy", "rosa"] });
    const { fighters, me } = world;
    Object.assign(me, { kills: 2, deaths: 3 });
    Object.assign(fighters[1]!, { kills: 2, deaths: 1 });
    Object.assign(fighters[2]!, { kills: 5, deaths: 9 });
    const list = standings(world, [{ who: 2, feat: "hatter", a: 4, b: 0 }]);
    expect(list[0]!.feats).toEqual([
      { name: "Chapelier fou", line: "4 coups en pleine tête" },
    ]);
    expect(list[1]!.feats).toEqual([]);
    expect(list.map((r) => r.name)).toEqual(["Rosa", "Le Cow-boy", "Vous"]);
    expect(list[2]!.me).toBe(true);
    expect(list[0]!.cast).toBe("rosa");
  });

  it("retient le personnage créé, pour montrer son visage", () => {
    const world = createWorld(ROOM, { bots: ["cowboy"] });
    expect(standings(world)[0]!.made).toBeNull();
    const look = {} as Look;
    world.me.made = { id: "a", voice: "ada", look };
    expect(
      standings(world)
        .map(({ made }) => made)
        .sort(),
    ).toEqual([...["a", null]]);
  });

  it("donne ma place et l'adversaire à battre, comme au classement final", () => {
    const world = createWorld(ROOM, { bots: ["cowboy", "rosa"] });
    const { fighters, me } = world;
    expect(placeOf(world).place).toBe(1);
    Object.assign(me, { kills: 2, deaths: 3 });
    Object.assign(fighters[1]!, { kills: 2, deaths: 1 });
    Object.assign(fighters[2]!, { kills: 5, deaths: 9 });
    const { place, rival } = placeOf(world);
    expect([place, rival?.name]).toEqual([3, "Rosa"]);
    me.kills = 6;
    // (devant, on surveille le deuxième)
    expect(placeOf(world)).toMatchObject({
      ...{ place: 1, rival: { name: "Rosa" } },
    });
  });
});

describe("le score en haut de l'écran", () => {
  const bots = ["cowboy", "rosa", "goro"] as const;

  it("compte par camp en équipe", () => {
    const world = createWorld(ROOM, {
      bots,
      rules: { mode: "teams", goal: 20 },
    });
    [3, 4, 2, 0].forEach((n, i) => (world.fighters[i]!.kills = n));
    expect(scoreboard(world)).toEqual({
      ...{ mode: "teams", score: 5, goal: 20, place: 1 },
      ...{ rival: "Eux", rivalScore: 4 },
    });
    world.fighters[3]!.kills = 2;
    expect(scoreboard(world).place).toBe(2);
  });

  it("compte les vies et les survivants en survie", () => {
    const rules = { mode: "survival", lives: 3 } as const;
    const world = createWorld(ROOM, { bots, rules });
    world.me.deaths = 1;
    world.fighters[1]!.deaths = 3;
    expect(scoreboard(world)).toMatchObject({
      ...{ mode: "survival", score: 2, goal: 3, rivalScore: 3 },
    });
  });

  it("compte les victimes et les survivants en compte à rebours", () => {
    const world = createWorld(ROOM, { bots, rules: { mode: "countdown" } });
    world.me.kills = 2;
    world.fighters[1]!.clock = 0;
    expect(scoreboard(world)).toMatchObject({
      ...{ mode: "countdown", score: 2, rival: "debout", rivalScore: 3 },
    });
  });

  it("dit combien de temps chacun a tenu", () => {
    const world = createWorld(ROOM, { bots, rules: { mode: "countdown" } });
    world.match!.played = 100;
    Object.assign(world.fighters[1]!, { clock: 0, alive: false, since: 30 });
    const list = standings(world);
    expect(list.map(({ held }) => held)).toEqual([100, 100, 100, 70]);
    expect(list[0]!.lives).toBeNull();
    expect(standings(createWorld(ROOM, { bots }))[0]!.held).toBeNull();
  });

  it("donne le camp et les vies de chacun au classement", () => {
    const teams = createWorld(ROOM, { bots, rules: { mode: "teams" } });
    teams.fighters[1]!.kills = 9;
    const list = standings(teams);
    expect(list.map(({ mine }) => mine)).toEqual([false, false, true, true]);
    expect(list[0]!.lives).toBeNull();
    const last = createWorld(ROOM, { bots, rules: { mode: "survival" } });
    last.me.deaths = 2;
    expect(standings(last).at(-1)).toMatchObject({ lives: 1, mine: null });
  });
});
