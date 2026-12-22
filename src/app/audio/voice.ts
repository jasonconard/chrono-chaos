import type { CastId } from "../sim/fighter";
import type { Zone } from "../sim/zones";

/** Les trois résonances de la bouche (Hz) qui font reconnaître une voyelle */
const VOWELS = {
  a: [760, 1250, 2500],
  i: [300, 2250, 3000],
  o: [480, 860, 2450],
  ou: [320, 780, 2250],
  e: [540, 1780, 2500],
} as const;
type Vowel = keyof typeof VOWELS;

interface Voice {
  /** Hauteur d'un cri (Hz) */
  readonly pitch: number;
  /** Taille de la gorge : au-dessus de 1, plus petite */
  readonly throat: number;
  /** Éraillement, de 0 à 1 */
  readonly rough: number;
}

const VOICES: Readonly<Record<CastId, Voice>> = {
  cowboy: { pitch: 215, throat: 1, rough: 0.25 },
  rosa: { pitch: 440, throat: 1.17, rough: 0.08 },
  rascasse: { pitch: 150, throat: 0.9, rough: 0.5 },
};

interface Shape {
  readonly length: number;
  /** Hauteur au début, au plus fort et à la fin */
  readonly curve: readonly [number, number, number];
  readonly vowels: readonly [Vowel, Vowel];
  readonly breath: number;
}

const HITS: Readonly<Record<Zone, Shape>> = {
  // « Aïe ! »
  head: {
    length: 0.34,
    curve: [1, 1.35, 0.9],
    vowels: ["a", "i"],
    breath: 0.1,
  },
  // « Ouf… »
  torso: {
    length: 0.3,
    curve: [1, 0.85, 0.5],
    vowels: ["o", "ou"],
    breath: 0.6,
  },
  // « Aïe »
  arm: { length: 0.26, curve: [1, 1.2, 0.85], vowels: ["a", "i"], breath: 0.1 },
  // « Aou ! »
  leg: {
    length: 0.36,
    curve: [0.9, 1.25, 0.7],
    vowels: ["a", "ou"],
    breath: 0.1,
  },
  // « Ouh ! »
  foot: {
    length: 0.42,
    curve: [0.9, 1.45, 1.1],
    vowels: ["ou", "o"],
    breath: 0.1,
  },
};

/** « Aaah… » */
const FALL: Shape = {
  ...{ length: 0.85, curve: [1.1, 1.4, 0.45], vowels: ["a", "o"], breath: 0.2 },
};

/** Juste sous le bruit d'un tir */
const LOUD = 0.7;

export interface Cry {
  readonly length: number;
  readonly pitch: readonly [number, number, number];
  readonly from: readonly number[];
  readonly to: readonly number[];
  readonly rough: number;
  readonly breath: number;
}

/** Le cri de quelqu'un, jamais deux fois tout à fait le même */
export function cryOf(
  cast: CastId,
  zone: Zone,
  dead: boolean,
  random: () => number,
): Cry {
  const { pitch, throat, rough } = VOICES[cast];
  const { length, curve, vowels, breath } = dead ? FALL : HITS[zone];
  const mood = 0.92 + random() * 0.16;
  const [low, high, end] = curve;
  return {
    length: length * (0.9 + random() * 0.2),
    pitch: [low * pitch * mood, high * pitch * mood, end * pitch * mood],
    from: VOWELS[vowels[0]].map((f) => f * throat),
    to: VOWELS[vowels[1]].map((f) => f * throat),
    ...{ rough, breath },
  };
}

/** Chante un cri : des cordes vocales, du souffle, et une bouche qui les filtre */
export function shout(
  context: BaseAudioContext,
  hiss: AudioBuffer,
  out: AudioNode,
  { length, pitch, from, to, rough, breath }: Cry,
): void {
  const start = context.currentTime;
  const stop = start + length;
  const cords = context.createOscillator();
  cords.type = "sawtooth";
  cords.frequency.setValueAtTime(pitch[0], start);
  cords.frequency.exponentialRampToValueAtTime(pitch[1], start + length * 0.25);
  cords.frequency.exponentialRampToValueAtTime(pitch[2], stop);

  // La voix tremble et s'éraille : deux battements qui ne tombent jamais ensemble
  const shake = [23, 71].map((rate, i) => {
    const wave = context.createOscillator();
    const depth = context.createGain();
    wave.frequency.value = rate;
    depth.gain.value = pitch[1] * (0.02 + rough * (i ? 0.16 : 0.05));
    wave.connect(depth).connect(cords.frequency);
    return wave;
  });

  const air = context.createBufferSource();
  const wind = context.createGain();
  air.buffer = hiss;
  wind.gain.value = 0.15 + breath;

  const throat = context.createGain();
  cords.connect(throat);
  air.connect(wind).connect(throat);

  const mouth = context.createGain();
  mouth.gain.setValueAtTime(0.0001, start);
  mouth.gain.exponentialRampToValueAtTime(LOUD, start + 0.025);
  mouth.gain.setValueAtTime(LOUD, start + length * 0.45);
  mouth.gain.exponentialRampToValueAtTime(0.001, stop);
  mouth.connect(out);
  [2.6, 1.7, 0.9].forEach((volume, i) => {
    const tone = context.createBiquadFilter();
    const level = context.createGain();
    tone.type = "bandpass";
    tone.Q.value = [6, 9, 11][i]!;
    tone.frequency.setValueAtTime(from[i]!, start);
    tone.frequency.setValueAtTime(from[i]!, start + length * 0.3);
    tone.frequency.linearRampToValueAtTime(to[i]!, start + length * 0.8);
    level.gain.value = volume;
    throat.connect(tone).connect(level).connect(mouth);
  });
  for (const source of [cords, air, ...shake]) {
    source.start(start);
    source.stop(stop);
  }
}
