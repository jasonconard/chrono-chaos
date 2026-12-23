import { Breath } from "./breath";

const DT = 1 / 60;

const run = (breath: Breath, seconds: number, busy = false, weak = false) => {
  let at = 0;
  let low = 0;
  let high = 0;
  let turns = 0;
  let last = 0;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    const go = breath.step(DT, busy, weak);
    turns += go * last < 0 ? 1 : 0;
    last = go || last;
    at += go;
    low = Math.min(low, at);
    high = Math.max(high, at);
  }
  return { at, low, high, turns };
};

describe("respiration du viseur", () => {
  it("monte et descend doucement quand on ne fait rien", () => {
    const { low, high } = run(new Breath(), 12);
    expect(high).toBeGreaterThan(0.006);
    expect(high).toBeLessThan(0.02);
    expect(low).toBeLessThan(-0.006);
    expect(low).toBeGreaterThan(-0.02);
  });

  it("attend un instant avant de commencer", () => {
    expect(run(new Breath(), 0.4)).toMatchObject({ low: 0, high: 0 });
  });

  it("s'arrête dès qu'on agit, sans ramener le viseur", () => {
    const breath = new Breath();
    run(breath, 3);
    expect(run(breath, 2, true)).toMatchObject({ low: 0, high: 0 });
  });

  it("est plus ample et plus rapide quand on est à bout", () => {
    const calm = run(new Breath(), 12);
    const weak = run(new Breath(), 12, false, true);
    expect(weak.high).toBeGreaterThan(calm.high * 1.3);
    expect(weak.turns).toBeGreaterThan(calm.turns);
  });
});
