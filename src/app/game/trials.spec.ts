import { ARENAS } from "../sim/arenas";
import { DEFAULT_SET, WEAPONS } from "../sim/armory";
import { STEP } from "../sim/fixed-loop";
import { command, createWorld, stepWorld } from "../sim/world";
import type { Loadout } from "./loadout";
import { trialOf } from "./solo";
import { CASTS, WATCHMEN } from "../sim/cast";
import { UNDEAD } from "../sim/cast";
import { ERAS } from "./eras";
import { MAPS, HORDE_MAPS, mostBots } from "../sim/maps";
import { judge, outcomeOf, reaches } from "./medals";
import { FAMILIES, HEIST, TRIALS, isLeague, trialsOf } from "./trials";

const loadout: Loadout = {
  ...{ cast: "rosa", set: DEFAULT_SET, map: "town" },
  ...{ made: null, troop: null, mine: null, invented: false },
};

describe("la liste des épreuves", () => {
  it("donne sept ou huit matchs par ligue, cinq défis par famille, et une infiltration", () => {
    const count = { amateur: 7, pro: 8, elite: 8 };
    for (const family of FAMILIES) {
      expect(trialsOf(family)).toHaveLength(
        isLeague(family)
          ? count[family as keyof typeof count]
          : family === "stealth"
            ? 1
            : 5,
      );
    }
    expect(new Set(TRIALS.map(({ id }) => id)).size).toBe(TRIALS.length);
    expect(new Set(TRIALS.map(({ name }) => name)).size).toBe(TRIALS.length);
  });

  it.each(TRIALS.map((trial) => [trial.id, trial] as const))(
    "%s : une carte, des armes et des adversaires qui existent",
    (_, { map, rules, set, foes = [], mates = [], line }) => {
      expect(MAPS[map]).toBeDefined();
      expect(rules.bots).toBeLessThanOrEqual(mostBots(map));
      expect(rules.mode !== "horde" || HORDE_MAPS.includes(map)).toBe(true);
      expect(set.length).toBeGreaterThan(0);
      for (const id of set) {
        expect(WEAPONS.map((def) => def.id)).toContain(id);
      }
      for (const id of [...foes, ...mates]) {
        expect(CASTS).toContain(id);
      }
      expect(line).not.toMatch(/(?<!\p{L})(tu|te|ton|ta|tes|toi)(?!\p{L})/iu);
    },
  );

  it.each(TRIALS.map((trial) => [trial.id, trial] as const))(
    "%s : bronze, puis argent, puis or, de plus en plus dur",
    (_, trial) => {
      const { measure, steps } = trial;
      for (let i = 1; i < steps.length; i++) {
        expect(steps[i]).not.toBe(steps[i - 1]);
        expect(reaches(measure, steps[i]!, steps[i - 1]!)).toBe(true);
      }
      expect(steps.map((score) => judge(trial, { won: true, score }))).toEqual([
        "bronze",
        "silver",
        "gold",
        "platinum",
      ]);
    },
  );

  it.each(TRIALS.map((trial) => [trial.id, trial] as const))(
    "%s : arrive à son terme, avec un score à juger",
    (_, trial) => {
      const options = trialOf(trial, loadout, 5);
      const world = createWorld(ARENAS[trial.map], options);
      const { me, match, rules, fighters } = world;
      const step = (seconds: number) => {
        for (let t = 0; t < seconds && !match!.over; t += STEP) {
          stepWorld(world, command(), STEP, () => undefined);
        }
      };
      step(4);
      expect(match!.over).toBe(false);
      // Le temps passe d'un coup ; une horde s'arrête quand on n'a plus de vies, un
      // compte à rebours quand les chronos des autres sont à zéro
      const { mode } = rules;
      // (ni l'infiltration, qui prend le temps qu'on veut)
      const own = mode === "horde" || mode === "countdown" || trial === HEIST;
      expect(match!.left < Infinity || own).toBe(true);
      match!.left = Math.min(match!.left, 0.5);
      if (mode === "countdown") {
        fighters.forEach((one) => (one.clock = one === me ? 9 : 0.5));
      }
      if (mode === "horde") {
        Object.assign(me, { alive: false, deaths: rules.lives });
      }
      step(2);
      expect(match!.over).toBe(true);
      const { score } = outcomeOf(world, trial.measure);
      expect(Number.isFinite(score)).toBe(true);
    },
  );

  it("donne quarante-quatre récompenses : 27 personnages et 17 pièces", () => {
    expect(TRIALS).toHaveLength(44);
    const casts = TRIALS.filter(({ reward }) => "cast" in reward);
    expect([casts.length, 44 - casts.length]).toEqual([27, 17]);
  });

  it("pose chaque défi sur sa carte, en vrai", () => {
    for (const trial of TRIALS.filter((one) => one.drill && one !== HEIST)) {
      const options = trialOf(trial, loadout, 3);
      const { drill, match, fighters, me } = createWorld(
        ...([ARENAS[trial.map], options] as const),
      );
      expect(drill?.plan.kind).toBe(trial.family);
      expect([fighters.length, match?.left]).toEqual([1, trial.rules.time]);
      expect(me.weapon.def.id).toBe(trial.set[0]);
    }
  });

  it("met la sécurité de l'hôtel à son poste, le chef au coffre, et le donne à gagner", () => {
    const { fighters, me, watch } = createWorld(
      ...([ARENAS[HEIST.map], trialOf(HEIST, loadout, 5)] as const),
    );
    const guards = fighters.filter((one) => one !== me);
    expect(guards.map(({ cast }) => cast)).toEqual(HEIST.lineup);
    expect(new Set(HEIST.lineup)).toEqual(new Set(WATCHMEN));
    expect(watch!.guards.at(-1)!.fighter.cast).toBe("ronfle");
    expect(HEIST.reward).toEqual({ cast: "ronfle" });
    expect(CASTS).toEqual(expect.arrayContaining([...WATCHMEN]));
  });

  it("donne des récompenses toutes différentes", () => {
    const ids = TRIALS.map(({ reward }) =>
      "cast" in reward ? reward.cast : reward.piece,
    );
    expect(new Set(ids).size).toBe(ids.length);
    const shown = ERAS.flatMap(({ cast }) => cast);
    for (const { reward } of TRIALS) {
      if ("cast" in reward) {
        expect(shown).toContain(reward.cast);
        expect(Object.keys(UNDEAD)).not.toContain(reward.cast);
        expect(reward.cast).not.toBe("cowboy");
      }
    }
  });
});
