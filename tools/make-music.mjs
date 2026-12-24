/**
 * Compose les musiques du jeu, sans aucun enregistrement : tout est calculé ici.
 *   node tools/make-music.mjs [neon|cowboy|gothique|horloge|orage]
 * Écrit design/music/<nom>.mp3. Chaque morceau est un cercle : ce qui dépasse de la fin
 * (échos compris) retombe sur le début, la boucle n'a donc pas de couture.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";

const RATE = 44100;
const DIR = new URL("../design/music/", import.meta.url).pathname;
const TAU = Math.PI * 2;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Toujours le même hasard : le même morceau à chaque fois */
let seed = 7;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const noise = () => random() * 2 - 1;

/** Un filtre passe-bas ou passe-haut résonant */
function filter() {
  let low = 0;
  let band = 0;
  return (x, cutoff, q = 0.7, high = false) => {
    const g = Math.tan((Math.PI * Math.min(cutoff, 16000)) / RATE);
    const k = 1 / q;
    const h = (x - (k + g) * band - low) / (1 + g * (g + k));
    const b = band + g * h;
    const l = low + g * b;
    band = b + g * h;
    low = l + g * b;
    return high ? h : l;
  };
}

/** Dents de scie sans repliement audible */
function saw(freq, phase = random()) {
  const dt = freq / RATE;
  let p = phase;
  return (bend = 1) => {
    p += dt * bend;
    if (p >= 1) p -= 1;
    let v = 2 * p - 1;
    if (p < dt) v -= -((p / dt - 1) ** 2);
    else if (p > 1 - dt) v -= ((p - 1) / dt + 1) ** 2;
    return v;
  };
}

/** Le morceau : `beats` temps à `bpm`, en stéréo, avec écho et réverbération */
class Track {
  constructor(bpm, bars) {
    this.beat = 60 / bpm;
    this.bars = bars;
    this.size = Math.round(bars * 4 * this.beat * RATE);
    const bus = () => [
      new Float32Array(this.size),
      new Float32Array(this.size),
    ];
    this.dry = bus();
    this.wet = bus();
    this.echo = bus();
    /** Ce que la grosse caisse fait baisser */
    this.pumped = bus();
    this.duck = new Float32Array(this.size).fill(1);
  }

  /** `voice(t, i)` rend un échantillon ; `length` en secondes */
  play(
    at,
    length,
    voice,
    { gain = 1, pan = 0, wet = 0, echo = 0, pump = false } = {},
  ) {
    const start = Math.round(at * this.beat * RATE);
    const n = Math.round(length * RATE);
    const sides = [
      Math.cos(((pan + 1) * Math.PI) / 4),
      Math.sin(((pan + 1) * Math.PI) / 4),
    ];
    const main = pump ? this.pumped : this.dry;
    for (let i = 0; i < n; i++) {
      // (pas de clic à l'arrêt)
      const v = voice(i / RATE, i) * gain * Math.min(1, (n - i) / 200);
      const j = (start + i) % this.size;
      for (let c = 0; c < 2; c++) {
        const s = v * sides[c];
        main[c][j] += s;
        this.wet[c][j] += s * wet;
        this.echo[c][j] += s * echo;
      }
    }
  }

  kick(at, gain = 0.8, pump = 0.45) {
    this.play(
      at,
      0.34,
      (t) => {
        const phase = 48 * t + (105 / 30) * (1 - Math.exp(-30 * t));
        return (
          Math.sin(TAU * phase) * Math.exp(-9 * t) +
          noise() * 0.25 * Math.exp(-300 * t)
        );
      },
      { gain },
    );
    const from = Math.round(at * this.beat * RATE);
    for (let i = 0; i < 0.28 * RATE; i++) {
      const j = (from + i) % this.size;
      this.duck[j] = Math.min(
        this.duck[j],
        1 - pump * (1 - i / (0.28 * RATE)) ** 1.5,
      );
    }
  }

  snare(at, gain = 0.4) {
    const f = filter();
    this.play(
      at,
      0.3,
      (t) =>
        f(noise(), 1500, 0.7, true) * 0.7 * Math.exp(-17 * t) +
        Math.sin(TAU * 185 * t) * 0.6 * Math.exp(-28 * t),
      { gain, wet: 0.25 },
    );
  }

  /** Des mains, un peu décalées */
  clap(at, gain = 0.35) {
    const f = filter();
    this.play(
      at,
      0.3,
      (t) => {
        const hands = [0, 0.011, 0.023].reduce(
          (s, d) => s + (t >= d ? Math.exp(-150 * (t - d)) : 0),
          0,
        );
        return (
          f(noise(), 1200, 1.2, true) * (hands * 0.5 + 0.45 * Math.exp(-20 * t))
        );
      },
      { gain, wet: 0.35 },
    );
  }

  hat(at, gain = 0.1, length = 0.05, pan = 0.25) {
    const f = filter();
    this.play(
      at,
      length * 3,
      (t) => f(noise(), 7500, 0.8, true) * Math.exp(-t / length),
      { gain, pan },
    );
  }

  /** L'horloge : un petit bois sec, tic puis tac */
  tick(at, tac = false, gain = 0.2) {
    const [a, b] = tac ? [1650, 2710] : [2250, 3640];
    this.play(
      at,
      0.09,
      (t) =>
        (Math.sin(TAU * a * t) + 0.5 * Math.sin(TAU * b * t)) *
          Math.exp(-95 * t) +
        noise() * 0.5 * Math.exp(-700 * t),
      { gain, pan: tac ? 0.35 : -0.35, wet: 0.16 },
    );
  }

