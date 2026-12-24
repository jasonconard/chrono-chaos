import { MANOR } from "./manor";
import { sightIn } from "./storm";
import { THUNDER, thunderAt, thunderOf } from "./thunder";
import { TOWN } from "./town";
import { createWorld } from "./world";

/** Les moments où un éclair commence, sur `length` secondes */
function bolts(length: number): number[] {
  const all: number[] = [];
  let last = thunderAt(0).count;
  for (let t = 0; t < length; t += 0.05) {
    const { count } = thunderAt(t);
    if (count !== last) {
      all.push(t);
      last = count;
    }
  }
  return all;
}

describe("l'orage", () => {
  it("tonne toutes les vingt à quarante secondes, jamais au même rythme", () => {
    const all = bolts(600);
    const gaps = all.slice(1).map((t, i) => t - all[i]!);
    expect(all[0]).toBeGreaterThan(10);
    expect(Math.min(...gaps)).toBeGreaterThan(THUNDER.every[0] - 0.1);
    expect(Math.max(...gaps)).toBeLessThan(THUNDER.every[1] + 0.1);
    expect(new Set(gaps.map((g) => g.toFixed(1))).size).toBeGreaterThan(6);
  });

  it("éclaire un instant, puis plus rien", () => {
    const [first] = bolts(60);
    expect(thunderAt(first! + 0.05).flash).toBeGreaterThan(0.5);
    expect(thunderAt(first! + 2).flash).toBe(0);
    expect(thunderAt(first! - 1).flash).toBe(0);
  });

  it("coupe parfois le courant, six secondes", () => {
    let dark = 0;
    const cuts: number[] = [];
    for (let t = 0; t < 600; t += 0.05) {
      const on = thunderAt(t).dark > 0.5;
      if (on && dark === 0) {
        cuts.push(t);
      }
      dark = on ? dark + 0.05 : 0;
      expect(dark).toBeLessThan(6.1);
    }
    expect(cuts.length).toBeGreaterThan(3);
    expect(cuts.length).toBeLessThan(bolts(600).length);
    expect(thunderAt(cuts[0]! + 5).dark).toBeGreaterThan(0.5);
    expect(thunderAt(cuts[0]! + 6.5).dark).toBe(0);
  });

  it("est le même chez tous, et raccourcit la vue des bots dans le noir", () => {
    const world = createWorld(MANOR, { bots: ["rosa"], seed: 1 });
    const guest = createWorld(MANOR, { bots: ["rosa"], seed: 9, mirror: true });
    const town = createWorld(TOWN, { bots: ["rosa"], seed: 1 });
    let t = 0;
    while (thunderAt(t).dark < 1 || thunderAt(t).flash > 0) {
      t += 0.1;
    }
    for (const one of [world, guest, town]) {
      one.match!.played = t;
    }
    expect(sightIn(world)).toBeCloseTo(THUNDER.sight);
    expect(sightIn(guest)).toBe(sightIn(world));
    expect(sightIn(town)).toBe(Infinity);
    expect(thunderOf(town).dark).toBe(0);
    world.match!.played = 0;
    expect(sightIn(world)).toBe(Infinity);
  });
});
