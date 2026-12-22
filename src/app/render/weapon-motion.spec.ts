import { WeaponMotion } from "./weapon-motion";

const calm = { yaw: 0, pitch: 0, speed: 0, grounded: true };
const run = (motion: WeaponMotion, seconds: number, over = {}) => {
  for (let t = 0; t < seconds; t += 1 / 144) {
    motion.update(1 / 144, { ...calm, ...over });
  }
};

describe("WeaponMotion", () => {
  it("recule au tir puis revient en place avant le suivant", () => {
    const motion = new WeaponMotion();
    motion.kick();
    run(motion, 0.03);
    expect(motion.z).toBeGreaterThan(0.01);
    expect(motion.pitch).toBeGreaterThan(0.05);
    run(motion, 0.34);
    expect(motion.z).toBeLessThan(0.004);
  });

  it("traîne derrière le regard, sans jamais partir trop loin", () => {
    const motion = new WeaponMotion();
    run(motion, 0.2, { yaw: 0.05 });
    expect(motion.x).toBeGreaterThan(0.002);
    run(motion, 1, { yaw: 3 });
    expect(motion.x).toBeLessThan(0.05);
  });

  it("balance en courant, pas à l'arrêt", () => {
    const motion = new WeaponMotion();
    run(motion, 0.5);
    expect(motion.y).toBeCloseTo(0, 6);
    let swing = 0;
    for (let i = 0; i < 100; i++) {
      run(motion, 0.01, { speed: 6.5 });
      swing = Math.max(swing, Math.abs(motion.x));
    }
    expect(swing).toBeGreaterThan(0.004);
  });
});