  bass(at, beats, midi, { gain = 0.34, bright = 900 } = {}) {
    const f = filter();
    const a = saw(hz(midi));
    const b = saw(hz(midi) * 1.004);
    const length = beats * this.beat;
    this.play(
      at,
      length + 0.05,
      (t) => {
        const env =
          Math.min(1, t * 300) *
          (t < length ? 1 : Math.exp(-90 * (t - length)));
        const body = Math.sin(TAU * hz(midi) * t) * 0.8;
        return (
          (f((a() + b()) * 0.5, 130 + bright * Math.exp(-9 * t), 1.6) + body) *
          env *
          0.8
        );
      },
      { gain, pump: true },
    );
  }

  /** Une nappe large qui respire */
  pad(
    at,
    beats,
    notes,
    { gain = 0.07, cutoff = 1100, wet = 0.5, attack = 0.5 } = {},
  ) {
    const length = beats * this.beat;
    for (const midi of notes) {
      for (const side of [-1, 1]) {
        const f = filter();
        const voices = [-0.0042, 0.0013, 0.0051].map((d) =>
          saw(hz(midi) * (1 + d * side)),
        );
        this.play(
          at,
          length + 0.7,
          (t) => {
            const env =
              Math.min(1, t / attack) *
              (t < length ? 1 : Math.exp(-5 * (t - length)));
            const open =
              cutoff * (0.75 + 0.35 * Math.sin((TAU * t) / (length * 2)));
            return f(voices[0]() + voices[1]() + voices[2](), open, 0.8) * env;
          },
          { gain, pan: side * 0.75, wet, pump: true },
        );
      }
    }
  }

  /** Arpège de synthé, pincé */
  pluck(
    at,
    midi,
    { gain = 0.12, pan = 0, cutoff = 2600, length = 0.3, echo = 0.3 } = {},
  ) {
    const f = filter();
    const a = saw(hz(midi));
    const b = saw(hz(midi) * 1.006);
    this.play(
      at,
      length,
      (t) =>
        f(a() + b() * 0.7, 250 + cutoff * Math.exp(-14 * t), 1.8) *
        Math.exp(-9 * t) *
        Math.min(1, t * 800),
      { gain, pan, echo, wet: 0.2, pump: true },
    );
  }

  /** Guitare baryton : une corde pincée, et le trémolo de l'ampli */
  guitar(
    at,
    beats,
    midi,
    { gain = 0.5, pan = -0.15, tremolo = 0.25, wet = 0.4, echo = 0.22 } = {},
  ) {
    const freq = hz(midi);
    const period = RATE / freq - 0.5;
    const line = new Float32Array(Math.ceil(period) + 2);
    const soft = filter();
    const pick = Math.max(2, Math.round(period * 0.17));
    for (let i = 0; i < line.length; i++) line[i] = soft(noise(), 4200);
    // (la place du médiator : un creux dans les harmoniques)
    const plucked = line.map(
      (v, i) => v - 0.8 * line[(i + pick) % line.length],
    );
    line.set(plucked);
    const size = line.length;
    const length = Math.min(4.5, beats * this.beat + 0.9);
    const hold = beats * this.beat;
    const tone = filter();
    let at0 = 0;
    let last = 0;
    this.play(
      at,
      length,
      (t) => {
        let from = at0 - period;
        if (from < 0) from += size;
        const i = Math.floor(from);
        const x = from - i;
        const read = line[i % size] * (1 - x) + line[(i + 1) % size] * x;
        const next = (read * 0.5 + last * 0.5) * 0.9975;
        last = read;
        line[at0] = next;
        at0 = (at0 + 1) % size;
        const shake = 1 - tremolo * (0.5 + 0.5 * Math.sin(TAU * 5.6 * t));
        const off = t < hold ? 1 : Math.exp(-6 * (t - hold));
        return (
          Math.tanh(tone(read, 3000, 0.9) * 2.4) *
          shake *
          off *
          Math.min(1, t * 900)
        );
      },
      { gain, pan, wet, echo },
    );
  }

  /** Quelqu'un siffle : presque une note pure, un peu de souffle, un vibrato qui vient */
  whistle(at, beats, midi, { gain = 0.15, from = midi } = {}) {
    const length = beats * this.beat;
    const f = filter();
    let phase = 0;
    this.play(
      at,
      length + 0.12,
      (t) => {
        const slide = from + (midi - from) * Math.min(1, t / 0.07);
        const sway =
          0.22 *
          Math.min(1, Math.max(0, t - 0.18) * 3) *
          Math.sin(TAU * 5.3 * t);
        phase += hz(slide + sway) / RATE;
        const env =
          Math.min(1, t / 0.045) *
          (t < length ? 1 : Math.exp(-28 * (t - length)));
        const air = f(noise(), 2600, 1.5) * 0.05;
        return (
          (Math.sin(TAU * phase) + 0.07 * Math.sin(TAU * 2 * phase) + air) * env
        );
      },
      { gain, pan: 0.12, wet: 0.55, echo: 0.25 },
    );
  }

  /** Solo de synthé */
  lead(at, beats, midi, { gain = 0.13 } = {}) {
    const length = beats * this.beat;
    const f = filter();
    const voices = [0.996, 1, 1.0045].map((d) => saw(hz(midi) * d));
    this.play(
      at,
      length + 0.15,
      (t) => {
        const sway =
          1 +
          0.004 *
            Math.min(1, Math.max(0, t - 0.2) * 4) *
            Math.sin(TAU * 5.5 * t);
        const env =
          Math.min(1, t * 120) *
          (0.7 + 0.3 * Math.exp(-6 * t)) *
          (t < length ? 1 : Math.exp(-22 * (t - length)));
        return (
          f(
            voices.reduce((s, v) => s + v(sway), 0),
            1500 + 2600 * Math.exp(-5 * t),
            1.1,
          ) * env
        );
      },
      { gain, wet: 0.3, echo: 0.34, pump: true },
    );
  }

