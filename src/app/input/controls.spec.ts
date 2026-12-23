import { Actions, Source } from "./actions";
import { Controls } from "./controls";

const source = (
  device: Source["device"],
  values: Partial<Actions>,
  active = true,
): Source => ({
  device,
  poll: (_dt, out) => {
    out.moveX += values.moveX ?? 0;
    out.moveY += values.moveY ?? 0;
    out.yaw += values.yaw ?? 0;
    out.fire ||= values.fire ?? false;
    return active;
  },
  enable: () => undefined,
  dispose: () => undefined,
});

describe("Controls", () => {
  it("additionne le regard et réunit les boutons", () => {
    const controls = new Controls([
      source("touch", { yaw: 1 }),
      source("gamepad", { yaw: 0.5, fire: true }),
    ]);
    expect(controls.read(0.1)).toMatchObject({ yaw: 1.5, fire: true });
  });

  it("borne le déplacement à 1", () => {
    const controls = new Controls([
      source("touch", { moveX: 1 }),
      source("gamepad", { moveX: 1, moveY: 1 }),
    ]);
    const { moveX, moveY } = controls.read(0.1);
    expect(Math.hypot(moveX, moveY)).toBeCloseTo(1, 6);
  });

  it("retient le dernier périphérique utilisé", () => {
    const pad = source("gamepad", {});
    const controls = new Controls([source("touch", {}, false), pad]);
    controls.read(0.1);
    expect(controls.device).toBe("gamepad");
  });

  it("règle la vitesse de visée, sauf celle du gyroscope", () => {
    const gyro = { ...source("touch", { yaw: 1 }), steady: true };
    const controls = new Controls([source("touch", { yaw: 1 }), gyro]);
    controls.aim = 2;
    expect(controls.read(0.1).yaw).toBeCloseTo(3, 6);
  });
});
