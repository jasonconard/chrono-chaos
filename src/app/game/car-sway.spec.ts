import { CarSway } from "./car-sway";

const play = (sway: CarSway, seconds: number) => {
  let [lift, pitch, roll] = [0, 0, 0];
  for (let i = 0; i < seconds * 60; i++) {
    sway.update(1 / 60);
    expect(sway.lift).toBeGreaterThanOrEqual(0);
    lift = Math.max(lift, sway.lift);
    pitch = Math.max(pitch, Math.abs(sway.pitch));
    roll = Math.max(roll, Math.abs(sway.roll));
  }
  return { lift, pitch, roll };
};

describe("une voiture qu'on secoue", () => {
  it("ne bouge pas toute seule", () => {
    expect(play(new CarSway(), 2)).toEqual({ lift: 0, pitch: 0, roll: 0 });
  });

  it("penche à l'opposé du coup, puis se calme", () => {
    const sway = new CarSway();
    sway.nudge(0, 1, 1);
    sway.update(1 / 60);
    // (touchée à sa droite, z+ : elle se soulève de ce côté)
    expect(sway.roll).toBeLessThan(0);
    const { roll, pitch } = play(sway, 1);
    expect(roll).toBeGreaterThan(0.015);
    expect(roll).toBeLessThan(0.06);
    expect(pitch).toBe(0);
    expect(play(sway, 2).roll).toBeLessThan(0.01);
    expect(play(sway, 1)).toEqual({ lift: 0, pitch: 0, roll: 0 });
  });

  it("une rafale ne la renverse pas", () => {
    const sway = new CarSway();
    for (let i = 0; i < 60; i++) {
      sway.nudge(1, 1, 1.6);
      const { pitch, roll } = play(sway, 0.05);
      expect(Math.max(pitch, roll)).toBeLessThan(0.09);
    }
  });

  it("saute en explosant, bien plus fort, le nez en l'air, et retombe", () => {
    const sway = new CarSway();
    sway.leap(0.5);
    sway.update(1 / 60);
    expect(sway.pitch).toBeGreaterThan(0);
    const { lift, pitch } = play(sway, 1);
    expect(lift).toBeGreaterThan(0.35);
    expect(lift).toBeLessThan(1);
    expect(pitch).toBeGreaterThan(0.12);
    play(sway, 2);
    expect(play(sway, 0.5)).toEqual({ lift: 0, pitch: 0, roll: 0 });
  });
});