  /** Une cloche lointaine */
  bell(at, midi, { gain = 0.14, length = 5 } = {}) {
    const f = hz(midi);
    const parts = [
      [0.5, 0.5, 0.5],
      [1, 1, 0.8],
      [1.19, 0.6, 1.2],
      [1.5, 0.35, 1.6],
      [2, 0.5, 1.9],
      [2.74, 0.25, 3],
      [3.76, 0.15, 4.5],
    ];
    this.play(
      at,
      length,
      (t) =>
        parts.reduce(
          (s, [r, v, d]) =>
            s + v * Math.sin(TAU * f * r * t) * Math.exp(-d * t),
          0,
        ) * Math.min(1, t * 500),
      { gain, pan: 0.3, wet: 0.7 },
    );
  }

  /** Guitare sèche ou banjo : la même corde, plus claire et sans ampli */
  string(at, beats, midi, options = {}) {
    const {
      gain = 0.2,
      pan = 0,
      bright = 0.75,
      ring = 0.994,
      wet = 0.2,
    } = options;
    const period = RATE / hz(midi) - (1 - bright);
    const size = Math.floor(period - 0.3);
    const line = Float32Array.from({ length: size }, noise);
    const rest = period - size;
    const length = Math.min(2.5, beats * this.beat + 0.25);
    const hold = beats * this.beat;
    let k = 0;
    let last = 0;
    let seen = 0;
    const tone = filter();
    // (l'accord exact : un passe-tout complète la période entière)
    const tune = (1 - rest) / (1 + rest);
    let past = 0;
    this.play(
      at,
      length,
      (t) => {
        const read = line[k];
        const dull = read * bright + last * (1 - bright);
        last = read;
        const next = tune * dull + seen - tune * past;
        seen = dull;
        past = next;
        line[k] = next * ring;
        k = (k + 1) % size;
        const off = t < hold ? 1 : Math.exp(-14 * (t - hold));
        return tone(read, 140, 0.7, true) * off * Math.min(1, t * 1500);
      },
      { gain, pan, wet },
    );
  }

  /** Harmonica : une anche nasillarde, qui tremble */
  harmonica(at, beats, midi, { gain = 0.1 } = {}) {
    const length = beats * this.beat;
    const reeds = [0.9975, 1.0025].map((d) => saw(hz(midi) * d));
    const [nose, soft] = [filter(), filter()];
    this.play(
      at,
      length + 0.15,
      (t) => {
        const sway = 0.5 + 0.5 * Math.sin(TAU * 5 * t);
        const deep = Math.min(1, Math.max(0, t - 0.15) * 3);
        const bend = 1 - 0.02 * Math.exp(-14 * t);
        const raw = reeds[0](bend) + reeds[1](bend);
        const env =
          Math.min(1, t / 0.05) *
          (t < length ? 1 : Math.exp(-20 * (t - length)));
        const v =
          soft(raw, 2100 + 900 * sway * deep, 0.9) + nose(raw, 1400, 2.5) * 0.4;
        return v * env * (1 - 0.35 * deep * sway);
      },
      { gain, pan: -0.1, wet: 0.45, echo: 0.2 },
    );
  }

  /** Grandes orgues : des tuyaux empilés */
  organ(at, beats, notes, { gain = 0.05, bright = 1, pan = 0 } = {}) {
    const length = beats * this.beat;
    const pipes = [
      [0.5, 0.5],
      [1, 1],
      [2, 0.7],
      [3, 0.35 * bright],
      [4, 0.4 * bright],
      [6, 0.18 * bright],
      [8, 0.16 * bright],
    ];
    for (const midi of notes) {
      const steps = pipes.map(
        ([r]) => (hz(midi) * r * (1 + (random() - 0.5) * 0.0016) * TAU) / RATE,
      );
      const turns = pipes.map(() => random() * TAU);
      this.play(
        at,
        length + 0.3,
        (t) => {
          const env =
            Math.min(1, t / 0.07) *
            (t < length ? 1 : Math.exp(-14 * (t - length)));
          let v = 0;
          for (let i = 0; i < pipes.length; i++)
            v += pipes[i][1] * Math.sin((turns[i] += steps[i]));
          return v * env;
        },
        { gain, pan, wet: 0.7 },
      );
    }
  }

  /** Clavecin : deux cordes à l'octave, sèches et brillantes */
  harpsichord(at, beats, midi, { gain = 0.13, pan = 0.2 } = {}) {
    this.string(at, beats, midi, {
      gain,
      pan,
      bright: 0.93,
      ring: 0.995,
      wet: 0.35,
    });
    this.string(at, beats, midi + 12, {
      gain: gain * 0.4,
      pan: pan + 0.1,
      bright: 0.93,
      ring: 0.992,
      wet: 0.35,
    });
  }

  /** Un choeur sur « ah » : des voix désaccordées à travers trois formants */
  choir(at, beats, notes, { gain = 0.05 } = {}) {
    const length = beats * this.beat;
    for (const midi of notes) {
      for (const side of [-1, 1]) {
        const voices = [-0.006, 0.001, 0.007].map((d) =>
          saw(hz(midi) * (1 + d * side)),
        );
        const mouth = [
          [700, 6, 1],
          [1100, 7, 0.6],
          [2700, 8, 0.22],
        ].map(([f, q, v]) => {
          const [low, high] = [filter(), filter()];
          return (x) =>
            high(low(x, f * 1.12, q / 3), f * 0.88, q / 3, true) * v;
        });
        const warm = filter();
        this.play(
          at,
          length + 0.9,
          (t) => {
            const env =
              Math.min(1, t / 0.45) *
              (t < length ? 1 : Math.exp(-4.5 * (t - length)));
            const sway = 1 + 0.004 * Math.sin(TAU * (4.7 + side * 0.3) * t);
            const raw = voices[0](sway) + voices[1](sway) + voices[2](sway);
            return (
              (mouth.reduce((s, f) => s + f(raw), 0) * 0.5 +
                warm(raw, 480) * 0.35) *
              env
            );
          },
          { gain, pan: side * 0.65, wet: 0.8 },
        );
      }
    }
  }

