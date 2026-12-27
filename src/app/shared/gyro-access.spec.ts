import { DEFAULTS, saveSettings } from "../game/settings";
import { allowGyro, gyroAccess, wakeGyro } from "./gyro-access";

describe("l'accord du gyroscope", () => {
  const ask = vi.fn<() => Promise<string>>();
  const refused = () => Promise.reject(new Error("sans appui"));
  let stop = () => {};
  beforeEach(() => {
    ask.mockReset();
    vi.stubGlobal("DeviceMotionEvent", { requestPermission: ask });
  });
  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
    localStorage.clear();
  });
  const wake = async (gyro: number) => {
    saveSettings({ ...DEFAULTS, gyro });
    stop = wakeGyro();
    await vi.waitFor(() => expect(ask).toHaveBeenCalled());
    await new Promise((done) => setTimeout(done));
  };
  const click = () => window.dispatchEvent(new Event("click"));

  it("est acquis là où rien ne se demande", () => {
    vi.stubGlobal("DeviceMotionEvent", {});
    stop = wakeGyro();
    expect(gyroAccess()).toBe("granted");
  });

  it("se redemande au premier appui si le gyroscope était allumé", async () => {
    ask.mockImplementationOnce(refused).mockResolvedValue("granted");
    await wake(8);
    expect(gyroAccess()).toBe("ask");
    click();
    await vi.waitFor(() => expect(gyroAccess()).toBe("granted"));
    click();
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("ne demande rien à qui ne s'en sert pas", async () => {
    ask.mockImplementationOnce(refused);
    await wake(0);
    click();
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("retient un refus", async () => {
    ask.mockImplementationOnce(refused).mockResolvedValue("denied");
    await wake(0);
    expect(await allowGyro()).toBe(false);
    expect(gyroAccess()).toBe("denied");
  });
});
