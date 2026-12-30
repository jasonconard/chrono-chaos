import { noOne } from "../sim/horde";
import { ARENAS } from "../sim/arenas";
import type { Look } from "../sim/look";
import { DRILLS } from "../sim/drills";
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

describe("les fourmis dans les jambes", () => {
  it("préviennent avant de piquer", () => {
    const world = createWorld(ROOM, {
      ...{ bots: ["cowboy"], twists: { restless: true } },
    });
    expect(scoreboard(world).quest).toBeUndefined();
    world.strain.still = 0.7;
    expect(scoreboard(world).quest).toBe("Bougez !");
  });
});

describe("le score d'un défi", () => {
  it("compte les anneaux, les points et ce qui reste à casser", () => {
    const race = createWorld(ARENAS.town, { drill: DRILLS.toits });
    expect(scoreboard(race)).toMatchObject({
      ...{ score: 0, unit: "/ 11 anneaux", rival: "" },
    });
    const smash = createWorld(ARENAS.town, { drill: DRILLS.saloon });
    Object.assign(smash.drill!, { wait: 0, score: 60, streak: 3, since: 0 });
    expect(scoreboard(smash)).toMatchObject({
      ...{ score: 60, unit: "points", rival: "restants" },
      ...{ rivalScore: smash.drill!.aims.length, quest: "Points ×3" },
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

  it("compte les secondes de sablier, et dit qui l'a", () => {
    const rules = { mode: "hourglass", points: 60 } as const;
    const world = createWorld(ROOM, { bots, rules });
    world.me.points = 12.9;
    world.fighters[2]!.points = 31;
    expect(scoreboard(world)).toMatchObject({
      ...{ score: 12, goal: 60, place: 2, rival: "Rosa", rivalScore: 31 },
      quest: "Le sablier attend preneur",
    });
    world.sand!.holder = world.fighters[1]!;
    expect(scoreboard(world).quest).toBe("Le Cow-boy a le sablier");
    world.sand!.holder = world.me;
    expect(scoreboard(world).quest).toBe("Vous avez le sablier : tenez bon !");
    expect(standings(world)[0]).toMatchObject({ points: 31, mine: null });
  });

  it("compte par camp, et montre les trois zones", () => {
    const rules = { mode: "zones", points: 200 } as const;
    const world = createWorld(ARENAS.town, { bots, rules });
    world.tally[0] = 40.7;
    world.tally[1] = 55;
    world.areas[0]!.owner = 0;
    Object.assign(world.areas[1]!, { owner: 1, taker: 0, taken: 0.52 });
    world.me.deeds = 2;
    const board = scoreboard(world);
    expect(board).toMatchObject({
      ...{ score: 40, goal: 200, place: 2, rival: "Eux", rivalScore: 55 },
    });
    expect(board.zones).toEqual([
      { side: "us", taker: null, taken: 0 },
      { side: "them", taker: "us", taken: 0.5 },
      { side: null, taker: null, taken: 0 },
    ]);
    const list = standings(world);
    expect(list.find(({ me }) => me)).toMatchObject({
      ...{ mine: true, deeds: 2, total: 40 },
    });
  });

  it("compte les sains et les contaminés, sans parler de camps", () => {
    const world = createWorld(ROOM, { bots, rules: { mode: "virus" } });
    world.fighters.forEach((f, i) => (f.sick = i === 1));
    expect(scoreboard(world)).toMatchObject({
      ...{ score: 3, rival: "contaminé", rivalScore: 1 },
      quest: "Ne vous laissez pas toucher",
    });
    world.me.sick = true;
    expect(scoreboard(world)).toMatchObject({
      ...{ score: 2, rival: "contaminés", quest: "Touchez les sains !" },
    });
    expect(standings(world).every(({ mine }) => mine === null)).toBe(true);
    expect(standings(world).filter(({ won }) => won)).toHaveLength(2);
  });

  it("en horde, montre la vague et ceux qui restent, sans classer la horde", () => {
    const world = createWorld(ROOM, {
      bots: ["cowboy", "rosa"],
      rules: { mode: "horde" },
    });
    expect(standings(world)).toHaveLength(1);
    expect(scoreboard(world)).toMatchObject({
      ...{ mode: "horde", score: 0, rivalScore: 0 },
      quest: "Prochaine vague dans 6 s",
    });
    Object.assign(world.siege!, {
      wave: 3,
      resting: false,
      due: { ...noOne(), zombie: 9 },
    });
    world.me.points = 120;
    expect(scoreboard(world)).toMatchObject({
      ...{ score: 3, rival: "restants", rivalScore: 9 },
      quest: "120 points · 3 vies",
    });
  });
});