  /** Timbale : une peau accordée */
  timpani(at, midi, gain = 0.5) {
    const f = hz(midi);
    this.play(
      at,
      1.6,
      (t) =>
        (Math.sin(TAU * f * (t + 0.004 * (1 - Math.exp(-40 * t)))) +
          0.5 * Math.sin(TAU * f * 1.5 * t) * Math.exp(-3 * t) +
          0.3 * Math.sin(TAU * f * 1.98 * t) * Math.exp(-4 * t)) *
          Math.exp(-3.2 * t) +
        noise() * 0.3 * Math.exp(-120 * t),
      { gain, wet: 0.45 },
    );
  }

  /** Tout ensemble. Les effets tournent deux fois : la fin de la boucle nourrit le début. */
  mix({ delay = 0.75, feedback = 0.38, room = 0.8 }) {
    const { size } = this;
    const out = [0, 1].map((c) =>
      this.dry[c].map((v, i) => v + this.pumped[c][i] * this.duck[i]),
    );
    // L'écho rebondit d'un côté à l'autre
    const gap = Math.round(delay * this.beat * RATE);
    const lines = [new Float32Array(gap), new Float32Array(gap)];
    const dull = [filter(), filter()];
    for (let i = 0; i < size * 2; i++) {
      const j = i % size;
      const k = i % gap;
      const [l, r] = [dull[0](lines[0][k], 2600), dull[1](lines[1][k], 2600)];
      lines[0][k] = this.echo[0][j] + r * feedback;
      lines[1][k] = this.echo[1][j] * 0.4 + l * feedback;
      if (i >= size) {
        out[0][j] += l;
        out[1][j] += r;
        this.wet[0][j] += l * 0.25;
        this.wet[1][j] += r * 0.25;
      }
    }
    // La salle : huit retards qui se mélangent
    const lengths = [1433, 1801, 2137, 2473, 2939, 3407, 3821, 4337];
    const tanks = lengths.map((n) => new Float32Array(n));
    const damp = new Float32Array(8);
    const thin = [filter(), filter()];
    for (let i = 0; i < size * 2; i++) {
      const j = i % size;
      const input = [
        thin[0](this.wet[0][j], 180, 0.7, true),
        thin[1](this.wet[1][j], 180, 0.7, true),
      ];
      const reads = tanks.map((tank, n) => {
        damp[n] += (tank[i % lengths[n]] - damp[n]) * 0.42;
        return damp[n];
      });
      const sum = reads.reduce((s, v) => s + v, 0) / 4;
      tanks.forEach((tank, n) => {
        tank[i % lengths[n]] =
          input[n % 2] * 0.35 + (reads[n] - sum) * (0.8 + room * 0.14);
      });
      if (i >= size) {
        out[0][j] += (reads[0] + reads[2] + reads[4] + reads[6]) * 0.6;
        out[1][j] += (reads[1] + reads[3] + reads[5] + reads[7]) * 0.6;
      }
    }
    return out;
  }
}

/** [temps, note, durée, …] à la suite, à partir de `at` */
const sing = (at, notes, play) => {
  for (let i = 0; i < notes.length; i += 3)
    play(at + notes[i], notes[i + 2], notes[i + 1]);
};

