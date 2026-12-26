import {
  isOpen,
  loadProgress,
  lockOf,
  lockedCasts,
  missing,
  nextOf,
  record,
} from "./ligue";
import { DEFAULTS, saveSettings } from "./settings";
import { Trial, findTrial, trialsOf } from "./trials";

const [first, second] = trialsOf("amateur") as [Trial, Trial];
const pass = (trial: Trial, step = 0) =>
  record(trial, { won: true, score: trial.steps[step]! });

describe("la ligue", () => {
  beforeEach(() => localStorage.clear());

  it("garde la meilleure médaille et le meilleur score", () => {
    expect(pass(first, 1)).toMatchObject({
      ...{ medal: "silver", better: true, record: false, unlocked: true },
    });
    const worse = pass(first, 0);
    expect(worse).toMatchObject({ medal: "bronze", better: false });
    expect(worse).toMatchObject({ best: first.steps[1], unlocked: false });
    expect(pass(first, 2)).toMatchObject({ medal: "gold", record: true });
    expect(loadProgress()[first.id]).toEqual({
      ...{ medal: "gold", best: first.steps[2] },
    });
  });

  it("ne retient rien d'une partie perdue", () => {
    const lost = record(first, { won: false, score: 99 });
    expect(lost).toMatchObject({ medal: null, better: false, record: false });
    expect(loadProgress()).toEqual({});
  });

  it("retient un score sans médaille quand il n'y a rien à gagner", () => {
    const visit = findTrial("visite-guidee")!;
    record(visit, { won: false, score: 12 });
    expect(record(visit, { won: false, score: 20 }).record).toBe(true);
    expect(loadProgress()[visit.id]).toEqual({ medal: null, best: 20 });
  });

  it("relit des données abîmées sans rien inventer", () => {
    const put = (value: string) => localStorage.setItem("fps-ligue", value);
    for (const bad of ["{", "null", "3", "[]", '"non"']) {
      put(bad);
      expect(loadProgress()).toEqual({});
    }
    put(
      `{"${first.id}":{"medal":"or massif","best":4},"${second.id}":{"medal":"gold"},"parti":{"medal":"gold","best":1}}`,
    );
    expect(loadProgress()).toEqual({ [first.id]: { medal: null, best: 4 } });
  });

  it("ouvre la ligue suivante à la quatrième médaille", () => {
    const [pro] = trialsOf("pro") as [Trial];
    const [a, b, c, d] = trialsOf("amateur") as [Trial, Trial, Trial, Trial];
    expect(isOpen(first)).toBe(true);
    expect(isOpen(pro)).toBe(false);
    expect(missing("pro")).toBe(4);
    [a, b, c].forEach((trial) => expect(pass(trial).opened).toBeNull());
    expect(missing("pro")).toBe(1);
    expect(pass(d).opened).toBe("pro");
    expect(isOpen(pro)).toBe(true);
    expect(isOpen(trialsOf("elite")[0]!)).toBe(false);
  });

  it("ouvre les défis d'une famille un par un", () => {
    const [one, two, three] = trialsOf("twist") as [Trial, Trial, Trial];
    expect([one, two, three].map((t) => isOpen(t))).toEqual([
      ...[true, false, false],
    ]);
    pass(one);
    expect([two, three].map((t) => isOpen(t))).toEqual([true, false]);
  });

  it("propose l'épreuve suivante, sinon une autre encore sans médaille", () => {
    expect(nextOf(first)).toBe(second);
    const all = trialsOf("amateur");
    expect(nextOf(all.at(-1)!)).toBe(first);
  });

  it("retient les récompenses jusqu'à la médaille d'argent", () => {
    expect(lockOf("cowboy")).toBeNull();
    expect(lockOf("barnabe")).toBe(first);
    expect(lockedCasts()).toContain("barnabe");
    pass(first, 0);
    expect(lockOf("barnabe")).toBe(first);
    pass(first, 1);
    expect(lockOf("barnabe")).toBeNull();
    expect(lockedCasts()).not.toContain("barnabe");
    expect(lockOf("tenue-detective")).toBe(findTrial("tournee"));
  });

  it("ouvre tout pour les essais, sans toucher aux médailles", () => {
    saveSettings({ ...DEFAULTS, debug: true, unlock: true });
    expect(lockedCasts()).toEqual([]);
    expect(isOpen(trialsOf("elite")[0]!)).toBe(true);
    expect(loadProgress()).toEqual({});
  });
});
