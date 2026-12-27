import { gyroTurn } from "./gyro";
import { screenAngle } from "./screen-angle";

const ANDROID = "Mozilla/5.0 (Linux; Android 16) Chrome/146";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) Safari";
/** Un iPad se présente comme un Mac */
const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari";

describe("l'orientation de l'écran, comptée depuis le portrait", () => {
  const hold = (agent: string, orientation?: object) => {
    const ipad = agent === IPAD;
    vi.stubGlobal("navigator", {
      userAgent: agent,
      platform: ipad ? "MacIntel" : "",
      maxTouchPoints: 5,
    });
    vi.stubGlobal("screen", { orientation });
  };
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("compte un iPad couché comme un iPhone couché", () => {
    // (Safari compte l'angle d'un iPad depuis le paysage)
    hold(IPAD, { type: "landscape-primary", angle: 0 });
    expect(screenAngle()).toBe(90);
    hold(IPAD, { type: "landscape-secondary", angle: 180 });
    expect(screenAngle()).toBe(270);
    hold(IPAD, { type: "portrait-primary", angle: 90 });
    expect(screenAngle()).toBe(0);
    hold(IPHONE, { type: "landscape-primary", angle: 90 });
    expect(screenAngle()).toBe(90);
    hold(IPHONE, { type: "landscape-secondary", angle: 270 });
    expect(screenAngle()).toBe(270);
  });

  it("croit l'angle des autres appareils", () => {
    hold(ANDROID, { type: "landscape-primary", angle: 0 });
    expect(screenAngle()).toBe(0);
  });

  it("se passe de screen.orientation sur un vieux Safari", () => {
    hold(IPAD);
    vi.stubGlobal("orientation", -90);
    expect(screenAngle()).toBe(270);
    vi.stubGlobal("orientation", undefined);
    expect(screenAngle()).toBe(90);
  });

  it("sur un iPad droit, gauche et droite tournent, haut et bas lèvent", () => {
    hold(IPAD, { type: "landscape-primary", angle: 0 });
    const upright = { z: 0, gx: 9.8, gy: 0, gz: 0 };
    const left = gyroTurn({ x: 0.3, y: 0, ...upright }, screenAngle());
    expect(left.yaw).toBeCloseTo(0.3);
    expect(left.pitch).toBeCloseTo(0);
    const up = gyroTurn({ x: 0, y: -0.2, ...upright }, screenAngle());
    expect(up.yaw).toBeCloseTo(0);
    expect(up.pitch).toBeCloseTo(0.2);
  });
});
