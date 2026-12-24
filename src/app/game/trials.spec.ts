import { WEAPONS } from "../sim/armory";
import { CASTS } from "../sim/cast";
import { UNDEAD } from "../sim/cast";
import { ERAS } from "./eras";
import { MAPS, HORDE_MAPS, mostBots } from "../sim/maps";
import { judge, reaches } from "./medals";
import { FAMILIES, TRIALS, isLeague, trialsOf } from "./trials";

describe("la liste des épreuves", () => {
  it("donne six matchs par ligue et quatre défis par famille", () => {
    for (const family of FAMILIES) {
      expect(trialsOf(family)).toHaveLength(isLeague(family) ? 6 : 4);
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
