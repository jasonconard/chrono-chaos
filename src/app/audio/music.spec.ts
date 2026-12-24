import { DEFAULTS } from "../game/settings";
import { Music } from "./music";

describe("la musique", () => {
  const made: { state: string; starts: number; closed: boolean }[] = [];
  beforeEach(() => {
    vi.useFakeTimers();
    made.length = 0;
    const param = () => ({ value: 0, setTargetAtTime: vi.fn() });
    class FakeContext {
      state = "running";
      starts = 0;
      closed = false;
      currentTime = 0;
      constructor() {
        made.push(this);
      }
      decodeAudioData = async () => ({});
      createGain = () => ({ gain: param(), connect: vi.fn() });
      createBufferSource = () => ({
        connect: (next: unknown) => next,
        start: () => this.starts++,
      });
      close = async () => (this.closed = true);
      resume = async () => (this.state = "running");
    }
    vi.stubGlobal("AudioContext", FakeContext);
    vi.stubGlobal("fetch", async () => ({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(0),
    }));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const settle = () => vi.advanceTimersByTimeAsync(1000);

  it("démarre une seule fois, puis libère tout en s'arrêtant", async () => {
    const music = new Music();
    music.level(DEFAULTS);
    music.play(true);
    music.play(true);
    await settle();
    music.play(true);
    expect(made).toHaveLength(1);
    expect(made[0]!.starts).toBe(1);
    music.play(false);
    await settle();
    expect(made[0]!.closed).toBe(true);
  });

  it("ne se lance pas si on est parti pendant le chargement", async () => {
    const music = new Music();
    music.level(DEFAULTS);
    music.play(true);
    music.play(false);
    await settle();
    expect(made[0]).toMatchObject({ starts: 0, closed: true });
  });

  it("ne se charge pas quand son volume est à zéro", async () => {
    const music = new Music();
    music.level({ ...DEFAULTS, music: 0 });
    music.play(true);
    await settle();
    expect(made).toHaveLength(0);
  });
});
