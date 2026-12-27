import { type Handicap, HANDICAPS, readHandicap } from "./handicap";
import { ROOM } from "./room";
import { type WorldOptions, createWorld, hurt } from "./world";

const setup = (
  mine?: Handicap,
  theirs?: Handicap,
  rules: WorldOptions["rules"] = {},
) => {
  const world = createWorld(ROOM, {
    humans: [
      { name: "Ana", cast: "rosa", handicap: mine },
      { name: "Bob", cast: "goro", handicap: theirs },
    ],
    bots: ["hana"],
    rules,
  });
  world.fighters.forEach((f) => (f.safe = 0));
  const [me, foe, bot] = world.fighters as [
    (typeof world)["me"],
    (typeof world)["me"],
    (typeof world)["me"],
  ];
  /** Ce qu'un coup de 20 au torse enlève */
  const lost = (who = foe, by = me) => {
    const before = who.health;
    hurt(world, who, by, "torso", "R", 20, () => undefined);
    return before - who.health;
  };
  return { world, me, foe, bot, lost };
};

describe("le handicap", () => {
  const usual = setup().lost();

  it("change ce qu'on donne et ce qu'on reçoit", () => {
    const [given, taken] = [
      (one: Handicap) => setup(one).lost() / usual,
      (one: Handicap) => setup(undefined, one).lost() / usual,
    ];
    expect(HANDICAPS.map(given)).toEqual([1.3, 0.8, 0.6].map(near));
    expect(HANDICAPS.map(taken)).toEqual([0.6, 1.25, 1.6].map(near));
  });

  it("se cumule entre deux joueurs", () => {
    expect(setup("light", "boost").lost()).toBeCloseTo(usual * 0.8 * 0.6);
  });

  it("vaut aussi contre un bot, qui n'en a jamais", () => {
    const plain = setup();
    const heavy = setup("heavy");
    expect(heavy.bot.handicap).toBeNull();
    expect(heavy.lost(heavy.me, heavy.bot)).toBeCloseTo(
      plain.lost(plain.me, plain.bot) * 1.6,
    );
  });

  it("ne change rien aux coups qu'on se donne", () => {
    const { me, lost } = setup("heavy");
    expect(lost(me, me)).toBeCloseTo(usual);
  });

  it("n'empêche pas de mourir au premier tir quand la règle le veut", () => {
    const { foe, lost } = setup("heavy", "boost", { lethal: true });
    lost();
    expect(foe.alive).toBe(false);
  });

  it("relit ce qui est enregistré ou reçu, et ignore l'inconnu", () => {
    expect(HANDICAPS.map(readHandicap)).toEqual(HANDICAPS);
    expect(["none", 3, null, undefined, "__proto__"].map(readHandicap)).toEqual(
      [null, null, null, null, null],
    );
  });
});

const near = (value: number) => expect.closeTo(value) as number;
