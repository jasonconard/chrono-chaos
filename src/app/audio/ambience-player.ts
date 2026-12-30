import type { Block } from "../sim/room";
import { Chance, Cue, Ear, Scenery, soundscape } from "./ambience";
import { CALM, type Omen } from "../render/omen";
import { AIR, LoopName } from "./ambience-bank";

/** Les boucles changent de force en douceur (s) */
const GLIDE = 0.25;
/** Dix fois par seconde suffisent */
const BEAT = 0.1;
/** Force de chaque boucle, bien en dessous des pas et des tirs */
const BEDS: Record<LoopName, number> = {
  ...{ wind: 0.17, piano: 0.42, crowd: 0.19 },
  ...{ fire: 0.16, brew: 0.2, fans: 0.09 },
  ...{ arcade: 0.2, karaoke: 0.26, neon: 0.05, murk: 0.2 },
};
/** Ce que la nuit fait taire : les gens et leurs machines */
const LIVELY: ReadonlySet<LoopName> = new Set(["crowd", "arcade", "karaoke"]);
/** À partir de là, on entend passer autre chose */
const EERIE = 0.3;
const PASSING = 0.4;
/** En la quittant, elle s'éteint sans claquer (s) */
const FADE = 0.15;
/** La pluie, discrète : on doit entendre les pas */
const RAIN = 0.15;
/** Sa boucle (s), et combien de gouttes s'y détachent */
const [SPELL, PATTER] = [3, 520];

interface Bed {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly side: StereoPannerNode;
  readonly filter: BiquadFilterNode;
}

/** L'ambiance d'une arène : des boucles, et des bruits de passage */
export class Ambience {
  readonly loading: Promise<void>;
  private readonly chance: Chance;
  private readonly ghosts: Chance | null;
  private readonly abort = new AbortController();
  private bank: AudioBuffer | null = null;
  private beds: ReadonlyMap<LoopName, Bed> | null = null;
  private rain: Bed | null = null;
  private age = 0;
  /** Le vent forcit pendant une tempête (1 : comme d'habitude) */
  swell = 1;
  private omen = CALM;

  constructor(
    private readonly context: AudioContext,
    private readonly out: AudioNode,
    private readonly blocks: readonly Block[],
    private readonly scenery: Scenery,
  ) {
    this.chance = new Chance(Math.random, scenery.sounds);
    this.ghosts = scenery.haunts
      ? new Chance(Math.random, scenery.haunts)
      : null;
    // (la partie commence sans l'attendre)
    this.loading = this.load().catch((error: unknown) => {
      if (!this.abort.signal.aborted) {
        console.warn(error);
      }
    });
  }

  /** Le quartier bascule : la foule se tait, le vent et une nappe montent */
  haunt(omen: Omen): void {
    this.omen = omen;
  }

  update(dt: number, ear: Ear): void {
    this.age += dt;
    const { beds, context } = this;
    if (this.age < BEAT || !beds || context.state !== "running") {
      return;
    }
    const scape = soundscape(ear, this.blocks, this.scenery);
    const now = context.currentTime;
    const { dark, flicker, mist } = this.omen;
    for (const [name, { gain, side, filter }] of beds) {
      if (name === "murk") {
        gain.gain.setTargetAtTime(BEDS.murk * mist * mist, now, 1);
        continue;
      }
      const heard = scape.beds[name];
      if (!heard) {
        gain.gain.setTargetAtTime(
          BEDS[name] * scape.wind * this.swell * (1 + mist * 0.8),
          now,
          GLIDE,
        );
        continue;
      }
      const { volume, pan, bright } = heard;
      const part = LIVELY.has(name)
        ? 1 - Math.min(1, dark * 1.1)
        : name === "neon"
          ? 1 + flicker * 2
          : 1;
      gain.gain.setTargetAtTime(BEDS[name] * volume * part, now, GLIDE);
      side.pan.setTargetAtTime(pan, now, 0.05);
      filter.frequency.setTargetAtTime(bright, now, GLIDE);
    }
    if (this.rain && scape.rain) {
      const { volume, bright } = scape.rain;
      this.rain.gain.gain.setTargetAtTime(RAIN * volume, now, GLIDE);
      this.rain.filter.frequency.setTargetAtTime(bright, now, GLIDE);
    }
    const cue =
      (mist > EERIE && this.ghosts?.step(this.age, ear, scape.roof)) ||
      this.chance.step(this.age, ear, scape.roof);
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

  /** Tout se tait, même si l'appareil continue de jouer autre chose */
  dispose(): void {
    this.abort.abort();
    const now = this.context.currentTime;
    const beds = [...(this.beds?.values() ?? []), this.rain];
    for (const bed of beds) {
      bed?.gain.gain.setTargetAtTime(0, now, FADE / 4);
      bed?.source.stop(now + FADE);
    }
    this.beds = this.rain = null;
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
    if (this.scenery.rain) {
      this.rain = this.loop(downpour(this.context), 0, SPELL);
    }
    const names = new Set<LoopName>(["wind"]);
    this.scenery.hums.forEach(({ name }) => names.add(name));
    if (this.ghosts) {
      names.add("murk");
    }
    this.beds = new Map(
      [...names].map((name) => {
        const [at, length] = AIR[name];
        return [name, this.loop(bank, at, length)];
      }),
    );
  }

  /** Fait tourner sans fin ce bout d'enregistrement, muet pour l'instant */
  private loop(from: AudioBuffer, at: number, length: number): Bed {
    const { context } = this;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const side = context.createStereoPanner();
    source.buffer = from;
    source.loop = true;
    source.loopStart = at;
    source.loopEnd = at + length;
    filter.type = "lowpass";
    filter.frequency.value = 9000;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(side).connect(this.out);
    source.start(0, at + Math.random() * length);
    return { source, gain, side, filter };
  }
}

/** Une averse, fabriquée ici : un souffle, et des gouttes qui claquent */
function downpour(context: AudioContext): AudioBuffer {
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, SPELL * sampleRate, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.3;
  }
  for (let k = 0; k < PATTER; k++) {
    const from = Math.floor(Math.random() * data.length);
    const loud = 0.15 + Math.random() ** 3 * 0.7;
    const long = (0.002 + Math.random() * 0.006) * sampleRate;
    for (let i = 0; i < long; i++) {
      const at = (from + i) % data.length;
      data[at]! += (Math.random() * 2 - 1) * loud * (1 - i / long) ** 2;
    }
  }
  return buffer;
}
