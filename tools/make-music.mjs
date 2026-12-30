/**
 * Compose les musiques du jeu, sans aucun enregistrement : tout est calculé ici.
 *   node tools/make-music.mjs [neon|cowboy|gothique|bourbon|kurosaki|horloge|orage|mirage|sepulcre|karaoke]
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

  /** Un coup de fouet : l'air siffle, puis claque */
  whip(at, { gain = 0.4, pan = 0.3 } = {}) {
    const [air, snap] = [filter(), filter()];
    this.play(
      at - 0.14 / this.beat + this.bars * 4,
      0.45,
      (t) => {
        const rush = t < 0.14 ? (t / 0.14) ** 3 * 0.35 : 0;
        const crack =
          t < 0.14
            ? 0
            : Math.exp(-45 * (t - 0.14)) + 0.12 * Math.exp(-11 * (t - 0.14));
        const n = noise();
        return (
          air(n, 900 + 26000 * t, 2) * rush + snap(n, 1700, 1, true) * crack
        );
      },
      { gain, pan, wet: 0.5, echo: 0.15 },
    );
  }

  /** Une bande de cavaliers : « hé ! » */
  hey(at, midi = 55, gain = 0.16) {
    for (const [side, up] of [
      [-0.6, 0],
      [0.1, 0.13],
      [0.6, -0.12],
      [-0.2, 7],
    ]) {
      const v = saw(hz(midi + up));
      const [a, b, warm] = [filter(), filter(), filter()];
      this.play(
        at + (random() * 0.02) / this.beat,
        0.34,
        (t) => {
          const raw = v(1.05 - 0.25 * t) + noise() * 0.25;
          const env = Math.min(1, t / 0.02) * Math.exp(-7.5 * t);
          return (
            (a(raw, 560, 5) * 0.5 +
              b(raw, 1850, 6) * 0.35 +
              warm(raw, 500) * 0.3) *
            env
          );
        },
        { gain, pan: side, wet: 0.45 },
      );
    }
  }

  /** Tout ensemble. Les effets tournent deux fois : la fin de la boucle nourrit le début. */
  /** Piano droit : un marteau, des harmoniques un peu trop hautes qui s'éteignent */
  piano(at, beats, midi, { gain = 0.16, pan = -0.2 } = {}) {
    const freq = hz(midi);
    const hold = beats * this.beat;
    const parts = [1, 2, 3, 4, 5, 6, 7].map((n) => [
      TAU * freq * n * Math.sqrt(1 + 0.0006 * n * n),
      0.9 / n ** 1.15,
      1.6 + n * 0.9 + (midi - 50) * 0.04,
    ]);
    const knock = filter();
    this.play(
      at,
      Math.min(2.4, hold + 0.2),
      (t) => {
        const off = t < hold ? 1 : Math.exp(-22 * (t - hold));
        const ring = parts.reduce(
          (s, [w, v, d]) =>
            // (deux cordes à peine désaccordées : le son du bar)
            s +
            v *
              (Math.sin(w * t) + 0.6 * Math.sin(w * 1.0022 * t)) *
              Math.exp(-d * t),
          0,
        );
        return (
          (ring * 0.45 + knock(noise(), 1800) * 0.5 * Math.exp(-90 * t)) *
          Math.min(1, t * 700) *
          off
        );
      },
      { gain, pan, wet: 0.22 },
    );
  }

  /** Trompette bouchée : nasillarde, la sourdine s'ouvre et se ferme */
  trumpet(at, beats, midi, { gain = 0.12, from = midi, wah = 1 } = {}) {
    const length = beats * this.beat;
    const [mute, edge] = [filter(), filter()];
    const reed = saw(hz(midi));
    this.play(
      at,
      length + 0.08,
      (t) => {
        const slide = from + (midi - from) * Math.min(1, t / 0.06);
        const sway =
          0.18 *
          Math.min(1, Math.max(0, t - 0.22) * 4) *
          Math.sin(TAU * 5.6 * t);
        const x = reed(2 ** ((slide + sway - midi) / 12));
        const open = 1150 + 900 * wah * Math.sin(Math.min(1, t / 0.24) * 2.4);
        const env =
          Math.min(1, t * 70) *
          (0.75 + 0.25 * Math.exp(-9 * t)) *
          (t < length ? 1 : Math.exp(-50 * (t - length)));
        const low = mute(x, open, 3.4);
        return Math.tanh((low - edge(low, 420) * 0.8) * 1.5) * env;
      },
      { gain, pan: 0.22, wet: 0.3, echo: 0.12 },
    );
  }

  /** Contrebasse : une corde grave et le bois de la caisse */
  upright(at, beats, midi, { gain = 0.5 } = {}) {
    const f = filter();
    const freq = hz(midi);
    const reed = saw(freq);
    const hold = beats * this.beat;
    this.play(
      at,
      hold + 0.12,
      (t) => {
        const off = t < hold ? 1 : Math.exp(-28 * (t - hold));
        const body =
          Math.sin(TAU * freq * t) + 0.5 * Math.sin(TAU * 2 * freq * t);
        return (
          (body * 0.55 * Math.exp(-2.6 * t) +
            f(reed(), 180 + 1300 * Math.exp(-26 * t), 1.2) *
              0.7 *
              Math.exp(-5 * t) +
            noise() * 0.12 * Math.exp(-260 * t)) *
          Math.min(1, t * 260) *
          off
        );
      },
      { gain, pan: -0.05, wet: 0.08 },
    );
  }

  /** Les balais sur la caisse claire : un souffle qui tourne */
  brush(at, gain = 0.1, length = 0.12) {
    const f = filter();
    this.play(
      at,
      length * 3,
      (t) =>
        f(noise(), 3400, 0.7, true) *
        Math.min(1, t * 90) *
        Math.exp(-t / length),
      { gain, pan: 0.1, wet: 0.12 },
    );
  }

  /** Cymbale : du métal qui dure */
  ride(at, gain = 0.07) {
    const f = filter();
    this.play(
      at,
      0.7,
      (t) =>
        (f(noise(), 8200, 0.8, true) * 0.6 +
          Math.sin(TAU * 5230 * t) * 0.1 +
          Math.sin(TAU * 6870 * t) * 0.08) *
        (Math.exp(-28 * t) + 0.35 * Math.exp(-6 * t)),
      { gain, pan: 0.35 },
    );
  }

  /** Cordes serrées, piquées ou tenues */
  bow(at, beats, notes, { gain = 0.07, bite = 1, pan = 0.1 } = {}) {
    const length = beats * this.beat;
    for (const midi of notes) {
      const f = filter();
      const voices = [-0.005, -0.0015, 0.002, 0.0055].map((d) =>
        saw(hz(midi) * (1 + d)),
      );
      this.play(
        at,
        length + 0.18,
        (t) =>
          f(
            voices.reduce((s, v) => s + v(), 0),
            900 + 2600 * bite * Math.exp(-7 * t),
            0.8,
          ) *
          Math.min(1, t * 90) *
          (t < length ? 1 : Math.exp(-20 * (t - length))),
        { gain, pan, wet: 0.42 },
      );
    }
  }

  /** Cuivres graves qui mordent */
  brass(at, beats, notes, { gain = 0.11 } = {}) {
    const length = beats * this.beat;
    notes.forEach((midi, i) => {
      const f = filter();
      const [a, b] = [saw(hz(midi)), saw(hz(midi) * 1.005)];
      this.play(
        at,
        length + 0.2,
        (t) =>
          Math.tanh(
            f(
              a() + b(),
              300 + 2300 * Math.min(1, t / 0.07) * Math.exp(-2 * t),
              1,
            ),
          ) *
          Math.min(1, t * 45) *
          (t < length ? 1 : Math.exp(-16 * (t - length))),
        { gain, pan: i * 0.3 - 0.3, wet: 0.45 },
      );
    });
  }

  /** Des grelots, au loin */
  sleigh(at, gain = 0.06) {
    this.play(
      at,
      0.16,
      (t) =>
        [6100, 7350, 8420, 9730].reduce(
          (s, w, i) => s + Math.sin(TAU * w * t + i) * 0.25,
          0,
        ) *
          Math.exp(-26 * t) +
        noise() * 0.12 * Math.exp(-60 * t),
      { gain, pan: -0.45, wet: 0.3 },
    );
  }

  /** Un tuyau frappé */
  anvil(at, gain = 0.14) {
    this.play(
      at,
      0.8,
      (t) =>
        [612, 1407, 2293, 3711].reduce(
          (s, w, i) =>
            s + Math.sin(TAU * w * t) * 0.4 * Math.exp(-(5 + i * 5) * t),
          0,
        ) +
        noise() * 0.6 * Math.exp(-160 * t),
      { gain, pan: 0.45, wet: 0.5 },
    );
  }

  /** Un tom : de la peau qui descend */
  tom(at, midi = 40, gain = 0.4, pan = 0) {
    this.play(
      at,
      0.5,
      (t) =>
        Math.sin(TAU * hz(midi) * (t + 0.03 * (1 - Math.exp(-24 * t)))) *
          Math.exp(-8 * t) +
        noise() * 0.18 * Math.exp(-120 * t),
      { gain, pan, wet: 0.3 },
    );
  }

  /** Une onde qui chante : elle glisse d'une note à l'autre et tremble, seule dans le vide */
  wave(at, notes, { gain = 0.1, pan = -0.1 } = {}) {
    // (notes : [note, temps], d'un seul souffle)
    const turns = notes.map(([, beats]) => beats * this.beat);
    const length = turns.reduce((s, v) => s + v, 0);
    let phase = 0;
    let now = notes[0][0] - 3;
    this.play(
      at,
      length + 0.5,
      (t) => {
        let i = 0;
        let left = t;
        while (i < notes.length - 1 && left >= turns[i]) left -= turns[i++];
        now += (notes[i][0] - now) * (1 - Math.exp(-13 / RATE));
        const sway =
          0.32 * Math.min(1, left * 1.6) * Math.sin(TAU * 5.8 * t) +
          0.08 * Math.sin(TAU * 0.9 * t);
        phase += hz(now + sway) / RATE;
        const env =
          Math.min(1, t / 0.16) *
          (t < length ? 1 : Math.exp(-9 * (t - length)));
        return (
          (Math.sin(TAU * phase) +
            0.22 * Math.sin(TAU * 2 * phase) +
            0.09 * Math.sin(TAU * 3 * phase)) *
          env
        );
      },
      { gain, pan, wet: 0.65, echo: 0.3 },
    );
  }

  /** Le vent sur les dunes : un souffle qui monte, siffle et retombe */
  wind(at, beats, { gain = 0.1, pan = 0 } = {}) {
    const length = beats * this.beat;
    const [low, high] = [filter(), filter()];
    this.play(
      at,
      length,
      (t) => {
        const swell = Math.sin((Math.PI * t) / length) ** 2;
        const n = noise();
        const gust = 420 + 700 * swell + 160 * Math.sin(TAU * 0.6 * t);
        return (low(n, gust, 4) * 0.6 + high(n, gust * 2.4, 9) * 0.3) * swell;
      },
      { gain, pan, wet: 0.35 },
    );
  }

  /** Un tambour de main : la paume au milieu (grave), les doigts au bord (claquant) */
  palm(at, deep = true, gain = 0.4, pan = 0) {
    const f = filter();
    this.play(
      at,
      deep ? 0.5 : 0.16,
      (t) =>
        deep
          ? Math.sin(TAU * (74 * t + 1.4 * (1 - Math.exp(-34 * t)))) *
              Math.exp(-8 * t) +
            noise() * 0.12 * Math.exp(-200 * t)
          : f(noise(), 2500, 3) * 1.3 * Math.exp(-48 * t) +
            Math.sin(TAU * 415 * t) * 0.5 * Math.exp(-42 * t),
      { gain, pan, wet: deep ? 0.12 : 0.28, echo: deep ? 0 : 0.08 },
    );
  }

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
   * La Villa Sépulcre : une valse de série B, trop lente et un peu fausse. Un clavecin, un
   * orgue de salon, une scie musicale. Quarante-huit mesures à trois temps : 0 la maison
   * dort, 8 la valse, 16 l'orgue s'en mêle, 24 la cave (plus rien que des pas), 32 le grand
   * bal, 40 la valse s'éloigne.
   */
  sepulcre() {
    const t = new Track(102, 36);
    const chords = {
      Dm: [38, 57, 62, 65],
      Gm: [43, 58, 62, 67],
      A: [45, 57, 61, 67],
      Bb: [46, 58, 62, 65],
      Eb: [39, 58, 63, 67],
      Edim: [40, 58, 61, 67],
      Dhalf: [38, 56, 60, 65],
    };
    const waltz = "Dm Dm Eb A Gm Dm Edim A".split(" ");
    const ball = "Dm Bb Gm A Dm Eb Edim A".split(" ");
    const cellar = "Dm Dhalf Eb Eb Dm Dhalf Edim A".split(" ");
    // (la mélodie boite : le demi-ton du troisième temps n'arrive jamais où il faut)
    const air = [
      0, 74, 2, 2, 73, 1, 3, 74, 1, 4, 77, 1, 5, 81, 1, 6, 79, 1.5, 7.5, 75,
      0.5, 8, 70, 1, 9, 73, 2.6, 12, 79, 2, 14, 78, 1, 15, 77, 1, 16, 74, 1, 17,
      69, 1, 18, 70, 1, 19, 73, 1, 20, 76, 1, 21, 81, 2.4,
    ];
    const answer = [
      0, 81, 1, 1, 86, 1, 2, 85, 1, 3, 82, 2, 5, 81, 1, 6, 79, 1, 7, 82, 1, 8,
      86, 1, 9, 85, 2.6, 12, 86, 1.5, 13.5, 85, 0.5, 14, 86, 1, 15, 87, 2, 17,
      82, 1, 18, 79, 1, 19, 76, 1, 20, 73, 1, 21, 74, 2.4,
    ];
    const saw = (at, d, n) =>
      t.whistle(at, d, n, { from: n - 1.6, gain: 0.075 });
    const keys = (gain) => (at, d, n) => t.harpsichord(at, d, n, { gain });
    sing(8 * 3, air, keys(0.3));
    sing(16 * 3, air, keys(0.24));
    sing(16 * 3, answer, saw);
    sing(32 * 3, answer, keys(0.28));
    sing(32 * 3, answer, (at, d, n) =>
      t.organ(at, d * 0.94, [n - 12], { gain: 0.05, bright: 1.1, pan: 0.25 }),
    );
    sing(40 * 3, air, saw);
    for (let bar = 0; bar < 48; bar++) {
      const at = bar * 3;
      const part = Math.floor(bar / 8);
      const calm = part === 3;
      const names = calm ? cellar : part === 4 ? ball : waltz;
      const [root, ...notes] = chords[names[bar % 8]];
      const [sleepy, feast] = [part === 0 || part === 5, part === 4];
      // L'horloge du hall ne s'arrête jamais ; elle hésite, à la cave
      for (let i = 0; i < 3; i++) {
        t.tick(
          at + i + (calm && i === 2 ? 0.14 : 0),
          (bar + i) % 2 === 1,
          calm ? 0.3 : 0.17,
        );
      }
      t.organ(at, 2.95, [root], { gain: feast ? 0.09 : 0.066, bright: 0.35 });
      if (calm) {
        // Des pas dans l'eau, un souffle, et l'orgue qui cherche sa note
        t.timpani(at, root, 0.32);
        if (bar % 2) t.timpani(at + 1.5, root, 0.2);
        t.choir(at, 2.9, [notes[0] - 12, notes[1] - 12], { gain: 0.05 });
        [0.5, 1.75].forEach((k, i) =>
          t.harpsichord(at + k, 1, notes[(bar + i) % 3] + 24, {
            gain: 0.12,
            pan: i ? -0.7 : 0.7,
          }),
        );
        if (bar % 4 === 2) saw(at, 2.8, notes[2] + 13);
        continue;
      }
      // Un temps à la basse, deux au clavecin : la valse
      t.upright(at, 1.6, root, { gain: sleepy ? 0.3 : 0.46 });
      [1, 2].forEach((k) =>
        notes.forEach((n, i) =>
          t.harpsichord(at + k + i * 0.018, 0.5, n, {
            gain: sleepy ? 0.09 : 0.12,
            pan: -0.4,
          }),
        ),
      );
      if (part === 0) {
        // (une boîte à musique, au loin, dont il manque des dents)
        [0, 1, 2, 1].forEach((n, i) => {
          if ((bar * 4 + i) % 7 !== 3)
            t.harpsichord(at + i * 0.75, 0.4, notes[n] + 24, {
              gain: 0.09,
              pan: 0.5,
            });
        });
      }
      if (part === 2 || feast) {
        t.organ(at, 2.9, notes, { gain: 0.03, bright: 0.7, pan: 0.15 });
        [1, 2].forEach((k) => t.brush(at + k, 0.09));
        t.timpani(at, root < 41 ? root + 5 : root, feast ? 0.42 : 0.26);
      }
      if (feast) {
        t.choir(at, 2.9, [notes[1] + 12, notes[2]], { gain: 0.05 });
        [0, 1, 2, 3, 2, 1].forEach((n, i) =>
          t.harpsichord(
            at + i / 2,
            0.3,
            (n === 3 ? notes[0] + 12 : notes[n]) + 12,
            { gain: 0.1, pan: 0.45 },
          ),
        );
        if (bar % 8 === 7)
          [1, 1.5, 2, 2.25, 2.5, 2.75].forEach((k, i) =>
            t.timpani(at + k, 45, 0.16 + i * 0.05),
          );
      }
      if (bar % 8 === 0) t.bell(at, 50, { gain: 0.15, length: 6 });
    }
    // Le vent sous les portes, tout du long, et l'orage pour finir
    [0, 24, 72, 96].forEach((at, i) =>
      t.wind(at, 24, { gain: 0.05, pan: i % 2 ? 0.5 : -0.5 }),
    );
    return t.mix({ delay: 0.5, feedback: 0.3, room: 1 });
  },
  /**
   * La ville de western : une poursuite, menée à l'harmonica. L'accompagnement change à
   * chaque partie. Mesures : 0 appel, 8 harmonica au galop, 16 guitare et bottes, 24 banjo,
   * 32 harmonica et sifflet, 40 face-à-face, 48 tout le monde un ton plus haut.
   */
  cowboy() {
    const t = new Track(150, 64);
    const Em = [40, 55, 59, 64];
    const Am = [45, 57, 60, 64];
    const C = [36, 55, 60, 64];
    const D = [38, 57, 62, 66];
    const G = [43, 55, 59, 62];
    const B7 = [35, 57, 59, 63];
    const hunt = [Em, Em, C, D, Em, G, B7, Em];
    const boots = [Am, Am, Em, Em, C, D, B7, B7];
    const duel = [Em, Em, C, C, Am, Am, B7, B7];
    const parts = [duel, hunt, boots, hunt, hunt, duel, hunt, boots];
    // prettier-ignore
    const air = [0, 76, 0.5, 0.5, 79, 0.5, 1, 76, 0.5, 1.5, 74, 0.5, 2, 71, 1.5, 3.5, 74, 0.5, 4, 76, 2.5, 6.5, 74, 0.5, 7, 71, 0.5, 7.5, 69, 0.5, 8, 67, 0.5, 8.5, 72, 1, 9.5, 71, 0.5, 10, 72, 0.5, 10.5, 76, 1.5, 12, 74, 2, 14, 78, 1, 15, 74, 1, 16, 79, 0.5, 16.5, 78, 0.5, 17, 76, 1, 18, 71, 0.5, 18.5, 74, 0.5, 19, 76, 1, 20, 74, 1.5, 21.5, 71, 0.5, 22, 67, 1, 23, 71, 1, 24, 75, 1.5, 25.5, 78, 0.5, 26, 81, 1, 27, 78, 1, 28, 76, 3.4];
    // prettier-ignore
    const low = [0, 57, 0.5, 0.5, 57, 0.5, 1, 60, 0.5, 1.5, 64, 1, 2.5, 62, 0.5, 3, 60, 1, 4, 57, 3, 7, 55, 0.5, 7.5, 57, 0.5, 8, 52, 0.5, 8.5, 52, 0.5, 9, 55, 0.5, 9.5, 59, 1, 10.5, 57, 0.5, 11, 55, 1, 12, 52, 3, 15, 54, 1, 16, 55, 0.5, 16.5, 55, 0.5, 17, 60, 1, 18, 64, 1, 19, 60, 1, 20, 62, 0.5, 20.5, 62, 0.5, 21, 66, 1, 22, 69, 2, 24, 71, 1.5, 25.5, 69, 0.5, 26, 66, 1, 27, 63, 1, 28, 59, 3.4];
    // L'appel : trois notes qui montent et une plainte, puis la réponse
    // prettier-ignore
    const call = [0, 71, 0.5, 0.5, 74, 0.5, 1, 76, 4.5, 6, 74, 0.5, 6.5, 71, 1.5, 8, 72, 0.5, 8.5, 74, 0.5, 9, 76, 1, 10, 79, 4, 16, 81, 0.5, 16.5, 79, 0.5, 17, 76, 3, 20, 72, 1, 21, 76, 1, 22, 81, 2, 24, 78, 3, 27, 75, 1, 28, 71, 3.4];
    const harp =
      (gain, up = 0) =>
      (at, d, n) =>
        t.harmonica(at, d * 0.96, n + up, { gain });
    const twang =
      (gain, up = 0, pan = -0.3) =>
      (at, d, n) =>
        t.guitar(at, d, n + up, { gain, tremolo: 0.12, pan });
    sing(0, call, harp(0.12));
    sing(32, air, harp(0.12));
    sing(64, low, twang(0.46));
    sing(128, air, harp(0.12));
    sing(128, air, (at, d, n) => t.whistle(at, d, n + 12, { gain: 0.045 }));
    sing(128, air, twang(0.24, -12, -0.5));
    sing(160, call, harp(0.115));
    sing(192, air, harp(0.12, 2));
    sing(192, air, (at, d, n) =>
      t.whistle(at, d, n + 14, { from: n + 13, gain: 0.05 }),
    );
    sing(192, air, twang(0.24, -10, -0.5));
    sing(224, low, twang(0.46, 2));
    sing(224, [4, 81, 2.5, 12, 76, 3, 22, 81, 2, 28, 83, 3.4], harp(0.09, 2));
    for (let bar = 0; bar < 64; bar++) {
      const at = bar * 4;
      const part = bar >> 3;
      const turn = bar % 8;
      const up = part >= 6 ? 2 : 0;
      const [root, ...notes] = parts[part][turn].map((n) => n + up);
      const deep = root > 41 ? root - 12 : root;
      const strum = (k, hold, gain) =>
        notes.forEach((n, s) =>
          t.string(at + k + s * 0.014, hold, n, {
            ...{ gain, pan: -0.35, ring: hold > 0.3 ? 0.994 : 0.985 },
          }),
        );
      const last = turn === 7;
      if (part === 0 || part === 5) {
        // Tension : une seule note de guitare qui trépigne, et l'horloge
        for (let i = 0; i < 16; i++) {
          t.string(at + i / 4, 0.2, deep + 12, {
            ...{ gain: (i % 4 ? 0.13 : 0.24) * (turn < 4 ? 0.8 : 1.1) },
            ...{ pan: -0.3, bright: 0.7, ring: 0.98 },
          });
        }
        t.bass(at, 3.8, deep, { gain: 0.15, bright: 300 });
        for (let i = 0; i < 4; i++) t.tick(at + i, i % 2 === 1, 0.36);
        t.kick(at, 0.5, 0.2);
        t.kick(at + 0.5, 0.3, 0.1);
        if (turn % 2 === 1) t.whip(at + 2);
        if (turn % 4 === 0) t.bell(at, 52, { gain: 0.14, length: 5 });
        if (turn >= 4) {
          // (la charge approche)
          for (let i = 0; i < 16; i++) {
            t.snare(
              at + i / 4,
              (0.03 + (turn - 4) * 0.035) * (i % 4 ? 0.6 : 1.3),
            );
          }
          [2, 2.75, 3.5].forEach((k) => t.kick(at + k, 0.36, 0.1));
        }
        continue;
      }
      if (part === 2 || part === 7) {
        // Bottes, mains et « hé ! » : lourd, à contretemps
        [0, 0.5, 2, 2.5].forEach((k, i) =>
          t.kick(at + k, i % 2 ? 0.4 : 0.6, 0.2),
        );
        [1, 3].forEach((k) => {
          t.clap(at + k, 0.5);
          t.snare(at + k, 0.26);
        });
        if (turn % 2) t.hey(at + 3, 52 + up);
        if (turn % 4 === 3) t.hey(at + 1, 52 + up);
        [0, 0.75, 1.5, 2, 2.75, 3.5].forEach((k) =>
          t.bass(at + k, 0.45, deep, { gain: 0.2, bright: 600 }),
        );
        strum(1, 0.5, 0.14);
        strum(3, 0.5, 0.14);
        if (part === 7) strum(3.5, 0.2, 0.1);
        for (let i = 0; i < 8; i++)
          t.hat(at + i / 2, i % 2 ? 0.16 : 0.08, 0.03);
      } else if (part === 3) {
        // Le banjo seul devant, d'abord sans batterie
        const roll = [0, 1, 2, 3, 1, 2, 0, 2, 3, 2, 1, 2, 0, 1, 3, 2];
        roll.forEach((n, i) => {
          const note = n === 3 ? notes[turn % 2 ? 0 : 1] + 24 : notes[n] + 12;
          t.string(at + i / 4, 0.3, note, {
            ...{
              gain: i % 3 ? 0.3 : 0.4,
              pan: 0.2,
              bright: 0.9,
              ring: 0.989,
            },
          });
        });
        [0, 2].forEach((k) =>
          t.bass(at + k, 0.7, deep + (k ? 7 : 0), { gain: 0.19 }),
        );
        [0, 1, 2, 3].forEach((k) => t.kick(at + k, 0.45, 0.1));
        [0.5, 1.5, 2.5, 3.5].forEach((k) =>
          t.clap(at + k, turn < 4 ? 0.32 : 0.46),
        );
        if (turn >= 4) strum(1, 0.2, 0.1);
      } else {
        // Au galop : la caisse roule comme un train, l'accent se déplace
        const accents = turn % 2 ? [2, 5, 8, 10, 13] : [2, 6, 10, 14];
        for (let i = 0; i < 16; i++) {
          t.snare(at + i / 4, accents.includes(i) ? 0.3 : 0.07);
        }
        (turn % 2 ? [0, 1.5, 2, 3.25] : [0, 1, 2, 3]).forEach((k) =>
          t.kick(at + k, 0.5, 0.2),
        );
        const walk = [0, 7, 12, 7];
        walk.forEach((n, i) =>
          t.bass(at + i, 0.7, deep + (last ? [0, 3, 5, 7][i] : n), {
            gain: 0.2,
          }),
        );
        [0.5, 0.75, 1.5, 2.5, 2.75, 3.5].forEach((k) =>
          strum(k, 0.18, k % 1 === 0.75 ? 0.1 : 0.17),
        );
        if (turn % 4 === 0) t.whip(at, { gain: 0.32 });
        if (part >= 4 && turn % 2 === 1) t.hey(at + 3.5, 52 + up, 0.12);
      }
      // Un roulement différent pour sortir de chaque partie
      if (last) {
        const hits = [
          [2, 2.5, 3, 3.25, 3.5, 3.75],
          [2.5, 2.75, 3, 3.5],
          [2, 2.33, 2.67, 3, 3.33, 3.67],
        ][part % 3];
        hits.forEach((k, i) => {
          t.snare(at + k, 0.2 + i * 0.03);
          t.timpani(at + k, 47 - i, 0.2);
        });
      }
    }
    return t.mix({ delay: 0.75, feedback: 0.28, room: 0.45 });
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

  /**
   * Les ruelles : un swing nerveux, contrebasse, piano de bar et trompette bouchée.
   * Mesures : 0 on marche dans l'ombre, 8 la trompette, 16 le pont au piano, 24 trompette et
   * piano, 32 tout s'arrête sauf les coups, 40 la course, 48 le thème plus haut, 56 retour.
   */
  bourbon() {
    const t = new Track(184, 64);
    /** Les croches boitent : la deuxième arrive en retard */
    const sw = (k) => Math.floor(k) + (k % 1 === 0.5 ? 0.63 : k % 1);
    const [Dm, Bb, Em, A7] = [
      [38, 57, 60, 65, 71],
      [34, 56, 60, 62, 65],
      [40, 55, 58, 62, 67],
      [33, 55, 58, 61, 65],
    ];
    const [Gm, C7, F] = [
      [31, 58, 62, 65, 69],
      [36, 58, 62, 64, 69],
      [41, 57, 60, 64, 67],
    ];
    const vamp = [Dm, Dm, Bb, A7, Dm, Dm, Em, A7];
    const head = [Dm, Dm, Gm, Gm, Bb, A7, Dm, A7];
    const link = [Gm, C7, F, Bb, Em, A7, Dm, A7];
    const parts = [vamp, head, link, head, vamp, link, head, vamp];
    // prettier-ignore
    const air = [0, 74, 0.5, 0.5, 77, 0.5, 1, 81, 1.5, 2.5, 80, 0.5, 3, 79, 0.5, 3.5, 77, 0.5, 4, 74, 1.5, 6.5, 69, 0.5, 7, 72, 0.5, 7.5, 74, 0.5, 8, 79, 1, 9.5, 77, 0.5, 10, 74, 0.5, 10.5, 70, 2, 13, 74, 0.5, 13.5, 77, 0.5, 14, 79, 1.5, 16, 80, 2, 18.5, 79, 0.5, 19, 77, 0.5, 19.5, 74, 0.5, 20, 76, 1, 21.5, 73, 0.5, 22, 70, 0.5, 22.5, 69, 1, 24, 74, 2.5, 28, 69, 0.5, 28.5, 70, 0.5, 29, 73, 0.5, 29.5, 76, 0.5, 30, 79, 1];
    // prettier-ignore
    const keys = [0, 70, 0.5, 0.5, 74, 0.5, 1, 77, 0.5, 1.5, 81, 1, 3, 79, 0.5, 3.5, 77, 0.5, 4, 76, 1, 5.5, 74, 0.5, 6, 72, 0.5, 6.5, 70, 1, 8, 69, 0.5, 8.5, 72, 0.5, 9, 76, 0.5, 9.5, 79, 1.5, 11.5, 77, 0.5, 12, 74, 1.5, 14, 77, 0.5, 14.5, 80, 1, 16, 79, 0.5, 16.5, 82, 0.5, 17, 79, 0.5, 17.5, 76, 0.5, 18, 74, 1.5, 20, 73, 0.5, 20.5, 76, 0.5, 21, 79, 0.5, 21.5, 81, 1.5, 24, 82, 0.5, 24.5, 81, 0.5, 25, 77, 0.5, 25.5, 74, 1.5, 28, 73, 0.5, 28.5, 74, 0.5, 29, 76, 0.5, 29.5, 79, 0.5, 30, 81, 1];
    // prettier-ignore
    const growl = [2, 69, 0.5, 2.5, 72, 0.5, 3, 74, 1, 10, 74, 0.5, 10.5, 77, 0.5, 11, 80, 1, 18, 82, 0.5, 18.5, 81, 0.5, 19, 77, 1, 26, 70, 0.5, 26.5, 73, 0.5, 27, 76, 0.5, 27.5, 79, 2];
    const horn =
      (gain, up = 0) =>
      (at, d, n) =>
        t.trumpet(sw(at), d * 0.86, n + up, {
          ...{ gain, wah: d > 1 ? 1 : 0.5, from: d >= 1 ? n + up - 1 : n + up },
        });
    const bar88 =
      (gain, up = 0) =>
      (at, d, n) => {
        t.piano(sw(at), d * 0.9, n + up, { gain });
        if (d >= 1) t.piano(sw(at), d * 0.9, n + up - 12, { gain: gain * 0.6 });
      };
    sing(32, air, horn(0.2));
    sing(64, keys, bar88(0.24));
    sing(96, air, horn(0.18));
    sing(96, growl, bar88(0.18));
    sing(128, growl, horn(0.23));
    sing(160, keys, bar88(0.25, 12));
    sing(192, air, horn(0.2, 3));
    sing(192, keys, bar88(0.13, 3));
    sing(224, growl, horn(0.13, -12));
    for (let bar = 0; bar < 64; bar++) {
      const at = bar * 4;
      const part = bar >> 3;
      const turn = bar % 8;
      const up = part === 6 ? 3 : 0;
      const [root, ...notes] = parts[part][turn].map((n) => n + up);
      const [next] = parts[(part + (turn === 7 ? 1 : 0)) % 8][(turn + 1) % 8];
      const chord = (k, d, gain) =>
        notes.forEach((n, i) =>
          t.piano(at + sw(k), d, n, { gain, pan: i * 0.12 - 0.5 }),
        );
      if (part === 4) {
        // Tout le monde retient son souffle : trois coups, puis la trompette seule
        [0, 1.5].forEach((k) => {
          chord(k, 0.3, 0.13);
          t.upright(at + sw(k), 0.4, root < 36 ? root + 12 : root, {
            gain: 0.52,
          });
          t.snare(at + sw(k), 0.2);
          t.kick(at + sw(k), 0.45, 0.1);
        });
        [1, 3].forEach((k) => t.clap(at + k, 0.13));
        if (turn % 4 === 3)
          for (let i = 0; i < 6; i++) t.snare(at + 2 + i / 3, 0.08 + i * 0.035);
        continue;
      }
      // La contrebasse marche : l'accord, puis un pas vers le suivant
      const low = root < 34 ? root + 12 : root;
      const minor = notes.some((n) => (n - root) % 12 === 3) ? 3 : 4;
      const walk =
        turn % 2
          ? [0, 7, 12, next + up > root ? 11 : 13]
          : [0, minor, 7, next + up > root ? 8 : 6];
      walk.forEach((n, i) => {
        t.upright(at + i, 0.86, low + n, { gain: i % 2 ? 0.42 : 0.49 });
        if (part === 5 && i % 2)
          t.upright(at + sw(i + 0.5), 0.3, low + n, { gain: 0.28 });
      });
      // Balais et cymbale : ding, ding-e-ding
      const soft = part === 0 || part === 7;
      [0, 1, 1.5, 2, 3, 3.5].forEach((k) =>
        t.ride(at + sw(k), (soft ? 0.09 : 0.15) * (k % 1 ? 0.7 : 1)),
      );
      for (let i = 0; i < 4; i++)
        t.brush(at + i, i % 2 ? 0.24 : 0.12, i % 2 ? 0.09 : 0.16);
      [1, 3].forEach((k) => t.hat(at + k, 0.14, 0.03, -0.3));
      if (soft) {
        // Des doigts qui claquent dans la rue vide
        [1, 3].forEach((k) => t.clap(at + k, 0.17));
        if (turn % 2) chord(turn % 4 === 1 ? 2.5 : 1.5, 0.35, 0.085);
        if (turn === 6 || turn === 2)
          t.bell(at + 1, 62, { gain: 0.045, length: 4 });
      } else {
        t.kick(at, 0.34, 0.1);
        t.kick(at + 2, 0.26, 0.1);
        // Le piano pousse, jamais deux fois au même endroit
        const stabs = [
          [1.5, 3],
          [0.5, 2.5],
          [1, 3.5],
          [1.5, 2.5, 3.5],
        ][turn % 4];
        if (part !== 2)
          stabs.forEach((k) => chord(k, 0.28, part === 5 ? 0.1 : 0.085));
        if (part >= 5) [1.5, 3.5].forEach((k) => t.snare(at + sw(k), 0.15));
      }
      if (turn === 7) {
        // Un roulement pour tourner la page
        const hits = part % 2 ? [2, 2.33, 2.67, 3, 3.33, 3.67] : [2.5, 3, 3.5];
        hits.forEach((k, i) =>
          t.snare(at + (k % 1 === 0.5 ? sw(k) : k), 0.12 + i * 0.04),
        );
        if (part === 5) t.tom(at + 3.5, 43, 0.4, -0.2);
      }
    }
    return t.mix({ delay: 0.66, feedback: 0.2, room: 0.4 });
  },

  /**
   * La tour : un film d'action, un soir de Noël. Mesures : 0 la ronde du gardien, 8 les
   * cordes, 16 l'assaut, 24 l'étage vide, 32 la montée, 40 le thème, 48 le combat, 56 la fuite.
   */
  kurosaki() {
    const t = new Track(132, 64);
    const [Cm, Ab, Fm, G, Db, Bb] = [
      [36, 60, 63, 67],
      [32, 60, 63, 68],
      [29, 60, 65, 68],
      [31, 59, 62, 67],
      [37, 61, 65, 68],
      [34, 58, 62, 65],
    ];
    const prowl = [Cm, Cm, Cm, Db, Cm, Cm, Ab, G];
    const raid = [Cm, Cm, Ab, Ab, Fm, Fm, Db, G];
    const theme = [Cm, Ab, Bb, Cm, Fm, Cm, Db, G];
    const parts = [prowl, raid, raid, prowl, prowl, theme, raid, theme];
    // prettier-ignore
    const air = [0, 72, 1.5, 1.5, 74, 0.5, 2, 75, 2, 4, 79, 3, 7, 77, 0.5, 7.5, 75, 0.5, 8, 74, 1.5, 9.5, 75, 0.5, 10, 77, 1, 11, 74, 1, 12, 72, 3.5, 16, 77, 1.5, 17.5, 79, 0.5, 18, 80, 2, 20, 84, 2.5, 22.5, 82, 0.5, 23, 79, 1, 24, 80, 1.5, 25.5, 77, 0.5, 26, 73, 2, 28, 74, 2, 30, 71, 1, 31, 74, 1];
    // Un petit air de fête, mais en mineur
    // prettier-ignore
    const carol = [0, 84, 1, 1, 84, 0.5, 1.5, 86, 0.5, 2, 87, 1, 3, 84, 1, 4, 91, 1, 5, 87, 1, 6, 84, 2, 8, 85, 1, 9, 85, 0.5, 9.5, 87, 0.5, 10, 89, 1, 11, 85, 1, 12, 83, 1, 13, 86, 1, 14, 79, 2];
    const chime = (gain) => (at, d, n) => t.bell(at, n, { gain, length: 1.8 });
    sing(16, carol, chime(0.075));
    sing(96, carol, chime(0.095));
    sing(112, carol, chime(0.095));
    const lead = (gain, up) => (at, d, n) => {
      t.bow(at, d * 0.94, [n + up, n + up - 12], { gain, bite: 0.7 });
    };
    sing(160, air, lead(0.062, 0));
    sing(160, air, (at, d, n) =>
      t.brass(at, d * 0.9, [n - 12], { gain: 0.13 }),
    );
    sing(224, air, lead(0.066, 0));
    sing(224, air, (at, d, n) => t.lead(at, d * 0.9, n + 12, { gain: 0.04 }));
    for (let bar = 0; bar < 64; bar++) {
      const at = bar * 4;
      const part = bar >> 3;
      const turn = bar % 8;
      const [root, ...notes] = parts[part][turn];
      const last = turn === 7;
      const calm = part === 3;
      if (calm) {
        // L'étage vide : la ventilation, des grelots, un pas de trop
        t.pad(at, 4, notes, { gain: 0.03, cutoff: 700, attack: 1, wet: 0.8 });
        t.bass(at, 3.6, root, { gain: 0.2, bright: 160 });
        for (let i = 0; i < 4; i++) t.sleigh(at + i, i % 2 ? 0.14 : 0.22);
        [1.5, 3.5].forEach((k) => t.sleigh(at + k, 0.08));
        t.kick(at, 0.4, 0.1);
        t.kick(at + 0.5, 0.26, 0.1);
        if (turn % 4 === 3) t.anvil(at + 2.5, 0.11);
        continue;
      }
      // La basse trépigne en doubles croches, l'accent se déplace
      const accents = [
        [0, 3, 6, 10, 12],
        [0, 3, 7, 10, 14],
      ][turn % 2];
      const heavy = part === 6;
      for (let i = 0; i < 16; i++) {
        if (heavy && i % 2) continue;
        const loud = accents.includes(i);
        t.bass(
          at + i / 4,
          0.2,
          root + (loud && i > 8 ? 12 : 0) + (root < 33 ? 12 : 0),
          {
            gain: (loud ? 0.18 : 0.095) * (part === 0 ? 0.85 : 1),
            bright: loud ? 1500 : 500,
          },
        );
      }
      if (part === 0) {
        t.kick(at, 0.5, 0.2);
        for (let i = 0; i < 4; i++) t.tick(at + i, i % 2 === 1, 0.2);
        for (let i = 0; i < 8; i++) t.hat(at + i / 2, i % 2 ? 0.1 : 0.05, 0.02);
        if (turn % 4 === 1) t.anvil(at + 3, 0.09);
        if (turn % 2 === 0)
          t.pad(at, 8, notes, { gain: 0.02, cutoff: 800, attack: 2 });
      } else if (part === 4) {
        // La montée : tout s'accélère, demi-ton par demi-ton
        const step = turn >> 1;
        t.kick(at, 0.6, 0.3);
        t.kick(at + 2, 0.6, 0.3);
        for (let i = 0; i < 16; i++) {
          t.snare(at + i / 4, (0.03 + turn * 0.022) * (i % 4 ? 0.6 : 1.3));
          if (i % 2 === 0)
            t.bow(at + i / 4, 0.16, [60 + step, 63 + step], {
              gain: 0.04 + turn * 0.004,
            });
        }
        if (turn % 2)
          t.brass(at + 2, 1.6, [48 + step, 55 + step], { gain: 0.1 });
      } else {
        const kicks = heavy
          ? [0, 0.75, 2.5]
          : turn % 2
            ? [0, 1.5, 2, 3.25]
            : [0, 0.75, 2, 2.75];
        kicks.forEach((k) => t.kick(at + k, 0.58, 0.4));
        (heavy ? [2] : [1, 3]).forEach((k) => {
          t.snare(at + k, 0.46);
          t.clap(at + k, 0.2);
        });
        for (let i = 0; i < 16; i++)
          t.hat(
            at + i / 4,
            i % 4 === 2 ? 0.13 : 0.05,
            i % 4 === 2 ? 0.05 : 0.02,
          );
        if (part !== 5) {
          // Les cordes courent, sur un motif boiteux
          const run = [0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 1, 2, 1];
          for (let i = 0; i < 16; i++)
            if (part !== 1 || i % 2 === 0 || turn > 3)
              t.bow(at + i / 4, 0.17, [notes[run[i]] + (part === 7 ? 0 : 12)], {
                gain: i % 3 ? 0.045 : 0.075,
                pan: -0.35,
              });
        }
        if (part === 2 || heavy)
          (turn % 2 ? [0, 2.5] : [0, 1.5]).forEach((k) =>
            t.brass(
              at + k,
              heavy ? 1.1 : 0.5,
              [root + 12, root + 19, notes[1]],
              { gain: 0.11 },
            ),
          );
        if (heavy)
          [0.5, 1, 1.5, 3, 3.5].forEach((k, i) =>
            t.tom(at + k, 45 - i * 2, 0.34, i * 0.3 - 0.6),
          );
        if (turn % 4 === 2) t.anvil(at + 3.5, 0.14);
        if (part === 5 || part === 7) {
          t.pad(at, 4, notes, { gain: 0.022, cutoff: 1500, attack: 0.2 });
          for (let i = 0; i < 4; i++) t.sleigh(at + i, 0.1);
        }
      }
      if (last && part !== 4) {
        [2, 2.5, 3, 3.25, 3.5, 3.75].forEach((k, i) =>
          t.tom(at + k, 50 - i * 2, 0.32 + i * 0.03, 0.5 - i * 0.2),
        );
      }
      if (turn === 0 && part > 0) t.timpani(at, 36, 0.4);
    }
    return t.mix({ delay: 0.75, feedback: 0.25, room: 0.6 });
  },

  /** Planète K : un désert qui n'est pas le nôtre, et quelqu'un derrière la dune */
  /**
   * Karaoké-chō : la ville la nuit, en variété légère. Basse qui claque, piano électrique,
   * cuivres, et un refrain qu'on chante faux après minuit.
   */
  karaoke() {
    const t = new Track(118, 64);
    // La montée des tubes de karaoké : IV, V, iii, vi
    const [F, G, Em, Am, Dm, E, C] = [
      [29, 60, 64, 65, 69],
      [31, 59, 62, 65, 67],
      [28, 59, 62, 64, 67],
      [33, 60, 64, 67, 69],
      [26, 60, 62, 65, 69],
      [28, 59, 62, 64, 68],
      [36, 60, 64, 67, 71],
    ];
    const verse = [Am, Dm, G, C, F, Dm, E, Am];
    const rise = [F, G, Em, Am, Dm, E, F, G];
    const hook = [F, G, Em, Am, F, G, Am, C];
    const parts = [verse, verse, rise, hook, verse, rise, hook, hook];
    // prettier-ignore
    const air = [0, 76, 1, 1, 77, 0.5, 1.5, 76, 0.5, 2, 72, 1.5, 3.5, 74, 1.5, 5, 71, 1, 6, 67, 2, 8, 71, 1, 9, 72, 0.5, 9.5, 74, 1.5, 11, 71, 1, 12, 72, 3, 16, 76, 1, 17, 77, 0.5, 17.5, 79, 1.5, 19, 81, 1, 20, 79, 1.5, 21.5, 77, 0.5, 22, 74, 2, 24, 76, 2, 26, 72, 1, 27, 69, 1, 28, 72, 1.5, 29.5, 74, 0.5, 30, 76, 2];
    // prettier-ignore
    const murmur = [0.5, 69, 0.5, 1, 72, 1, 2.5, 71, 0.5, 3, 69, 1, 4.5, 65, 0.5, 5, 69, 1.5, 7, 67, 1, 8.5, 67, 0.5, 9, 71, 1, 10.5, 69, 0.5, 11, 67, 1, 12, 64, 2.5, 16.5, 65, 0.5, 17, 69, 1, 18.5, 72, 0.5, 19, 69, 1, 20.5, 69, 0.5, 21, 65, 1.5, 24.5, 68, 0.5, 25, 71, 1, 26.5, 74, 0.5, 27, 71, 1, 28, 72, 3];
    const soft = (at, d, n) => t.trumpet(at, d * 0.9, n, { gain: 0.075 });
    sing(32, murmur, soft);
    sing(128, murmur, (at, d, n) => t.whistle(at, d * 0.92, n + 12));
    for (const at of [96, 192, 224]) {
      sing(at, air, (b, d, n) => t.lead(b, d * 0.94, n, { gain: 0.105 }));
      sing(at, air, (b, d, n) =>
        t.bell(b, n + 12, { gain: 0.03, length: 0.8 }),
      );
    }
    sing(224, air, (b, d, n) => t.brass(b, d * 0.9, [n - 12], { gain: 0.09 }));
    for (let bar = 0; bar < 64; bar++) {
      const at = bar * 4;
      const part = bar >> 3;
      const turn = bar % 8;
      const [root, ...notes] = parts[part][turn];
      const [chorus, lift] = [[3, 6, 7].includes(part), [2, 5].includes(part)];
      const low = root < 30 ? root + 12 : root;
      // La basse : le pouce sur le temps, l'octave qui claque à contretemps
      const walk = chorus
        ? [0, 0.75, 1.5, 2, 2.75, 3.5]
        : [0, 1.5, 2, 2.75, 3.5];
      walk.forEach((k, i) =>
        t.bass(at + k, i % 2 ? 0.2 : 0.42, low + (i % 2 ? 12 : 0), {
          ...{ gain: i % 2 ? 0.17 : 0.26, bright: i % 2 ? 2300 : 1200 },
        }),
      );
      // Le piano électrique, en l'air
      (turn % 2 ? [0.5, 1.5, 3] : [0, 1.5, 2.5]).forEach((k) =>
        notes.forEach((n, i) => {
          t.piano(at + k, 0.4, n, { gain: 0.05, pan: -0.35 + i * 0.08 });
          t.bell(at + k, n, { gain: 0.014, length: 0.7 });
        }),
      );
      t.pad(at, 4, notes.slice(0, 3), {
        ...{ gain: chorus ? 0.024 : 0.015, cutoff: 1500, attack: 0.25 },
      });
      // Une guitare qui gratte
      for (let i = 0; i < 16; i++) {
        if ([2, 3, 6, 10, 11, 14].includes(i) && part > 0) {
          const n = notes[i % notes.length] + 12;
          t.pluck(at + i / 4, n, {
            ...{ gain: 0.032, pan: 0.45, cutoff: 3400, length: 0.1, echo: 0.1 },
          });
        }
      }
      if (part > 0 || turn > 3) {
        (chorus ? [0, 1, 2, 3] : [0, 1.75, 2]).forEach((k) =>
          t.kick(at + k, 0.5, 0.3),
        );
        [1, 3].forEach((k) => {
          t.snare(at + k, chorus ? 0.36 : 0.28);
          t.clap(at + k, chorus ? 0.2 : 0.1);
        });
      }
      for (let i = 0; i < 16; i++) {
        const open = i % 4 === 2;
        t.hat(at + i / 4, open ? 0.1 : i % 2 ? 0.03 : 0.05, open ? 0.06 : 0.02);
      }
      if (lift) {
        t.bow(at, 3.8, notes.slice(1, 3), { gain: 0.03, bite: 0.5, pan: 0.3 });
        t.organ(at, 3.8, notes.slice(0, 3), { gain: 0.012 });
      }
      if (chorus || (lift && turn > 5)) {
        (turn % 2 ? [0, 0.75, 3.5] : [1.5, 2.25]).forEach((k) =>
          t.brass(at + k, 0.3, notes.slice(1), { gain: 0.05 }),
        );
      }
      if (turn === 7) {
        [2.5, 2.75, 3, 3.25, 3.5, 3.75].forEach((k, i) =>
          t.tom(at + k, 52 - i * 2, 0.24 + i * 0.03, 0.5 - i * 0.2),
        );
        for (let i = 0; i < 8; i++) {
          t.bell(at + 2 + i / 4, 72 + [0, 2, 4, 7, 9, 12, 14, 16][i], {
            ...{ gain: 0.03, length: 1 },
          });
        }
      }
    }
    return t.mix({ delay: 0.75, feedback: 0.3, room: 0.7 });
  },

  mirage() {
    const t = new Track(108, 40);
    // ré, mi bémol, fa dièse, sol, la, si bémol, do : le pas d'une caravane inquiète
    const RIFF = [
      ...[
        [0, 0.75, 38],
        [0.75, 0.25, 38],
        [1.5, 0.5, 39],
      ],
      ...[
        [2, 0.75, 42],
        [3, 0.5, 39],
        [3.5, 0.5, 38],
      ],
    ];
    const TWANG = [
      [
        [0, 1.5, 50],
        [1.5, 0.5, 51],
        [2, 1, 54],
        [3, 1, 51],
      ],
      [
        [0, 2.5, 50],
        [3, 0.5, 48],
        [3.5, 0.5, 50],
      ],
      [
        [0, 1.5, 55],
        [1.5, 0.5, 54],
        [2, 1, 51],
        [3, 1, 54],
      ],
      [
        [0, 3, 50],
        [3, 0.5, 46],
        [3.5, 0.5, 48],
      ],
    ];
    const CALL = [
      [
        [69, 3],
        [70, 1],
        [69, 1.5],
        [66, 0.5],
        [67, 2],
      ],
      [
        [66, 1.5],
        [63, 0.5],
        [62, 5],
      ],
      [
        [74, 2.5],
        [75, 0.5],
        [74, 1],
        [72, 1],
        [70, 1],
        [69, 2],
      ],
      [
        [67, 1],
        [66, 1],
        [63, 1],
        [62, 4.5],
      ],
    ];
    const GLASS = [74, 81, 78, 75, 86, 81, 79, 75];
    for (let bar = 0; bar < t.bars; bar++) {
      const at = bar * 4;
      const part = Math.floor(bar / 4);
      const turn = bar % 4;
      const quiet = part === 0 || part === 5;
      const full = part === 3 || part === 4 || part >= 8;
      const away = turn === 2 && !quiet ? 1 : 0;

      // la terre : un bourdon, et le vent
      if (turn === 0) {
        t.pad(at, 16, [26, 38, 45], { gain: 0.03, cutoff: 420, attack: 2.5 });
        t.wind(at, 14, {
          gain: quiet ? 0.3 : 0.14,
          pan: part % 2 ? 0.5 : -0.5,
        });
      }
      if (!quiet) {
        for (const [k, long, midi] of RIFF)
          t.bass(at + k, long * 0.85, midi + away, { gain: 0.3, bright: 700 });
      } else if (turn % 2 === 0) {
        t.timpani(at, 38, 0.4);
        t.timpani(at + 2.5, 39, 0.24);
      }

      // les tambours : la caravane, puis le galop
      if (part > 0 && part !== 5) {
        for (const k of [0, 1.5, 2]) t.palm(at + k, true, 0.34);
        for (const k of [0.75, 1, 2.75, 3, 3.5])
          t.palm(at + k, false, 0.3, k % 1 ? 0.4 : -0.3);
        for (let i = 0; i < 8; i++) t.sleigh(at + i / 2, i % 2 ? 0.05 : 0.025);
      } else {
        t.palm(at, true, 0.32);
        t.palm(at + 2.75, false, 0.16, 0.4);
        t.palm(at + 3, false, 0.2, -0.3);
      }
      if (full || part === 7) {
        for (const k of [0, 2]) t.kick(at + k, 0.42, 0.3);
        for (const k of [1, 3]) t.clap(at + k, 0.2);
        for (let i = 0; i < 16; i++)
          t.hat(at + i / 4, i % 4 === 2 ? 0.07 : 0.032, 0.03, 0.35);
      }
      if (turn === 3 && part % 2 === 1)
        [2, 2.5, 2.75, 3, 3.25, 3.5, 3.75].forEach((k, i) =>
          t.tom(at + k, 50 - i * 2, 0.16 + i * 0.02, 0.6 - i * 0.2),
        );

      // du verre qui tinte : ce qui n'est pas d'ici
      if (part >= 1)
        for (let i = 0; i < 8; i++) {
          if ((i * 3 + bar) % 8 > (full ? 5 : 3)) continue;
          t.pluck(at + i / 2, GLASS[(i + turn * 3) % 8] + away, {
            ...{ gain: 0.042, cutoff: 4200, length: 0.4, echo: 0.6 },
            pan: i % 2 ? 0.7 : -0.7,
          });
        }
      if (quiet && turn % 2 === 1) t.bell(at + 1, 63, { gain: 0.05 });

      // la guitare, puis l'onde, puis les deux
      if (part === 1 || part === 2 || part === 7 || part === 9)
        for (const [k, long, midi] of TWANG[turn])
          t.guitar(at + k, long, midi, { gain: 0.36 });
      if (turn % 2 === 0) {
        const line = CALL[(part % 2) * 2 + turn / 2];
        if ([2, 3, 4, 8, 9].includes(part)) t.wave(at, line, { gain: 0.085 });
        if (quiet && turn === 2) t.wave(at, CALL[1], { gain: 0.06 });
      }

      // les cordes serrées, et le choeur quand la tempête approche
      if (part === 6 || full)
        for (let i = 0; i < 8; i++)
          t.bow(at + i / 2, 0.22, [50 + away, 57 + (i % 4 === 3 ? 1 : 0)], {
            gain: 0.02 + (part === 6 ? 0.0012 * (turn * 8 + i) : 0.008),
          });
      if (part === 4 || part >= 8)
        t.choir(at, 4, turn === 2 ? [51, 58] : [50, 57, 62], { gain: 0.034 });
      if (full && turn === 3) t.brass(at + 2, 1.8, [39, 46], { gain: 0.06 });
      if (turn === 0 && [3, 8].includes(part)) t.timpani(at, 38, 0.34);
    }
    return t.mix({ delay: 0.75, feedback: 0.42, room: 0.9 });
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
