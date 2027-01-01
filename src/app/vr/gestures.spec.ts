import { PAIR } from "../sim/weapon";
import { Swing, stretchOf, turnOf } from "./gestures";

const DT = 1 / 72;

describe("les gestes au casque", () => {
  it("un vrai coup frappe une fois, puis attend la fin du geste", () => {
    const swing = new Swing();
    let x = 0;
    const move = (speed: number, frames: number) => {
      let hits = 0;
      for (let i = 0; i < frames; i++) {
        x += speed * DT;
        hits += swing.step(DT, { x, y: 1, z: 0 }, 0.8) ? 1 : 0;
      }
      return hits;
    };
    expect(move(1, 40)).toBe(0);
    expect(move(6, 20)).toBe(1);
    expect(move(0.2, 20)).toBe(0);
    expect(move(-6, 20)).toBe(1);
  });

  it("une manette qui se recale ne frappe pas", () => {
    const swing = new Swing();
    swing.step(DT, { x: 0, y: 1, z: 0 }, 0);
    expect(swing.step(DT, { x: 2, y: 1, z: 0 }, 0)).toBe(false);
  });

  it("la corde suit l'écart des mains", () => {
    expect(stretchOf("bow", 0.05)).toBe(0);
    expect(stretchOf("bow", 0.33)).toBeCloseTo(0.5);
    expect(stretchOf("bow", 0.9)).toBe(1);
    expect(stretchOf("sling", 0.36)).toBe(1);
  });

  it("chaque gâchette a son pistolet ; les deux tenues, ils alternent", () => {
    const weapon = { def: PAIR, ammo: 12 };
    expect(turnOf(true, false, weapon)).toBe("L");
    expect(turnOf(false, true, weapon)).toBe("R");
    expect(turnOf(true, true, weapon)).toBe("R");
    expect(turnOf(true, true, { ...weapon, ammo: 11 })).toBe("L");
  });
});
