import { Sway } from "./sway";

/** Le plus loin qu'il va, et le temps avant de s'arrêter (s) */
function run(sway: Sway, goal: number, dt = 1 / 60) {
  let [most, time] = [-Infinity, 0];
  while (sway.step(dt, goal) && time < 10) {
    most = Math.max(most, sway.x);
    time += dt;
  }
  return { most, time };
}

describe("ce qui bascule", () => {
  it("arrive où il doit, puis ne bouge plus du tout", () => {
    const sway = new Sway(0, 300, 20);
    const { time } = run(sway, 1);
    expect(sway.x).toBe(1);
    expect(time).toBeGreaterThan(0.1);
    expect(time).toBeLessThan(1);
    expect(sway.step(1 / 60, 1)).toBe(false);
  });

  it("dépasse un peu s'il est peu freiné, pas du tout s'il l'est assez", () => {
    expect(run(new Sway(0, 300, 9), 1).most).toBeGreaterThan(1.1);
    expect(run(new Sway(0, 300, 40), 1).most).toBeLessThan(1.001);
  });

  it("fait pareil à 30 et à 144 images par seconde", () => {
    const [slow, fast] = [new Sway(0, 300, 9), new Sway(0, 300, 9)];
    for (let k = 0; k < 6; k++) {
      slow.step(1 / 30, 1);
    }
    for (let k = 0; k < 29; k++) {
      fast.step(0.2 / 29, 1);
    }
    expect(slow.x).toBeCloseTo(fast.x, 1);
  });

  it("tient bon après un gel de l'écran", () => {
    const sway = new Sway(0, 400, 10);
    sway.step(5, 1);
    expect(Math.abs(sway.x)).toBeLessThan(2);
  });

  it("repart quand on le pousse, et revient", () => {
    const sway = new Sway(0, 300, 14);
    sway.push(15);
    const { most } = run(sway, 0);
    expect(most).toBeGreaterThan(0.4);
    expect(sway.x).toBe(0);
  });
});
