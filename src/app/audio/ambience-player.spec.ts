import type { Scenery } from "./ambience";
import { CALM } from "../render/omen";
import { Ambience } from "./ambience-player";

const ear = { x: 0, y: 1.6, z: 0, yaw: 0 };
const PIANO: Scenery = {
  hums: [{ name: "piano", reach: 9, from: [{ x: 1, y: 1.2, z: 0 }] }],
  sounds: [],
  rain: true,
};

/** Un appareil qui note ce qui tourne encore */
function device() {
  const playing = new Set<object>();
  const gains: { value: number }[] = [];
  const param = () => ({
    value: 0,
    setTargetAtTime(to: number) {
      this.value = to;
    },
  });
  const node = (more: object) => {
    const one = { connect: (next: object) => next, ...more };
    return one;
  };
  const context = {
    ...{ state: "running", currentTime: 0, sampleRate: 100 },
    createBuffer: () => ({ getChannelData: () => new Float32Array(300) }),
    createBufferSource: () => {
      const source = node({
        ...{ playbackRate: param(), loop: false, buffer: null },
        start: () => playing.add(source),
        stop: () => playing.delete(source),
      });
      return source;
    },
    createGain: () => {
      const gain = param();
      gains.push(gain);
      return node({ gain });
    },
    createStereoPanner: () => node({ pan: param() }),
    createBiquadFilter: () => node({ frequency: param(), type: "" }),
    decodeAudioData: () => Promise.resolve({}),
  };
  return { playing, gains, context: context as unknown as AudioContext };
}

describe("les boucles d'une ambiance", () => {
  const open = () => {
    const { playing, context } = device();
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("")));
    const air = new Ambience(context, {} as AudioNode, [], PIANO);
    return { playing, air };
  };
  afterEach(() => vi.unstubAllGlobals());

  it("se taisent quand on la quitte : le piano supprimé ne joue plus", async () => {
    const { playing, air } = open();
    await air.loading;
    air.update(1, ear);
    // (le vent, le piano et la pluie)
    expect(playing.size).toBe(3);
    air.dispose();
    expect(playing.size).toBe(0);
  });

  it("ne commencent pas si on l'a quittée avant leur arrivée", async () => {
    const { playing, air } = open();
    air.dispose();
    await air.loading;
    expect(playing.size).toBe(0);
  });
});

describe("une rue que la Horde fait basculer", () => {
  const STREET: Scenery = {
    hums: [{ name: "crowd", reach: 9, from: [{ x: 1, y: 1.2, z: 0 }] }],
    sounds: [],
    haunts: [{ name: "flute", loud: 1, every: [1, 2] }],
  };
  const open = async () => {
    const { playing, gains, context } = device();
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("")));
    const air = new Ambience(context, {} as AudioNode, [], STREET);
    await air.loading;
    const wait = (seconds: number) => {
      for (let t = 0; t < seconds; t += 0.25) {
        air.update(0.25, ear);
      }
    };
    return { playing, gains, air, wait };
  };
  afterEach(() => vi.unstubAllGlobals());

  it("garde sa foule et rien d'autre tant qu'elle est calme", async () => {
    const { playing, gains, wait } = await open();
    wait(20);
    // (le vent, la foule, et la nappe, muette)
    expect(playing.size).toBe(3);
    const [, crowd, murk] = gains;
    expect(crowd!.value).toBeGreaterThan(0.05);
    expect(murk!.value).toBe(0);
  });

  it("se vide dans le noir : la foule s'éteint, la nappe monte, une flûte joue", async () => {
    const { playing, gains, air, wait } = await open();
    wait(1);
    const [wind, crowd, murk] = gains.map(({ value }) => value);
    air.haunt({ ...CALM, dark: 0.9, mist: 0.85 });
    wait(20);
    expect(gains[0]!.value).toBeGreaterThan(wind!);
    expect(gains[1]!.value).toBeLessThan(crowd! * 0.3);
    expect(gains[2]!.value).toBeGreaterThan(murk!);
    expect(playing.size).toBeGreaterThan(3);
  });
});