const TRACKS = {
  /** Mi-chemin entre l'horlogerie et le western : posé, avec du rythme */
  horloge() {
    const t = new Track(100, 24);
    const [Dm, Bb, F, C, Gm, A] = [
      [38, 50, 57, 62, 65],
      [34, 50, 58, 62, 65],
      [41, 53, 57, 60, 65],
      [36, 52, 55, 60, 64],
      [43, 50, 58, 62, 67],
      [33, 52, 57, 61, 64],
    ];
    const chords = [
      Dm,
      Bb,
      F,
      C,
      Dm,
      Bb,
      F,
      C,
      Dm,
      Bb,
      F,
      C,
      Gm,
      Dm,
      A,
      A,
      Dm,
      Bb,
      F,
      C,
      Dm,
      Bb,
      F,
      A,
    ];
    const tune = [
      0, 62, 1.5, 1.5, 69, 0.5, 2, 67, 0.5, 2.5, 65, 0.5, 3, 64, 1, 4, 62, 1.5,
      5.5, 65, 0.5, 6, 62, 0.5, 6.5, 58, 1.5, 8, 60, 1.5, 9.5, 65, 0.5, 10, 69,
      1, 11, 67, 0.5, 11.5, 65, 0.5,
    ];
    const ends = [
      [12, 67, 2, 14, 64, 0.5, 14.5, 62, 0.5, 15, 60, 1],
      [12, 64, 1.5, 13.5, 67, 0.5, 14, 64, 2],
      [12, 64, 1, 13, 61, 1, 14, 57, 2],
    ];
    const guitar = (at, d, n) => t.guitar(at, d, n);
    [4, 8, 16, 20].forEach((bar, i) => {
      sing(bar * 4, tune, guitar);
      sing(bar * 4, ends[[0, 1, 0, 2][i]], guitar);
    });
    const high = [
      0, 74, 2, 2, 70, 1, 3, 67, 1, 4, 69, 3, 7, 65, 1, 8, 64, 1, 9, 69, 1, 10,
      73, 1.5, 11.5, 76, 0.5, 12, 73, 1, 13, 69, 2.5,
    ];
    sing(48, high, (at, d, n) => t.whistle(at, d, n, { from: n - 1 }));
    // (à la fin, on siffle l'air de la guitare une octave plus haut)
    sing(80, [...tune, ...ends[2]], (at, d, n) =>
      t.whistle(at, d, n + 12, { gain: 0.085 }),
    );
    chords.forEach(([root, ...notes], bar) => {
      const at = bar * 4;
      const full = bar >= 4 && !(bar >= 12 && bar < 14);
      t.pad(at, 4, notes, { gain: 0.034, cutoff: bar < 4 ? 700 : 1050 });
      for (let i = 0; i < 8; i++) {
        t.bass(at + i / 2, 0.4, root + (i === 3 || i === 7 ? 12 : 0), {
          gain: 0.21,
          bright: bar < 4 ? 350 : 800,
        });
      }
      const arp = [0, 2, 3, 1, 2, 3, 1, 2, 0, 2, 3, 1, 3, 2, 1, 2];
      arp.forEach((n, i) =>
        t.pluck(at + i / 4, notes[n] + 12, {
          gain: 0.08,
          pan: i % 2 ? 0.55 : -0.55,
          cutoff: 1700 + bar * 40,
        }),
      );
      for (let i = 0; i < 4; i++) {
        t.tick(at + i, i % 2 === 1, 0.36);
        if (bar >= 8) t.tick(at + i + 0.5, i % 2 === 1, 0.14);
      }
      if (full) {
        for (const k of [0, 1.75, 2.5]) t.kick(at + k, k ? 0.36 : 0.52, 0.3);
        for (const k of [1, 3]) t.snare(at + k, 0.4);
        for (let i = 0; i < 8; i++) t.hat(at + i / 2, i % 2 ? 0.15 : 0.08);
      }
    });
    t.bell(0, 62, { gain: 0.09 });
    t.bell(48, 67, { gain: 0.07 });
    return t.mix({ delay: 0.75, feedback: 0.36, room: 0.75 });
  },

  /**
   * Course dans une ville de néons, sur une cadence espagnole. Mesures : 0 montée, 8 solo,
   * 16 guitare, 24 solo, 32 calme (31 s), 48 reprise à deux, 56 bouquet final.
   */
  neon() {
    const t = new Track(124, 64);
    const [Am, G, F, E] = [
      [45, 57, 60, 64],
      [43, 55, 59, 62],
      [41, 53, 57, 60],
      [40, 52, 56, 59],
    ];
    const run = [Am, G, F, E];
    const rest = [F, G, Am, Am, F, G, E, E];
    // prettier-ignore
    const tune = [0, 76, 0.75, 0.75, 74, 0.75, 1.5, 72, 0.5, 2, 76, 1, 3, 69, 1, 4, 74, 0.75, 4.75, 72, 0.75, 5.5, 71, 0.5, 6, 74, 1, 7, 67, 1, 8, 72, 0.75, 8.75, 71, 0.75, 9.5, 69, 0.5, 10, 72, 1, 11, 77, 1];
    // prettier-ignore
    const ends = [[12, 76, 1.5, 13.5, 74, 0.5, 14, 71, 1, 15, 68, 1], [12, 76, 3.5]];
    [8, 12, 24, 28, 48, 52, 56, 60].forEach((bar, i) => {
      const notes = [...tune, ...ends[i % 2]];
      sing(bar * 4, notes, (at, d, n) =>
        t.lead(at, d * 0.92, n, { gain: 0.125 }),
      );
      // (à la reprise, la guitare double le solo une octave plus bas)
      if (bar >= 48) {
        sing(bar * 4, notes, (at, d, n) =>
          t.guitar(at, d, n - 12, { gain: 0.26, tremolo: 0.1, pan: -0.4 }),
        );
      }
    });
    // La réponse de la guitare
    // prettier-ignore
    const reply = [0, 57, 1.5, 1.5, 60, 0.5, 2, 64, 2, 4, 62, 1.5, 5.5, 59, 0.5, 6, 55, 2, 8, 57, 1, 9, 60, 1, 10, 65, 2, 12, 64, 1, 13, 62, 0.5, 13.5, 59, 0.5, 14, 56, 2];
    [16, 20].forEach((bar) =>
      sing(bar * 4, reply, (at, d, n) =>
        t.guitar(at, d, n, { gain: 0.42, tremolo: 0.15 }),
      ),
    );
    // Le calme : une guitare seule, puis quelqu'un siffle au loin
    // prettier-ignore
    const slow = [0, 57, 3, 3, 60, 1, 4, 62, 3, 7, 59, 1, 8, 64, 6, 14, 62, 1, 15, 60, 1, 16, 57, 3, 19, 60, 1, 20, 62, 2, 22, 67, 2, 24, 64, 4, 28, 68, 1, 29, 64, 1, 30, 59, 2];
    // prettier-ignore
    const far = [0, 72, 3, 3, 69, 1, 4, 71, 3, 7, 74, 1, 8, 76, 5.5, 14, 74, 1, 15, 72, 1, 16, 69, 3, 19, 72, 1, 20, 74, 2, 22, 71, 2, 24, 76, 4, 28, 80, 3];
    sing(128, slow, (at, d, n) =>
      t.guitar(at, d, n, { gain: 0.46, tremolo: 0.45, wet: 0.6 }),
    );
    sing(160, far, (at, d, n) =>
      t.whistle(at, d, n, { from: n - 1, gain: 0.11 }),
    );
    t.bell(128, 57, { gain: 0.12, length: 6 });
    t.bell(160, 57, { gain: 0.09, length: 6 });
    for (let bar = 0; bar < 64; bar++) {
      const at = bar * 4;
      const calm = bar >= 32 && bar < 48;
      const [root, ...notes] = calm ? rest[bar % 8] : run[bar % 4];
      if (calm) {
        // De 0 à 1 sur les quatre dernières mesures : tout remonte
        const rise = Math.max(0, (bar - 43) / 4);
        t.pad(at, 4, notes, {
          ...{ gain: 0.036, cutoff: 750 + rise * 1300 },
          ...{ attack: 0.6, wet: 0.6 },
        });
        t.bass(at, 3.8, root - 12, { gain: 0.17, bright: 260 });
        for (let i = 0; i < 8; i++) {
          if (rise || i % 2 === 0) {
            t.pluck(at + i / 2, notes[(i * 2) % 3] + 12, {
              ...{ gain: 0.05 + rise * 0.02, pan: i % 4 < 2 ? -0.6 : 0.6 },
              ...{ cutoff: 1000 + rise * 1400, echo: 0.5 },
            });
          }
        }
        for (let i = 0; i < 4; i++) {
          t.tick(at + i, i % 2 === 1, 0.3);
          // (un cœur qui bat, puis la grosse caisse revient)
          if (bar >= 40 && (i === 0 || rise)) {
            t.kick(at + i, 0.3 + rise * 0.16, 0.25);
          }
        }
        continue;
      }
      const last = bar >= 56;
      const open = bar < 8 ? 600 + bar * 130 : last ? 2300 : 2000;
      t.pad(at, 4, notes, {
        ...{ gain: 0.034, cutoff: open, attack: 0.12, wet: 0.35 },
      });
      for (let i = 0; i < 16; i++) {
        const step = i % 4;
        if (step) {
          t.bass(at + i / 4, 0.2, root - 12 + (step === 2 ? 12 : 0), {
            ...{ gain: 0.19, bright: 700 + Math.min(bar, 8) * 60 },
          });
        }
        t.pluck(
          at + i / 4,
          notes[(i * 2 + (i >> 2)) % 3] + (i % 8 > 4 ? 24 : 12),
          {
            gain: bar < 4 ? 0.055 : 0.075,
            ...{ pan: Math.sin(i) * 0.6, cutoff: open * 1.2 },
          },
        );
      }
      for (let i = 0; i < 4; i++) {
        if (bar >= 2) t.kick(at + i, 0.52, 0.55);
        if (bar >= 4 && i % 2) t.clap(at + i, last ? 0.48 : 0.42);
        if (bar >= 4) t.hat(at + i + 0.5, 0.17, 0.07);
        if (bar >= 8) {
          [0.25, 0.75].forEach((k) => t.hat(at + i + k, last ? 0.1 : 0.07));
        }
        t.tick(at + i, i % 2 === 1, bar < 4 ? 0.3 : 0.16);
      }
      if (bar === 48) t.hat(at, 0.3, 0.6, 0);
    }
    // Un roulement avant chaque reprise, plus long après le calme
    for (const [bar, count] of [
      [7, 8],
      [23, 8],
      [46, 24],
      [55, 8],
    ]) {
      const end = bar === 46 ? 192 : (bar + 1) * 4;
      for (let i = 0; i < count; i++) {
        t.snare(end - (count - i) / 4, 0.08 + (i / count) * 0.26);
      }
    }
    return t.mix({ delay: 0.75, feedback: 0.4, room: 0.5 });
  },

  /** Un duel qui se prépare : lent, large, menaçant */
  orage() {
    const t = new Track(76, 16);
    const chords = [
      [40, 52, 59, 64, 67],
      [36, 52, 60, 64, 67],
      [33, 52, 57, 60, 64],
      [35, 51, 57, 59, 66],
    ];
    const riff = [
      0, 52, 1, 1, 59, 0.5, 1.5, 64, 2.5, 4, 55, 1, 5, 60, 0.5, 5.5, 64, 1.5, 7,
      62, 1, 8, 57, 1, 9, 60, 0.5, 9.5, 64, 1.5, 11, 60, 1, 12, 59, 1, 13, 63,
      0.5, 13.5, 66, 2.5,
    ];
    [0, 4, 8, 12].forEach((bar) =>
      sing(bar * 4, riff, (at, d, n) =>
        t.guitar(at, d, n, { gain: 0.5, tremolo: 0.5, wet: 0.55 }),
      ),
    );
    const song = [
      0, 71, 3, 3, 69, 0.5, 3.5, 71, 0.5, 4, 67, 3.5, 8, 72, 2, 10, 71, 1, 11,
      69, 1, 12, 71, 2, 14, 75, 1.8,
    ];
    const last = [
      0, 76, 3, 3, 74, 0.5, 3.5, 76, 0.5, 4, 79, 2, 6, 76, 1.5, 8, 72, 2, 10,
      76, 1, 11, 72, 1, 12, 71, 3.5,
    ];
    sing(16, song, (at, d, n) =>
      t.whistle(at, d, n, { from: n - 2, gain: 0.13 }),
    );
    sing(48, last, (at, d, n) =>
      t.whistle(at, d, n, { from: n - 2, gain: 0.12 }),
    );
    for (let bar = 0; bar < 16; bar++) {
      const at = bar * 4;
      const [root, ...notes] = chords[bar % 4];
      t.pad(at, 4, notes, {
        gain: 0.034,
        cutoff: bar < 8 ? 650 : 950,
        attack: 0.9,
        wet: 0.7,
      });
      t.bass(at, 3.7, root, { gain: 0.19, bright: 260 });
      // Un cœur qui bat, puis une charge au loin
      t.kick(at, 0.52, 0.2);
      t.kick(at + 0.5, 0.36, 0.1);
      if (bar >= 8) {
        [2, 2.75, 3.5].forEach((k) => t.kick(at + k, 0.4, 0.1));
        t.snare(at + 2, 0.32);
        for (let i = 0; i < 12; i++)
          if (i % 3 !== 1) t.hat(at + i / 3, 0.1, 0.03, -0.3);
      }
      for (let i = 0; i < 4; i++) {
        t.tick(at + i, i % 2 === 1, 0.38);
        if (bar >= 12) t.tick(at + i + 0.5, i % 2 === 0, 0.2);
      }
      if (bar % 4 === 0) t.bell(at, 52, { gain: 0.15, length: 6 });
    }
    return t.mix({ delay: 0.75, feedback: 0.42, room: 1 });
  },
  /**
   * La ville de western : au trot, sifflée. Mesures : 0 banjo, 8 sifflet, 16 guitare,
   * 24 harmonica au calme, 32 sifflet et guitare, 40 banjo.
   */
  cowboy() {
    const t = new Track(112, 48);
    const [Em, D, C, G, Am, B7] = [
      [40, 55, 59, 64],
      [38, 54, 57, 62],
      [36, 55, 60, 64],
      [43, 55, 59, 62],
      [45, 57, 60, 64],
      [35, 54, 57, 63],
    ];
    const main = [Em, Em, G, D, C, G, Am, B7];
    const dusk = [Em, C, G, D, Em, C, Am, B7];
    const ride = [Am, Em, D, G, C, Am, B7, B7];
    const parts = [main, main, ride, dusk, main, main];
    const air = [
      0, 71, 1, 1, 76, 1.5, 2.5, 74, 0.5, 3, 71, 1, 4, 67, 1.5, 5.5, 69, 0.5, 6,
      71, 2, 8, 74, 1.5, 9.5, 71, 0.5, 10, 67, 1, 11, 71, 1, 12, 69, 3, 15, 66,
      1, 16, 67, 1, 17, 72, 1.5, 18.5, 71, 0.5, 19, 67, 1, 20, 71, 1.5, 21.5,
      69, 0.5, 22, 67, 2, 24, 69, 1, 25, 72, 1, 26, 76, 1, 27, 72, 1, 28, 71,
      3.5,
    ];
    const low = [
      0, 57, 1, 1, 60, 1, 2, 64, 2, 4, 59, 1.5, 5.5, 62, 0.5, 6, 64, 2, 8, 62,
      1, 9, 57, 1, 10, 54, 2, 12, 55, 1, 13, 59, 1, 14, 62, 2, 16, 64, 1.5,
      17.5, 62, 0.5, 18, 60, 2, 20, 57, 1, 21, 60, 1, 22, 64, 1, 23, 62, 1, 24,
      63, 1.5, 25.5, 59, 0.5, 26, 57, 1, 27, 54, 1, 28, 59, 3.5,
    ];
    const reed = [
      0, 76, 3, 3, 74, 1, 4, 72, 2, 6, 71, 1, 7, 67, 1, 8, 71, 4, 12, 69, 3, 15,
      71, 1, 16, 67, 3, 19, 71, 1, 20, 72, 2, 22, 76, 2, 24, 72, 2, 26, 69, 2,
      28, 71, 3.6,
    ];
    const whistle = (at, d, n) =>
      t.whistle(at, d, n, { from: n - 1, gain: 0.13 });
    sing(32, air, whistle);
    sing(64, low, (at, d, n) =>
      t.guitar(at, d, n, { gain: 0.4, tremolo: 0.3 }),
    );
    sing(96, reed, (at, d, n) => t.harmonica(at, d, n, { gain: 0.075 }));
    sing(128, air, whistle);
    sing(128, air, (at, d, n) =>
      t.guitar(at, d, n - 12, { gain: 0.24, tremolo: 0.15, pan: -0.45 }),
    );
    for (let bar = 0; bar < 48; bar++) {
      const at = bar * 4;
      const part = Math.floor(bar / 8);
      const [root, ...notes] = parts[part][bar % 8];
      const calm = part === 3;
      // La guitare d'accompagnement : basse, puis accord gratté sec
      for (let i = 0; i < 4; i++) {
        t.string(
          at + i,
          0.9,
          root + (i % 2 && !calm ? 7 : 0) + (root < 40 ? 12 : 0),
          { gain: 0.3, pan: -0.2, bright: 0.6 },
        );
        if (!calm) {
          [0.5, 0.75].forEach((k, j) =>
            notes.forEach((n, s) =>
              t.string(at + i + k + s * 0.012, 0.16, n, {
                gain: j ? 0.075 : 0.12,
                pan: -0.35,
                ring: 0.985,
              }),
            ),
          );
        } else if (i % 2) {
          notes.forEach((n, s) =>
            t.string(at + i + s * 0.05, 1.4, n, { gain: 0.1, pan: -0.35 }),
          );
        }
      }
      t.bass(at, 1.8, root - (root > 40 ? 12 : 0), { gain: 0.15, bright: 200 });
      t.bass(at + 2, 1.8, root - (root > 40 ? 12 : 0), {
        gain: 0.13,
        bright: 200,
      });
      // Le banjo roule, devant au début et à la fin
      if (!calm) {
        const front = part === 0 || part === 5;
        [0, 1, 2, 0, 1, 2, 0, 2, 1, 2, 0, 1, 2, 0, 1, 2].forEach((n, i) => {
          if (front || i % 2 === 0)
            t.string(
              at + i / 4,
              0.3,
              notes[n] + 12 + (front && i % 8 === 6 ? 12 : 0),
              {
                gain: front ? 0.15 : 0.075,
                pan: 0.4,
                bright: 0.9,
                ring: 0.988,
              },
            );
        });
        // Bottes et mains, au trot
        [0, 2].forEach((k) => t.kick(at + k, 0.5, 0.15));
        t.kick(at + 2.75, 0.25, 0.05);
        [1, 3].forEach((k) => t.clap(at + k, 0.42));
        for (let i = 0; i < 4; i++)
          [0.5, 0.75].forEach((k) => t.hat(at + i + k, 0.17, 0.03));
      } else {
        t.kick(at, 0.38, 0.1);
        t.tick(at + 1, false, 0.3);
        t.tick(at + 3, true, 0.3);
      }
      if (bar % 8 === 7)
        for (let i = 0; i < 6; i++) t.snare(at + 2.5 + i / 4, 0.08 + i * 0.03);
    }
    return t.mix({ delay: 0.75, feedback: 0.3, room: 0.4 });
  },

  /**
   * Le château : orgue, clavecin et choeur. Mesures : 0 clavecin seul, 8 clavecin et orgue,
   * 16 choeur et timbales, 24 la crypte, au calme, 32 tous ensemble.
   */
  gothique() {
    const t = new Track(92, 40);
    const [Cm, Ab, Fm, G, Eb, Db] = [
      [36, 60, 63, 67],
      [32, 60, 63, 68],
      [41, 60, 65, 68],
      [31, 59, 62, 67],
      [39, 58, 63, 67],
      [37, 61, 65, 68],
    ];
    const round = [Cm, Ab, Fm, G, Cm, Eb, Db, G];
    const crypt = [Cm, Cm, Db, Db, Cm, Ab, Fm, G];
    const air = [
      0, 72, 1, 1, 75, 0.5, 1.5, 74, 0.5, 2, 72, 1, 3, 79, 1, 4, 80, 1.5, 5.5,
      79, 0.5, 6, 75, 2, 8, 77, 1, 9, 80, 0.5, 9.5, 79, 0.5, 10, 77, 1, 11, 72,
      1, 12, 74, 1.5, 13.5, 75, 0.5, 14, 74, 1, 15, 71, 1, 16, 72, 1, 17, 75, 1,
      18, 79, 1, 19, 84, 1, 20, 82, 1.5, 21.5, 79, 0.5, 22, 75, 2, 24, 77, 1,
      25, 80, 1, 26, 85, 1, 27, 80, 1, 28, 79, 2, 30, 74, 1, 31, 71, 1,
    ];
    const hymn = [72, 75, 77, 74, 79, 82, 80, 79];
    [8, 32].forEach((bar) =>
      sing(bar * 4, air, (at, d, n) => t.harpsichord(at, d, n, { gain: 0.36 })),
    );
    for (let bar = 0; bar < 40; bar++) {
      const at = bar * 4;
      const part = Math.floor(bar / 8);
      const calm = part === 3;
      const [root, ...notes] = (calm ? crypt : round)[bar % 8];
      if (!calm) {
        // (un clavecin qui tourne, comme un escalier sans fin)
        [0, 1, 2, 3, 2, 1, 2, 1, 0, 1, 2, 3, 2, 3, 2, 1].forEach((n, i) => {
          const note = n === 3 ? notes[0] + 12 : notes[n];
          t.harpsichord(at + i / 4, 0.3, note, {
            gain: part === 0 ? 0.23 : 0.13,
            pan: -0.35,
          });
        });
      }
      t.organ(at, 3.95, [root + 12], {
        gain: part === 0 ? 0.066 : 0.082,
        bright: 0.4,
      });
      if (part === 1 || part === 4)
        t.organ(at, 3.9, notes, { gain: 0.034, bright: 0.8, pan: 0.15 });
      if (part === 2 || part === 4) {
        t.choir(at, 3.8, [hymn[bar % 8], notes[0]], {
          gain: part === 2 ? 0.06 : 0.045,
        });
        t.organ(
          at,
          3.9,
          notes.map((n) => n - 12),
          { gain: 0.022, bright: 0.3 },
        );
        t.timpani(at, root + 12 > 47 ? root : root + 12, 0.42);
        if (bar % 2)
          [2.5, 3, 3.5].forEach((k, i) =>
            t.timpani(at + k, 43, 0.16 + i * 0.07),
          );
      }
      if (calm) {
        t.choir(at, 3.9, [notes[0] - 12, notes[2] - 12], { gain: 0.055 });
        // Des gouttes, une à une
        [
          [0.5, 24],
          [2.25, 12],
          [3, 19],
        ].forEach(([k, up], i) =>
          t.harpsichord(
            at + k,
            1,
            notes[(bar + i) % 3] + (up === 19 ? 12 : up),
            { gain: 0.13, pan: i * 0.6 - 0.6 },
          ),
        );
        t.timpani(at, 36, 0.3);
      } else if (part) {
        for (let i = 0; i < 8; i++)
          t.bass(at + i / 2, 0.3, root + 12 > 47 ? root : root + 12, {
            gain: 0.12,
            bright: 500,
          });
      }
      if (bar % 4 === 0)
        t.bell(at, 60, { gain: calm || part === 0 ? 0.15 : 0.1, length: 6 });
    }
    return t.mix({ delay: 0.75, feedback: 0.25, room: 1 });
  },
};

