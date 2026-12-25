import type { Scenery } from "./ambience";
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
    createGain: () => node({ gain: param() }),
    createStereoPanner: () => node({ pan: param() }),
    createBiquadFilter: () => node({ frequency: param(), type: "" }),
    decodeAudioData: () => Promise.resolve({}),
  };
  return { playing, context: context as unknown as AudioContext };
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
