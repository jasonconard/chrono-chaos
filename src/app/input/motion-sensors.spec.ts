import { createMotionSensor } from "./motion-sensors";

/** Une mesure du navigateur, téléphone à plat, à la manière d'Android */
const measure = () =>
  Object.assign(new Event("devicemotion"), {
    rotationRate: { alpha: 0, beta: 0, gamma: 90 },
    accelerationIncludingGravity: { x: 0, y: 0, z: 9.8 },
  });

describe("le capteur du navigateur", () => {
  const ask = vi.fn<() => Promise<string>>();
  const setup = (agent: string) => {
    vi.stubGlobal("DeviceMotionEvent", { requestPermission: ask });
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(agent);
    return createMotionSensor();
  };
  beforeEach(() => ask.mockReset().mockResolvedValue("granted"));
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("garde la gravité d'Android, même si Chrome sait demander l'accord", () => {
    const sensor = setup("Mozilla/5.0 (Linux; Android 16) Chrome/146");
    sensor.start();
    window.dispatchEvent(measure());
    expect(sensor.read().gz).toBeCloseTo(9.8);
    sensor.stop();
  });

  it("retourne celle de l'iPhone", () => {
    const sensor = setup("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) Safari");
    sensor.start();
    window.dispatchEvent(measure());
    expect(sensor.read().gz).toBeCloseTo(-9.8);
    sensor.stop();
  });

  it("redemande l'accord au premier appui s'il est perdu", async () => {
    ask.mockRejectedValueOnce(new Error("sans appui"));
    const sensor = setup("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) Safari");
    sensor.start();
    await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    window.dispatchEvent(new Event("click"));
    window.dispatchEvent(new Event("click"));
    expect(ask).toHaveBeenCalledTimes(2);
    sensor.stop();
  });
});
