import { ARENAS } from "../sim/arenas";
import { DRILLS } from "../sim/drills";
import { ROOM } from "../sim/room";
import { Rules, createWorld } from "../sim/world";
import {
  Goals,
  aimAt,
  beats,
  goalOf,
  judge,
  outcomeOf,
  rankOf,
  sayScore,
} from "./medals";

const goals: Goals = { measure: "lead", win: true, steps: [1, 3, 6, 9] };
const play = (rules: Partial<Rules>, bots = 2) =>
  createWorld(ROOM, {
    rules,
    bots: (["rosa", "goro", "hana"] as const).slice(0, bots),
  });

describe("les médailles", () => {
  it("montent avec le score", () => {
    const at = (score: number) => judge(goals, { won: true, score });
    expect([0, 1, 2, 3, 6, 8, 9, 20].map(at)).toEqual([
      ...[null, "bronze", "bronze", "silver", "gold", "gold"],
      ...["platinum", "platinum"],
    ]);
  });

  it("ne se donnent pas au perdant, sauf quand il n'y a rien à gagner", () => {
    expect(judge(goals, { won: false, score: 9 })).toBeNull();
    const horde: Goals = { measure: "wave", win: false, steps: [3, 4, 6, 9] };
    expect(judge(horde, { won: false, score: 4 })).toBe("silver");
  });

  it("se rangent de la plus simple à la plus rare", () => {
    const all = [null, "bronze", "silver", "gold", "platinum"] as const;
    expect(all.map(rankOf)).toEqual([0, 1, 2, 3, 4]);
  });

  it("disent leur objectif en une phrase", () => {
    expect(goalOf(goals, "bronze")).toBe("Gagner");
    expect(goalOf(goals, "silver")).toBe("Gagner avec 3 points d’avance");
    const lines = { gold: "Sans une égratignure" };
    expect(goalOf({ ...goals, lines }, "gold")).toBe("Sans une égratignure");
  });

  it("montrent la prochaine à viser, et se taisent après l'or", () => {
    const at = (score: number) => aimAt(goals, score);
    expect([0, 1, 2, 3, 5, 6, 8, 9].map(at)).toEqual([
      ...["bronze", "silver", "silver", "gold", "gold", null, null, null],
    ]);
  });

  it("comparent deux scores", () => {
    expect(beats("lead", 3, 2)).toBe(true);
    expect(beats("lead", 2, 2)).toBe(false);
    expect(sayScore("lead", -2)).toBe("−2 d’avance");
  });
});

describe("le résultat d'une partie", () => {
  it("compte l'avance sur le meilleur des autres", () => {
    const world = play({});
    world.me.kills = 7;
    world.fighters[2]!.kills = 4;
    expect(outcomeOf(world, "lead")).toEqual({ won: true, score: 3 });
    world.fighters[1]!.kills = 9;
    expect(outcomeOf(world, "lead")).toEqual({ won: false, score: -2 });
  });

  it("compte l'avance de mon camp", () => {
    const world = play({ mode: "teams" }, 3);
    world.fighters[2]!.kills = 5;
    world.fighters[1]!.kills = 2;
    expect(outcomeOf(world, "lead")).toEqual({ won: true, score: 3 });
  });

  it("ne donne rien à l'éliminé, même s'il avait le plus de victimes", () => {
    const world = play({ mode: "survival", lives: 1 });
    Object.assign(world.me, { kills: 5, deaths: 1, alive: false });
    expect(outcomeOf(world, "kills")).toEqual({ won: false, score: 5 });
  });

  it("compte les secondes sain, et les victimes en plus jusqu'au bout", () => {
    const world = play({ mode: "virus", time: 120 });
    Object.assign(world.me, { sick: true, points: 119.8, kills: 3 });
    expect(outcomeOf(world, "sane")).toEqual({ won: false, score: 119 });
    Object.assign(world.me, { sick: false, points: 120 });
    expect(outcomeOf(world, "sane")).toEqual({ won: true, score: 123 });
  });

  it("ne récompense une course que si l'on arrive", () => {
    const world = createWorld(ARENAS.town, { drill: DRILLS.toits });
    Object.assign(world.match!, { played: 41.26 });
    expect(outcomeOf(world, "time")).toEqual({ won: false, score: 41.3 });
    world.drill!.done = true;
    const race: Goals = { measure: "time", win: true, steps: [60, 45, 35, 28] };
    expect(judge(race, outcomeOf(world, "time"))).toBe("silver");
    expect(goalOf(race, "gold")).toBe("Arriver en 0:35 au plus");
    expect(beats("time", 30, 31)).toBe(true);
  });

  it("compte les points d'un défi", () => {
    const smash = createWorld(ARENAS.town, { drill: DRILLS.saloon });
    smash.drill!.score = 1500;
    expect(outcomeOf(smash, "points")).toEqual({ won: false, score: 1500 });
    const goals: Goals = {
      measure: "points",
      win: true,
      steps: [0, 9, 1200, 2000],
    };
    expect(goalOf(goals, "bronze")).toBe("Tout casser à temps");
    expect(goalOf(goals, "gold")).toMatch(/^Tout casser, avec 1.200 points$/);
    const range = createWorld(ARENAS.town, { drill: DRILLS["stand-ville"] });
    range.drill!.score = 700;
    expect(outcomeOf(range, "points")).toEqual({ won: true, score: 700 });
  });

  it("compte la vague atteinte et l'avance au sablier", () => {
    const horde = play({ mode: "horde" });
    horde.siege!.wave = 5;
    expect(outcomeOf(horde, "wave").score).toBe(5);
    const sand = play({ mode: "hourglass" });
    sand.me.points = 40.6;
    sand.fighters[1]!.points = 12.9;
    expect(outcomeOf(sand, "sand")).toEqual({ won: true, score: 28 });
  });
});