function save(name, [left, right]) {
  // (un peu de chaleur, et rien au-dessus de la limite)
  let peak = 0;
  for (const side of [left, right])
    for (const v of side) peak = Math.max(peak, Math.abs(v));
  const bytes = Buffer.alloc(44 + left.length * 4);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(36 + left.length * 4, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(2, 22);
  bytes.writeUInt32LE(RATE, 24);
  bytes.writeUInt32LE(RATE * 4, 28);
  bytes.writeUInt16LE(4, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(left.length * 4, 40);
  const warm = (v) => (Math.tanh((v / peak) * 1.6) / Math.tanh(1.6)) * 0.5;
  for (let i = 0; i < left.length; i++) {
    bytes.writeInt16LE(Math.round(warm(left[i]) * 32767), 44 + i * 4);
    bytes.writeInt16LE(Math.round(warm(right[i]) * 32767), 46 + i * 4);
  }
  mkdirSync(DIR, { recursive: true });
  const wav = `${DIR}${name}.wav`;
  writeFileSync(wav, bytes);
  const mp3 = `${DIR}${name}.mp3`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", wav, "-b:a", "128k", mp3]);
  if (!process.argv.includes("--wav")) rmSync(wav);
  console.log(
    `${name} : ${(left.length / RATE).toFixed(1)} s, crête ${peak.toFixed(2)}`,
  );
}

const asked = process.argv.slice(2).filter((name) => name in TRACKS);
for (const name of asked.length ? asked : Object.keys(TRACKS))
  save(name, TRACKS[name]());
