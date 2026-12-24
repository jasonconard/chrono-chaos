import type { Block } from "../sim/room";
import { Chance, Cue, Ear, Scenery, soundscape } from "./ambience";
import { AIR, LoopName } from "./ambience-bank";

/** Les boucles changent de force en douceur (s) */
const GLIDE = 0.25;
/** Dix fois par seconde suffisent */
const BEAT = 0.1;
/** Force de chaque boucle, bien en dessous des pas et des tirs */
const BEDS: Record<LoopName, number> = {
  ...{ wind: 0.17, piano: 0.42, crowd: 0.19 },
  ...{ fire: 0.16, brew: 0.2 },
};
const PASSING = 0.4;

interface Bed {
  readonly gain: GainNode;
  readonly side: StereoPannerNode;
  readonly filter: BiquadFilterNode;
}

/** L'ambiance d'une arène : des boucles, et des bruits de passage */
export class Ambience {
  readonly loading: Promise<void>;
  private readonly chance: Chance;
  private readonly abort = new AbortController();
  private bank: AudioBuffer | null = null;
  private beds: ReadonlyMap<LoopName, Bed> | null = null;
  private age = 0;
  /** Le vent forcit pendant une tempête (1 : comme d'habitude) */
  swell = 1;

  constructor(
    private readonly context: AudioContext,
    private readonly out: AudioNode,
    private readonly blocks: readonly Block[],
    private readonly scenery: Scenery,
  ) {
    this.chance = new Chance(Math.random, scenery.sounds);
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
    const scape = soundscape(ear, this.blocks, this.scenery);
    const now = context.currentTime;
    for (const [name, { gain, side, filter }] of beds) {
      const heard = scape.beds[name];
      if (!heard) {
        gain.gain.setTargetAtTime(
          BEDS[name] * scape.wind * this.swell,
          now,
          GLIDE,
        );
        continue;
      }
      const { volume, pan, bright } = heard;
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
    const names: LoopName[] = ["wind"];
    names.push(...this.scenery.hums.map(({ name }) => name));
    this.beds = new Map(names.map((name) => [name, this.loop(name)]));
  }

  private loop(name: LoopName): Bed {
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
