import { WatchTrial } from "./watch-trial";

const run = (trial: WatchTrial, time: number, wish = {}) => {
  for (let t = 0; t < time; t += 1 / 60) {
    trial.step(1 / 60, { x: 0, z: 0, low: false, ...wish });
  }
};

describe("l'essai des gardes", () => {
  const trial = new WatchTrial();
  beforeEach(() => trial.restart());

  it("commence tranquille, à l'abri des deux gardes", () => {
    run(trial, 6);
    expect(trial.guards.length).toBe(2);
    expect(trial.guards.map(({ mood }) => mood)).toEqual(["calm", "calm"]);
    expect(trial.guards.map((guard) => trial.error(guard))).toEqual([
      null,
      null,
    ]);
  });

  it("on marche dans la direction voulue, et l'on s'accroupit sans glisser", () => {
    const { z } = trial.me;
    run(trial, 0.5, { z: -1 });
    expect(trial.me.z).toBeLessThan(z - 1.5);
    run(trial, 0.5, { z: 1, low: true });
    expect(trial.me.stance.mode).toBe("crouch");
    run(trial, 0.3, { z: 1, low: true });
    expect(trial.me.stance.mode).toBe("crouch");
    run(trial, 0.3);
    expect(trial.me.stance.mode).toBe("stand");
  });

  it("un objet qui tombe attire celui qui l'entend, là où il est tombé", () => {
    const [first] = trial.guards;
    const { x, z } = first!.fighter.body;
    trial.drop(x + 6, z);
    run(trial, 0.1);
    expect(first!.mood).toBe("curious");
    const { x: ghost } = trial.ghost(first!)!;
    expect(Math.abs(ghost - x - 6)).toBeLessThan(1.5);
    expect(trial.error(first!)).toBeGreaterThan(3);
  });

  it("repéré, on est touché, mais jamais vaincu", () => {
    const [first] = trial.guards;
    const { x, z } = first!.fighter.body;
    Object.assign(trial.me, { x: x + 4, z });
    // (il se place d'abord, et vise mal : huit secondes ne suffisent pas toujours)
    run(trial, 14);
    expect(first!.mood).toBe("alert");
    expect(trial.hits).toBeGreaterThan(0);
    expect(trial.world.me.alive).toBe(true);
    trial.restart();
    expect(trial.hits).toBe(0);
    expect(first!.mood).toBe("calm");
  });
});
