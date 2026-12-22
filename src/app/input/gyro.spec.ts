import { emptyActions } from "./actions";
import { GyroSource, Motion, MotionSensor, gyroTurn } from "./gyro";

const motion = (values: Partial<Motion>): Motion => ({
  ...{ x: 0, y: 0, z: 0, gx: 0, gy: 0, gz: 0 },
  ...values,
});
/** Tenu droit, à l'horizontale, haut du téléphone à gauche : le haut est l'axe x */
const upright = { gx: 9.8 };

describe("gyroTurn", () => {
  it("lève les yeux quand le haut de l'écran revient vers le joueur", () => {
    const { yaw, pitch } = gyroTurn(motion({ y: -0.2, ...upright }), 90);
    expect(pitch).toBeCloseTo(0.2);
    expect(yaw).toBeCloseTo(0);
  });

  it("tourne à gauche quand le téléphone tourne à gauche", () => {
    expect(gyroTurn(motion({ x: 0.3, ...upright }), 90).yaw).toBeCloseTo(0.3);
  });

  it("garde les mêmes sens avec le téléphone retourné", () => {
    const turn = gyroTurn(motion({ x: -0.3, y: 0.2, gx: -9.8 }), 270);
    expect(turn.yaw).toBeCloseTo(0.3);
    expect(turn.pitch).toBeCloseTo(0.2);
  });

  it("suit la verticale quand le téléphone est à plat", () => {
    expect(gyroTurn(motion({ z: 0.3, gz: 9.8 }), 90).yaw).toBeCloseTo(0.3);
  });

  it("ignore l'écran qu'on penche comme un volant", () => {
    const { yaw, pitch } = gyroTurn(motion({ z: 0.3, ...upright }), 90);
    expect(yaw).toBeCloseTo(0);
    expect(pitch).toBeCloseTo(0);
  });

  it("se règle sur l'écran quand le joueur est allongé sur le côté", () => {
    expect(gyroTurn(motion({ x: 0.3, gy: 9.8 }), 90).yaw).toBeCloseTo(0.3);
  });
});

class FakeSensor implements MotionSensor {
  running = false;
  next = motion({ x: 0.1, ...upright });
  start() {
    this.running = true;
  }
  stop() {
    this.running = false;
  }
  read() {
    return this.next;
  }
}

describe("GyroSource", () => {
  const setup = () => {
    const sensor = new FakeSensor();
    return { sensor, gyro: new GyroSource(sensor, () => 90) };
  };

  it("laisse le capteur éteint sans réglage", () => {
    const { sensor, gyro } = setup();
    gyro.enable(true);
    expect(sensor.running).toBe(false);
  });

  it("multiplie la rotation par le réglage, sans changer de périphérique", () => {
    const { gyro } = setup();
    gyro.setGain(2);
    gyro.enable(true);
    const out = emptyActions();
    expect(gyro.poll(0.01, out)).toBe(false);
    expect(out.yaw).toBeCloseTo(0.2);
  });

  it("éteint le capteur en pause et ne tourne plus", () => {
    const { sensor, gyro } = setup();
    gyro.setGain(1);
    gyro.enable(true);
    expect(sensor.running).toBe(true);
    gyro.enable(false);
    expect(sensor.running).toBe(false);
    const out = emptyActions();
    gyro.poll(0.01, out);
    expect(out.yaw).toBe(0);
  });
});
