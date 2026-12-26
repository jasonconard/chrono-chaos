import { gyroTurn } from "./gyro";
import { SteadyMotion } from "./web-motion";

const FLAT = [0, 0, 9.8] as const;

describe("le gyroscope du navigateur", () => {
  it("donne sa part de rotation à chaque image, même sans mesure neuve", () => {
    const motion = new SteadyMotion();
    motion.reset(0);
    const parts: number[] = [];
    // 60 mesures par seconde, 144 images
    for (let image = 1, next = 0; image <= 144; image++) {
      const now = image / 144;
      for (; next <= now; next += 1 / 60) {
        motion.feed([0, 0, 1], FLAT, next);
      }
      parts.push(motion.read(now).z);
    }
    expect(parts.reduce((sum, part) => sum + part, 0)).toBeCloseTo(1, 1);
    expect(Math.min(...parts)).toBeCloseTo(1 / 144, 5);
    expect(Math.max(...parts)).toBeCloseTo(1 / 144, 5);
  });

  it("s'arrête quand les mesures cessent", () => {
    const motion = new SteadyMotion();
    motion.reset(0);
    motion.feed([1, 0, 0], FLAT, 0);
    expect(motion.read(1).x).toBeCloseTo(0.05);
    expect(motion.read(2).x).toBe(0);
  });

  it("garde sa verticale malgré une secousse", () => {
    const motion = new SteadyMotion();
    motion.reset(0);
    motion.feed([0, 0, 0], FLAT, 0);
    motion.feed([0, 0, 0], [12, 0, 9.8], 1 / 60);
    const { gx, gz } = motion.read(1 / 60);
    expect(Math.atan2(gx, gz)).toBeLessThan(0.06);
  });

  it("tourne la verticale avec le téléphone, sans attendre l'accéléromètre", () => {
    const motion = new SteadyMotion();
    motion.reset(0);
    motion.feed([0, 0, 0], FLAT, 0);
    // Un quart de tour autour de la droite du téléphone : il se dresse
    const steps = 30;
    for (let i = 1; i <= steps; i++) {
      motion.feed([(Math.PI / 2) * 2, 0, 0], null, i / 60);
    }
    const { gy, gz } = motion.read(steps / 60);
    expect(gy).toBeGreaterThan(9);
    expect(Math.abs(gz)).toBeLessThan(1);
  });

  it("tourne du même côté que le téléphone, tenu couché dans les mains", () => {
    const motion = new SteadyMotion();
    motion.reset(0);
    // Paysage, incliné à 45° : tourner à gauche autour de la verticale réelle
    const tilt = Math.SQRT1_2;
    motion.feed([tilt, 0, tilt], [9.8 * tilt, 0, 9.8 * tilt], 0);
    const { yaw, pitch } = gyroTurn(motion.read(0.01), 90);
    expect(yaw).toBeCloseTo(0.01);
    expect(pitch).toBeCloseTo(0);
  });
});
