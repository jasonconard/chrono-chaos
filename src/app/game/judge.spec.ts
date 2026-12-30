import { Judge } from "./judge";

const HALL = { x: -5, y: 6.8, z: 9 };
const always = (value: number) => () => value;

describe("l'écran du karaoké", () => {
  it("note un tir sur 100 : bien s'il touche quelqu'un, mal sinon", () => {
    const judge = new Judge(always(0.5));
    expect(judge.mark(HALL, true)).toBeGreaterThanOrEqual(90);
    judge.update(5);
    const missed = judge.mark(HALL, false)!;
    expect(missed).toBeGreaterThan(0);
    expect(missed).toBeLessThan(60);
  });

  it("ne dépasse jamais 100, même au plus fort du hasard", () => {
    expect(new Judge(always(0.9999)).mark(HALL, true)).toBe(100);
    expect(new Judge(always(0)).mark(HALL, false)).toBeGreaterThan(0);
  });

  it("n'écoute que la grande salle", () => {
    const judge = new Judge(always(0.5));
    expect(judge.mark({ ...HALL, y: 0 }, true)).toBeNull();
    expect(judge.mark({ ...HALL, z: -9 }, true)).toBeNull();
  });

  it("laisse le temps de lire, sauf pour une bien meilleure note", () => {
    const judge = new Judge(always(0.5));
    judge.mark(HALL, false);
    expect(judge.mark(HALL, false)).toBeNull();
    expect(judge.mark(HALL, true)).toBeGreaterThan(80);
    expect(judge.mark(HALL, false)).toBeNull();
    judge.update(5);
    expect(judge.mark(HALL, false)).not.toBeNull();
  });
});
