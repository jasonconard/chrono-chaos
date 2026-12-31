import { DEFAULTS } from "../game/settings";
import { Music } from "./music";

describe("la musique", () => {
  interface Source {
    loop: boolean;
    from: number;
    stopped: boolean;
    onended: (() => void) | null;
  }
  const made: {
    state: string;
    starts: number;
    closed: boolean;
    currentTime: number;
    sources: Source[];
  }[] = [];
  const loaded: string[] = [];
  beforeEach(() => {
    vi.useFakeTimers();
    made.length = loaded.length = 0;
    const param = () => ({ value: 0, setTargetAtTime: vi.fn() });
    class FakeContext {
      state = "running";
      starts = 0;
      closed = false;
      currentTime = 0;
      sources: Source[] = [];
      constructor() {
        made.push(this);
      }
      decodeAudioData = async () => ({ duration: 100 });
      createGain = () => ({
        ...{ gain: param(), connect: vi.fn(), disconnect: vi.fn() },
      });
      createBufferSource = () => {
        const source = {
          ...{ loop: false, from: 0, stopped: false, onended: null },
          connect: (next: unknown) => next,
          start: (_: number, from: number) => {
            this.starts++;
            source.from = from;
          },
          stop: () => (source.stopped = true),
        };
        this.sources.push(source);
        return source;
      };
      close = async () => (this.closed = true);
      resume = async () => (this.state = "running");
      suspend = async () => (this.state = "suspended");
    }
    vi.stubGlobal("AudioContext", FakeContext);
    vi.stubGlobal("fetch", async (file: string) => {
      loaded.push(file);
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const settle = () => vi.advanceTimersByTimeAsync(1000);

  it("démarre une seule fois, puis libère tout en s'arrêtant", async () => {
    const music = new Music("air.mp3");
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
    const music = new Music("air.mp3");
    music.level(DEFAULTS);
    music.play(true);
    music.play(false);
    await settle();
    expect(made[0]).toMatchObject({ starts: 0, closed: true });
  });

  it("reste en pause, même si on touche au volume, puis reprend", async () => {
    const music = new Music("air.mp3");
    music.level(DEFAULTS);
    music.play(true);
    await settle();
    music.hold(true);
    music.level({ ...DEFAULTS, music: 100 });
    music.play(true);
    expect(made[0]!.state).toBe("suspended");
    music.hold(false);
    expect(made[0]).toMatchObject({ state: "running", starts: 1 });
  });

  it("se réveille au premier appui quand le navigateur la retient", async () => {
    const music = new Music("air.mp3");
    music.level(DEFAULTS);
    music.play(true);
    await settle();
    made[0]!.state = "suspended";
    window.dispatchEvent(new Event("pointerup"));
    expect(made[0]!.state).toBe("running");
  });

  it("ne se charge pas quand son volume est à zéro", async () => {
    const music = new Music("air.mp3");
    music.level({ ...DEFAULTS, music: 0 });
    music.play(true);
    await settle();
    expect(made).toHaveLength(0);
  });

  const playing = async () => {
    const music = new Music("air.mp3");
    music.level(DEFAULTS);
    music.play(true);
    await settle();
    return { music, context: made[0]! };
  };

  it("dit où il en est, même après un tour de boucle", async () => {
    const { music, context } = await playing();
    expect(context.sources[0]!.loop).toBe(true);
    context.currentTime = 42;
    expect(music.at()).toBe(42);
    context.currentTime = 142;
    expect(music.at()).toBe(42);
  });

  it("avance là où on le demande", async () => {
    const { music, context } = await playing();
    context.currentTime = 5;
    music.seek(60);
    expect(context.sources[0]!.stopped).toBe(true);
    expect(context.sources[1]!.from).toBe(60);
    context.currentTime = 7;
    expect(music.at()).toBe(62);
  });

  it("change de morceau sans changer de moteur, depuis le début", async () => {
    const { music, context } = await playing();
    context.currentTime = 30;
    music.tune("autre.mp3");
    expect(music.at()).toBe(0);
    await settle();
    expect(loaded).toEqual(["air.mp3", "autre.mp3"]);
    expect(made).toHaveLength(1);
    expect(context.sources[0]!.stopped).toBe(true);
    expect(context.sources[1]!.from).toBe(0);
  });

  it("ne joue que le dernier demandé, si l'on en passe plusieurs", async () => {
    const { music, context } = await playing();
    music.tune("un.mp3");
    music.tune("deux.mp3");
    await settle();
    expect(context.starts).toBe(2);
  });

  it("prévient à la fin, mais pas quand on l'arrête", async () => {
    const { music, context } = await playing();
    const ended = vi.fn();
    music.ended = ended;
    music.loop(false);
    const [source] = context.sources;
    expect(source!.loop).toBe(false);
    source!.onended!();
    expect(ended).toHaveBeenCalledTimes(1);
    music.seek(3);
    expect(context.sources[1]!.loop).toBe(false);
    music.seek(4);
    expect(context.sources[1]!.onended).toBeNull();
  });

  it("reprend où il en était, après la page cachée", async () => {
    const { music, context } = await playing();
    context.currentTime = 25;
    music.play(false);
    expect(music.at()).toBe(25);
    await settle();
    music.play(true);
    await settle();
    expect(made[1]!.sources[0]!.from).toBe(25);
  });
});
