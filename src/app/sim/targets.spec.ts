import { TARGET, createTarget, hitTarget, stepTarget } from "./targets";

const spot = { x: 1, y: 0, z: 2, yaw: 0 };

describe("les cibles", () => {
  it("tombe d'une balle dans la mouche, de deux ailleurs", () => {
    const a = createTarget(spot);
    expect(hitTarget(a, 50, true)).toBe(true);
    const b = createTarget(spot);
    expect(hitTarget(b, 50, false)).toBe(false);
    expect(hitTarget(b, 50, false)).toBe(true);
    expect(b.up).toBe(false);
  });

  it("se relève intacte après un moment", () => {
    const target = createTarget(spot);
    hitTarget(target, 50, true);
    for (let t = 0; t < TARGET.downTime + 0.1; t += 1 / 60) {
      stepTarget(target, 1 / 60);
    }
    expect(target).toMatchObject({ up: true, health: TARGET.health });
  });

  it("va et vient autour de sa place", () => {
    const target = createTarget({ ...spot, slide: { x: 2, z: 0, period: 4 } });
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < 240; i++) {
      stepTarget(target, 1 / 60);
      min = Math.min(min, target.x);
      max = Math.max(max, target.x);
    }
    expect(min).toBeCloseTo(-1, 2);
    expect(max).toBeCloseTo(3, 2);
    expect(target.z).toBe(2);
  });
});
