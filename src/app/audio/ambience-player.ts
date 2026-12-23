import type { Block } from "../sim/room";
import { Chance, Cue, Ear, soundscape } from "./ambience";
import { AIR, AirName } from "./ambience-bank";

/** Les boucles changent de force en douceur (s) */
const GLIDE = 0.25;
/** Dix fois par seconde suffisent */
const BEAT = 0.1;
/** Force de chaque boucle, bien en dessous des pas et des tirs */
const BEDS = { wind: 0.17, insects: 0.06, piano: 0.42, crowd: 0.28 } as const;
const PASSING = 0.4;

interface Bed {
  readonly gain: GainNode;
  readonly side: StereoPannerNode;
  readonly filter: BiquadFilterNode;
}

/** L'ambiance de la ville : quatre boucles, et des bruits de passage */
export class Ambience {
  readonly loading: Promise<void>;
  private readonly chance = new Chance(Math.random);
  private readonly abort = new AbortController();
  private bank: AudioBuffer | null = null;
  private beds: Record<keyof typeof BEDS, Bed> | null = null;
  private age = 0;

  constructor(
    private readonly context: AudioContext,
    private readonly out: AudioNode,
    private readonly blocks: readonly Block[],
  ) {
    // (la partie commence sans l'attendre)
    this.loading = this.load().catch((error: unknown) => {
      if (!this.abort.signal.aborted) {
        console.warn(error);
      }
    });
  }

  update(dt: number, ear: Ear): void {
    this.age += dt;
    const { beds, context } = this;
    if (this.age < BEAT || !beds || context.state !== "running") {
      return;
    }
    const scape = soundscape(ear, this.blocks);
    const now = context.currentTime;
    beds.wind.gain.gain.setTargetAtTime(BEDS.wind * scape.wind, now, GLIDE);
    beds.insects.gain.gain.setTargetAtTime(
      ...([BEDS.insects * scape.insects, now, GLIDE] as const),
    );
    for (const name of ["piano", "crowd"] as const) {
      const { volume, pan, bright } = scape[name];
      const { gain, side, filter } = beds[name];
      gain.gain.setTargetAtTime(BEDS[name] * volume, now, GLIDE);
      side.pan.setTargetAtTime(pan, now, 0.05);
      filter.frequency.setTargetAtTime(bright, now, GLIDE);
    }
    const cue = this.chance.step(this.age, ear, scape.roof);
    this.age = 0;
    if (cue) {
      this.play(cue);
    }
  }

  play({ name, volume, pan }: Cue): void {
    const { bank, context } = this;
    if (!bank || context.state !== "running" || volume < 0.03) {
      return;
    }
    const source = context.createBufferSource();
    const gain = context.createGain();
    const side = context.createStereoPanner();
    source.buffer = bank;
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
    gain.gain.value = PASSING * volume;
    side.pan.value = pan;
    source.connect(gain).connect(side).connect(this.out);
    source.start(0, ...AIR[name]);
  }

  dispose(): void {
    this.abort.abort();
  }

  private async load(): Promise<void> {
    const { signal } = this.abort;
    const answer = await fetch("assets/sounds/ambience.mp3", { signal });
    if (!answer.ok) {
      throw new Error(`ambience.mp3 : ${answer.status}`);
    }
    const data = await answer.arrayBuffer();
    const bank = await this.context.decodeAudioData(data);
    if (signal.aborted) {
      return;
    }
    this.bank = bank;
    this.beds = {
      ...{ wind: this.loop("wind"), insects: this.loop("insects") },
      ...{ piano: this.loop("piano"), crowd: this.loop("crowd") },
    };
  }

  private loop(name: AirName): Bed {
    const { context } = this;
    const [at, length] = AIR[name];
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const side = context.createStereoPanner();
    source.buffer = this.bank;
    source.loop = true;
    source.loopStart = at;
    source.loopEnd = at + length;
    filter.type = "lowpass";
    filter.frequency.value = 9000;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(side).connect(this.out);
    source.start(0, at + Math.random() * length);
    return { gain, side, filter };
  }
}
