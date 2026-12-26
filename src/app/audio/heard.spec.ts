import { heardFrom } from "./heard";

const ear = { x: 0, y: 0, z: 0, yaw: 0 };

describe("un son dans l'espace", () => {
  it("faiblit au loin", () => {
    expect(heardFrom(ear, { x: 0, z: 0 }).volume).toBe(1);
    expect(heardFrom(ear, { x: 0, z: -7 }).volume).toBeCloseTo(0.5);
    expect(heardFrom(ear, { x: 0, z: -7 }, 3.5).volume).toBeCloseTo(0.2);
  });

  it("vient de la droite ou de la gauche, selon où l'on regarde", () => {
    expect(heardFrom(ear, { x: 5, z: 0 }).pan).toBeGreaterThan(0.5);
    expect(heardFrom(ear, { x: -5, z: 0 }).pan).toBeLessThan(-0.5);
    // (yaw 0 regarde vers -z ; tourné d'un demi-tour, tout s'inverse)
    const back = { ...ear, yaw: Math.PI };
    expect(heardFrom(back, { x: 5, z: 0 }).pan).toBeLessThan(-0.5);
  });

  it("à un autre étage, s'entend moins", () => {
    const here = heardFrom(ear, { x: 1, y: 0, z: 0 }).volume;
    const above = heardFrom(ear, { x: 1, y: 3.8, z: 0 }).volume;
    expect(above).toBeLessThan(here * 0.6);
  });
});
