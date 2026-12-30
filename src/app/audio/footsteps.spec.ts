import { Footsteps, STRIDE, type Walker } from "./footsteps";

const walker = (over: Partial<Walker> = {}): Walker => ({
  ...{ x: 0, y: 0, z: 0, grounded: true, still: false, ...over },
});
/** Avance de `speed` m/s pendant `time` secondes ; rend la force de chaque pas */
function walk(steps: Footsteps, w: Walker, speed: number, time: number) {
  const heard: number[] = [];
  for (let i = 0; i < time * 60; i++) {
    w.x += speed / 60;
    const loud = steps.step(0, w, 1 / 60);
    if (loud) {
      heard.push(loud);
    }
  }
  return heard;
}

describe("le rythme des pas", () => {
  it("pose un pied par foulée, plus vite et plus fort en courant", () => {
    const slow = walk(new Footsteps(), walker(), 2, 6);
    const fast = walk(new Footsteps(), walker(), 6.5, 6);
    expect(slow.length).toBeGreaterThan(6);
    expect(fast.length).toBeGreaterThan(slow.length * 1.4);
    expect(fast[3]).toBeGreaterThan(slow[3]!);
    // (jamais plus de quatre par seconde : au-delà, c'est une mitraillette)
    expect(fast.length).toBeLessThan(6 * 4);
  });

  it("se tait à l'arrêt, accroupi ou en l'air", () => {
    expect(walk(new Footsteps(), walker(), 0, 3)).toEqual([]);
    expect(walk(new Footsteps(), walker({ still: true }), 3, 3)).toEqual([]);
    expect(walk(new Footsteps(), walker({ grounded: false }), 6, 3)).toEqual(
      [],
    );
  });

  it("claque en retombant d'un saut, pas en descendant une marche", () => {
    const steps = new Footsteps();
    const w = walker();
    const air = (time: number) => {
      w.grounded = false;
      for (let t = 0; t < time; t += 1 / 60) {
        steps.step(0, w, 1 / 60);
      }
      w.grounded = true;
      return steps.step(0, w, 1 / 60);
    };
    steps.step(0, w, 1 / 60);
    expect(air(0.05)).toBe(0);
    expect(air(0.6)).toBeGreaterThan(0.9);
  });

  it("ne prend pas une téléportation pour une foulée", () => {
    const steps = new Footsteps();
    const w = walker();
    steps.step(0, w, 1 / 60);
    w.x = 40;
    expect(steps.step(0, w, 1 / 60)).toBe(0);
  });

  it("compte chacun à part", () => {
    const steps = new Footsteps();
    const [a, b] = [walker(), walker()];
    let heard = 0;
    for (let i = 0; i < 30; i++) {
      a.x += (STRIDE.short * 0.6) / 30;
      b.x += (STRIDE.short * 0.6) / 30;
      heard += steps.step(0, a, 1 / 60) + steps.step(1, b, 1 / 60);
    }
    expect(heard).toBe(0);
  });
});
