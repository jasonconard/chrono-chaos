/**
 * Fabrique l'ambiance de la ville par le calcul, sans aucun service extérieur :
 * src/assets/sounds/ambience.mp3, et la place de chaque son dans
 * src/app/audio/ambience-bank.ts. Une copie de chacun va dans design/sounds/air/, pour
 * la page d'écoute.
 *   node tools/make-ambience.mjs      (il faut ffmpeg)
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const RATE = 32000;
const TAU = Math.PI * 2;

let seed = 7;
/** Toujours la même suite : refaire les sons donne les mêmes */
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const between = (a, b) => a + random() * (b - a);
const blank = (seconds) => new Float32Array(Math.round(seconds * RATE));
const make = (seconds, f) => blank(seconds).map((_, i) => f(i / RATE, i));
const hiss = () => random() * 2 - 1;
const smooth = (k) => {
  const v = Math.min(1, Math.max(0, k));
  return v * v * (3 - 2 * v);
};
/** Monte en `a` secondes, redescend pendant les `b` dernières */
const swell = (t, length, a, b) => smooth(t / a) * smooth((length - t) / b);

/** Filtre à deux pôles dont la fréquence peut bouger ; rend bas, bande et haut */
function filter() {
  let [low, band] = [0, 0];
  return (input, frequency, q) => {
    const g = Math.tan((Math.PI * Math.min(frequency, RATE * 0.45)) / RATE);
    const k = 1 / q;
    const high = (input - low - (g + k) * band) / (1 + g * (g + k));
    const mid = g * high + band;
    band = g * high + mid;
    const deep = g * mid + low;
    low = g * mid + deep;
    return { low: deep, band: mid * k, high };
  };
}

/** Mélange `sound` dans `into` à partir de `at` secondes ; `wrap` : une boucle */
function add(into, sound, at, volume = 1, wrap = false) {
  const start = Math.round(at * RATE);
  for (let i = 0; i < sound.length; i++) {
    const to = wrap ? (start + i) % into.length : start + i;
    if (to < into.length) {
      into[to] += sound[i] * volume;
    }
  }
}

/** Une petite pièce, ou une grande vallée. `wrap` : l'écho de la fin revient au début */
function echo(sound, { size, decay, wet, dark, wrap = false }) {
  const out = Float32Array.from(sound);
  for (const [i, ratio] of [1, 1.17, 1.31, 1.47].entries()) {
    const line = new Float32Array(Math.round(size * ratio * RATE));
    let dull = 0;
    for (let turn = wrap ? 0 : 1; turn < 2; turn++) {
      for (let n = 0; n < sound.length; n++) {
        const at = n % line.length;
        const back = line[at];
        dull += (back - dull) * dark;
        line[at] = sound[n] + dull * decay;
        if (turn === 1) {
          out[n] += back * wet * (i % 2 ? -0.5 : 0.5);
        }
      }
    }
  }
  return out;
}

/** Referme une boucle : la fin en trop se fond dans le début */
function loop(sound, seconds) {
  const length = Math.round(seconds * RATE);
  const extra = sound.length - length;
  const out = sound.slice(0, length);
  for (let i = 0; i < extra; i++) {
    const k = i / extra;
    out[i] = sound[i] * Math.sqrt(k) + sound[length + i] * Math.sqrt(1 - k);
  }
  return out;
}

/** Un corps creux (bois, métal) secoué par `input` */
function body(input, modes) {
  const parts = modes.map(([frequency, q, gain]) => {
    const f = filter();
    return (v) => f(v, frequency, q).band * gain;
  });
  return input.map((v) => parts.reduce((sum, part) => sum + part(v), 0));
}

/** Ce qui grince : des à-coups de plus en plus serrés puis relâchés */
function creak(seconds, [low, high], modes, rough = 0.12) {
  let phase = 0;
  const strokes = make(seconds, (t) => {
    const k = t / seconds;
    phase += (low + (high - low) * Math.sin(Math.PI * k) ** 1.4) / RATE;
    if (phase < 1) {
      return 0;
    }
    phase -= 1 + between(-rough, rough);
    return between(0.6, 1) * swell(t, seconds, 0.08, seconds * 0.45);
  });
  return body(strokes, modes);
}

const thud = (seconds, frequency, tail = 14) => {
  const f = filter();
  return make(
    seconds,
    (t) =>
      Math.sin(TAU * frequency * t * (1 + 0.5 * Math.exp(-40 * t))) *
        Math.exp(-tail * t) +
      f(hiss(), 900, 0.8).low * Math.exp(-60 * t),
  );
};

/** Une voix : une corde vocale (dents de scie douces) à travers une bouche */
function voice(seconds, pitch, level, mouth) {
  const parts = mouth.map(([, q]) => [filter(), q]);
  let phase = 0;
  return make(seconds, (t) => {
    phase = (phase + pitch(t) / RATE) % 1;
    const source = (1 - 2 * phase) * 0.7 + hiss() * 0.12;
    return (
      level(t) *
      parts.reduce((sum, [f, q], i) => {
        const [frequency, , gain] = mouth[i];
        const at = typeof frequency === "function" ? frequency(t) : frequency;
        return sum + f(source, at, q).band * gain;
      }, 0)
    );
  });
}

// ─── En boucle ───────────────────────────────────────────────────────────────

function wind() {
  const [length, more] = [16, 2];
  const [deep, mid, thin] = [filter(), filter(), filter()];
  // (des cycles entiers : la boucle se referme aussi pour le souffle)
  const wave = (t, n, shift) => Math.sin((TAU * n * t) / length + shift);
  return loop(
    make(length + more, (t) => {
      const force = 0.6 + 0.25 * wave(t, 2, 0) + 0.15 * wave(t, 5, 1.3);
      const n = hiss();
      return (
        deep(n, 160 + 90 * force, 0.8).low * 0.9 +
        mid(n, 330 + 260 * force, 1.6).band * 0.55 * force +
        thin(n, 820 + 380 * force, 14).band * 0.22 * force ** 3
      );
    }),
    length,
  );
}

function insects() {
  const length = 10;
  const out = blank(length);
  // Des grillons, chacun sa note, son rythme et sa distance
  for (let who = 0; who < 5; who++) {
    const note = between(3900, 5100);
    const calls = 5 + Math.floor(random() * 5);
    const far = between(0.25, 1);
    for (let i = 0; i < calls; i++) {
      const at = ((i + between(0, 0.25)) * length) / calls;
      for (let pulse = 0; pulse < 3; pulse++) {
        const chirp = make(
          0.035,
          (t) => Math.sin(TAU * note * t) * swell(t, 0.035, 0.008, 0.02),
        );
        add(out, chirp, at + pulse * 0.052, far * 0.5, true);
      }
    }
  }
  // La cigale, au loin, qui enfle et retombe
  const f = filter();
  const cicada = make(length, (t) => {
    const rise = Math.sin((Math.PI * t) / length) ** 2;
    const buzz = 0.5 + 0.5 * Math.sin(TAU * 42 * t);
    return f(hiss(), 5600, 7).band * buzz * rise * 0.35;
  });
  add(out, cicada, 3, 1, true);
  return out;
}

const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hertz = (name) => {
  const [, letter, sign, octave] = /([A-G])([#b]?)(\d)/.exec(name);
  const step = NOTES[letter] + { "#": 1, b: -1, "": 0 }[sign];
  return 440 * 2 ** ((step - 9) / 12 + Number(octave) - 4);
};

/** Une corde de piano bastringue : deux cordes mal accordées et un marteau dur */
function key(name, seconds, force) {
  const base = hertz(name);
  const detune = between(5, 11) / 1200;
  const out = blank(seconds + 0.12);
  const fade = 1.6 + base / 260;
  for (const [side, tune] of [
    [1, 2 ** detune],
    [0.8, 2 ** -detune],
  ]) {
    for (let n = 1; n < 12; n++) {
      const f = base * tune * n * Math.sqrt(1 + 0.0004 * n * n);
      if (f > RATE * 0.42) {
        break;
      }
      const gain = (side * force * Math.abs(Math.sin(n * 0.42 * Math.PI))) / n;
      const phase = random() * TAU;
      for (let i = 0; i < out.length; i++) {
        const t = i / RATE;
        out[i] +=
          gain *
          Math.sin(TAU * f * t + phase) *
          Math.exp(-t * fade * (0.6 + n * 0.35)) *
          Math.min(1, t / 0.002) *
          smooth((out.length / RATE - t) / 0.1);
      }
    }
  }
  const f = filter();
  add(
    out,
    make(0.03, (t) => f(hiss(), 1900, 1.2).band * Math.exp(-160 * t)),
    ...[0, force * 0.7],
  );
  return out;
}

/**
 * Un ragtime de seize mesures, écrit pour le jeu. À gauche la basse puis l'accord, à
 * droite huit doubles croches par mesure (« . » : la note d'avant continue).
 */
const RAG = [
  ["C3 G2", "E4 G4 C5", "E5 . G5 E5 . C5 D5 E5"],
  ["A2 E3", "E4 G4 C#5", "C#5 . E5 A5 . G5 E5 ."],
  ["D3 A2", "F#4 A4 C5", "D5 . F#5 A5 . F#5 D5 C5"],
  ["G2 D3", "F4 G4 B4", "B4 . D5 G5 . F5 D5 ."],
  ["C3 G2", "E4 G4 C5", "E5 . G5 C6 . G5 E5 G5"],
  ["C3 Bb2", "E4 G4 Bb4", "Bb5 . G5 E5 . C5 E5 G5"],
  ["F2 C3", "F4 A4 C5", "A5 . C6 A5 . F5 A5 ."],
  ["F2 Ab2", "F4 Ab4 C5", "Ab5 . F5 C5 . D5 F5 ."],
  ["C3 G2", "E4 G4 C5", "G5 E5 . C5 E5 . G5 ."],
  ["A2 E3", "E4 G4 C#5", "A5 G5 . E5 C#5 . E5 ."],
  ["D3 A2", "F#4 A4 C5", "F#5 A5 . C6 A5 . F#5 D5"],
  ["G2 D3", "F4 G4 B4", "G5 F5 . D5 B4 . D5 F5"],
  ["C3 E3", "E4 G4 C5", "E5 . C5 E5 . G5 C6 ."],
  ["F2 F#2", "F4 A4 C5", "A5 . F5 A5 . C6 A5 ."],
  ["G2 G2", "F4 G4 B4", "G5 A5 G5 F5 . D5 B4 D5"],
  ["C3 G2", "E4 G4 C5", "C5 . E5 G5 C6 . . ."],
];

function piano() {
  const step = 0.155;
  const bar = step * 8;
  const out = blank(bar * RAG.length);
  RAG.forEach(([bass, chord, tune], i) => {
    const start = i * bar;
    bass.split(" ").forEach((note, n) => {
      const at = start + n * step * 4;
      add(out, key(note, step * 2.2, 0.75), at, 1, true);
      const low = note.replace(/\d/, (octave) => octave - 1);
      add(out, key(low, step * 2.2, 0.4), at, 1, true);
      for (const part of chord.split(" ")) {
        const late = at + step * 2 + between(0, 0.012);
        add(out, key(part, step * 1.1, 0.26), late, 1, true);
      }
    });
    const line = tune.split(" ");
    line.forEach((note, n) => {
      if (note === ".") {
        return;
      }
      let held = 1;
      while (line[n + held] === ".") {
        held++;
      }
      // (une main humaine : jamais tout à fait en place)
      const at = start + (n + (n % 2 ? 0.08 : 0)) * step + between(0, 0.01);
      const force = (n % 4 === 0 ? 0.75 : 0.6) * between(0.85, 1.1);
      add(out, key(note, step * held + 0.15, force), at, 1, true);
      if (held > 1 && n % 4 === 0) {
        const low = note.replace(/\d/, (octave) => octave - 1);
        add(out, key(low, step * held, force * 0.5), at, 1, true);
      }
    });
  });
  return echo(out, {
    size: 0.031,
    decay: 0.7,
    wet: 0.22,
    dark: 0.5,
    wrap: true,
  });
}

/** Des gens qui parlent tous à la fois : aucun mot, seulement des syllabes */
function crowd() {
  const length = 12;
  const out = blank(length);
  for (let who = 0; who < 11; who++) {
    const woman = random() < 0.35;
    const base = woman ? between(170, 230) : between(85, 140);
    let at = between(0, 2);
    while (at < length + 1) {
      const talk = between(0.9, 2.6);
      const pace = between(3.6, 5.6);
      const shift = random() * TAU;
      const vowel = (t, a, b) =>
        a + b * Math.sin(t * pace * 2.7 + shift) * Math.sin(t * 3.1 + who);
      const phrase = voice(
        talk,
        (t) =>
          base * (1.12 - (0.2 * t) / talk + 0.09 * Math.sin(t * 5 + shift)),
        (t) =>
          swell(t, talk, 0.08, 0.2) *
          (0.12 + Math.max(0, Math.sin(TAU * pace * t + shift)) ** 0.7),
        [
          [(t) => vowel(t, 520, 190), 5, 1],
          [(t) => vowel(t + 1, 1300, 450), 7, 0.5],
          [2600, 6, 0.12],
        ],
      );
      add(out, phrase, at % length, between(0.35, 1), true);
      at += talk + between(0.4, 2.4);
    }
  }
  // Les verres
  for (let i = 0; i < 6; i++) {
    const note = between(2300, 3900);
    const glass = make(
      0.35,
      (t) =>
        (Math.sin(TAU * note * t) + 0.5 * Math.sin(TAU * note * 2.32 * t)) *
        Math.exp(-17 * t) *
        Math.min(1, t / 0.001),
    );
    add(out, glass, between(0, length), between(0.08, 0.22), true);
  }
  return echo(out, {
    size: 0.043,
    decay: 0.72,
    wet: 0.35,
    dark: 0.35,
    wrap: true,
  });
}

// ─── De temps en temps ───────────────────────────────────────────────────────

function gust() {
  const [air, sand] = [filter(), filter()];
  return make(4, (t) => {
    const force = swell(t, 4, 1.5, 2.2) * (0.8 + 0.2 * Math.sin(t * 7));
    const n = hiss();
    return (
      air(n, 240 + 620 * force, 1.4).low * force +
      sand(n, 4200, 0.8).high * force ** 3 * 0.16
    );
  });
}

const IRON = [
  [640, 22, 1],
  [1130, 28, 0.9],
  [1870, 30, 0.6],
  [2950, 26, 0.35],
];
/** Une enseigne pendue à ses anneaux : un aller, un retour plus faible */
function sign(pitch) {
  const out = blank(2.8);
  const iron = IRON.map(([f, q, gain]) => [f * pitch, q, gain]);
  add(out, creak(0.95, [38, 150 * pitch], iron), 0.05);
  add(out, creak(1.15, [30, 115 * pitch], iron), 1.25, 0.65);
  return echo(out, { size: 0.05, decay: 0.45, wet: 0.12, dark: 0.4 });
}

/** Les battants du saloon : le ressort grince, puis ils claquent de moins en moins */
function doors() {
  const out = blank(1.7);
  const hinge = IRON.map(([f, q, gain]) => [f * 0.8, q, gain]);
  add(out, creak(0.32, [60, 190], hinge), 0, 0.5);
  [0.3, 0.62, 0.9, 1.14].forEach((at, i) => {
    add(out, thud(0.3, 150 + i * 14, 22), at, 0.8 * 0.55 ** i);
    add(out, creak(0.2, [50, 130], hinge), at + 0.05, 0.28 * 0.6 ** i);
  });
  return out;
}

function wood() {
  const out = blank(2);
  const plank = [
    [210, 12, 1],
    [420, 14, 0.8],
    [790, 16, 0.4],
  ];
  add(out, creak(0.8, [14, 62], plank, 0.3), 0.05);
  add(out, thud(0.25, 120, 24), 1.05, 0.12);
  add(out, creak(0.5, [18, 46], plank, 0.3), 1.2, 0.6);
  return echo(out, { size: 0.028, decay: 0.55, wet: 0.2, dark: 0.35 });
}

/** Un virevoltant : des brindilles sur le sable, à chaque rebond */
function weed() {
  const f = filter();
  return make(1.6, (t) => {
    const bounce = Math.max(0, Math.sin(TAU * 1.9 * t)) ** 2;
    const twig = random() < 0.012 * bounce ? between(-9, 9) : 0;
    const soft = hiss() * 0.16 * bounce;
    return f(twig + soft, 2700, 0.9).band * swell(t, 1.6, 0.3, 0.6);
  });
}

function horse() {
  const out = blank(2.9);
  // Il hennit : la voix monte, tremble et redescend
  const long = 1.55;
  const whinny = voice(
    long,
    (t) => {
      const k = t / long;
      const line = 520 + 620 * smooth(k * 5) - 640 * k ** 1.3;
      return line * (1 + 0.1 * Math.sin(TAU * (9 + 3 * k) * t) * smooth(k * 3));
    },
    (t) =>
      swell(t, long, 0.06, 0.55) * (0.7 + 0.3 * Math.sin(TAU * 11 * t + 1)),
    [
      [980, 2.5, 1],
      [1900, 4, 0.7],
      [3300, 4, 0.35],
    ],
  );
  add(out, whinny, 0.02, 0.9);
  // puis s'ébroue : les lèvres qui battent
  const lips = filter();
  const snort = make(0.8, (t) => {
    const flap = Math.max(0, Math.sin(TAU * (27 - 9 * t) * t)) ** 1.5;
    return lips(hiss(), 620, 0.9).low * flap * swell(t, 0.8, 0.05, 0.5);
  });
  add(out, snort, 1.9, 1.4);
  return echo(out, { size: 0.045, decay: 0.5, wet: 0.16, dark: 0.35 });
}

function crow() {
  const out = blank(1.7);
  [0, 0.48, 1].forEach((at, i) => {
    const long = 0.3 + i * 0.03;
    const caw = voice(
      long,
      (t) => (560 - 170 * (t / long)) * (1 + 0.16 * Math.sin(TAU * 74 * t)),
      (t) =>
        swell(t, long, 0.025, 0.12) * (0.55 + 0.45 * Math.sin(TAU * 74 * t)),
      [
        [1250, 3, 1],
        [2100, 4, 0.8],
        [3400, 4, 0.3],
      ],
    );
    add(out, caw, at, 1 - i * 0.18);
  });
  return echo(out, { size: 0.11, decay: 0.4, wet: 0.12, dark: 0.3 });
}

/** Au loin : une plainte qui monte, tient et retombe, et la vallée qui répond */
function coyote() {
  const out = blank(4.4);
  const howl = (long, top) => {
    let phase = 0;
    return make(long, (t) => {
      const k = t / long;
      const rise = smooth(k * 4.5) - 0.42 * smooth((k - 0.62) / 0.38);
      const f = (0.52 + 0.48 * rise) * top * (1 + 0.008 * Math.sin(38 * t));
      phase += (TAU * f) / RATE;
      const tone = Math.sin(phase) + 0.3 * Math.sin(2 * phase);
      return (tone + 0.1 * Math.sin(3 * phase)) * swell(t, long, 0.2, 0.7);
    });
  };
  [0, 0.17, 0.33].forEach((at) => add(out, howl(0.13, 780), at, 0.4));
  add(out, howl(2.3, 880), 0.55, 0.8);
  add(out, howl(1.5, 1010), 1.5, 0.3);
  return echo(out, { size: 0.19, decay: 0.62, wet: 0.45, dark: 0.22 });
}

function bell() {
  const out = blank(5.5);
  const parts = [
    ...[
      [0.5, 0.5, 0.5],
      [1, 0.9, 0.8],
      [1.19, 0.7, 1.1],
      [1.5, 0.4, 1.4],
    ],
    ...[
      [2, 0.8, 1.7],
      [2.52, 0.3, 2.6],
      [3.01, 0.25, 3.4],
      [4.1, 0.16, 5],
    ],
  ];
  const stroke = make(
    4,
    (t) =>
      parts.reduce(
        (sum, [ratio, gain, fade]) =>
          sum +
          gain *
            Math.sin(TAU * 392 * ratio * t) *
            (1 + 0.12 * Math.sin(TAU * 1.7 * ratio * t)) *
            Math.exp(-fade * t),
        0,
      ) *
      Math.min(1, t / 0.002) *
      smooth((4 - t) / 1),
  );
  add(out, stroke, 0);
  add(out, stroke, 1.5, 0.8);
  return echo(out, { size: 0.09, decay: 0.5, wet: 0.2, dark: 0.3 });
}

/** Le sifflet à vapeur : quatre tuyaux et beaucoup de souffle */
function train() {
  const out = blank(4.8);
  const toot = (long) => {
    const steam = filter();
    const pipes = [311, 370, 440, 523].map((f) => [f, random() * TAU]);
    return make(long, (t) => {
      const press = swell(t, long, 0.12, 0.3);
      const bend =
        0.95 + 0.05 * smooth(t / 0.15) - 0.05 * smooth((t - long + 0.3) / 0.3);
      const chord = pipes.reduce(
        (sum, [f, p]) =>
          sum +
          Math.sin(TAU * f * bend * t + p) +
          0.35 * Math.sin(TAU * 2 * f * bend * t),
        0,
      );
      return press * (chord * 0.25 + steam(hiss(), 1500, 0.9).band * 0.35);
    });
  };
  add(out, toot(0.55), 0);
  add(out, toot(1.9), 0.8);
  return echo(out, { size: 0.21, decay: 0.6, wet: 0.45, dark: 0.18 });
}

// ─── Réunion ─────────────────────────────────────────────────────────────────

const LOOPS = { wind, insects, piano, crowd };
const PASSING = {
  ...{ gust, sign1: () => sign(1), sign2: () => sign(1.32), doors, wood },
  ...{ weed, horse, crow, coyote, bell, train },
};
/** Marge autour des sons : le mp3 bave un peu, et une boucle doit se refermer (s) */
const EDGE = 0.1;
const GAP = 0.12;

const encode = (pcm, file, rate) => {
  const { status, stderr } = spawnSync(
    "ffmpeg",
    [
      ...["-v", "error", "-y", "-f", "f32le", "-ar", `${RATE}`, "-ac", "1"],
      ...["-i", "-", "-b:a", rate, file],
    ],
    { input: Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength) },
  );
  if (status !== 0) {
    throw new Error(String(stderr));
  }
};

/** Même force pour tous à l'oreille, sans saturer */
function level(sound, looped) {
  const mean = sound.reduce((sum, v) => sum + v, 0) / sound.length;
  const top = sound.reduce((most, v) => Math.max(most, Math.abs(v - mean)), 0);
  const ends = looped ? 0 : 0.01 * RATE;
  return sound.map((v, i) => {
    const edge = ends
      ? Math.min(1, i / (ends / 4), (sound.length - 1 - i) / ends)
      : 1;
    return ((v - mean) / top) * 0.85 * edge;
  });
}

const listen = `${root}design/sounds/air/`;
mkdirSync(listen, { recursive: true });
const pieces = [];
const places = {};
let count = 0;
const push = (part) => {
  pieces.push(part);
  count += part.length;
};
for (const [name, build] of Object.entries({ ...LOOPS, ...PASSING })) {
  const looped = name in LOOPS;
  const sound = level(build(), looped);
  if (!sound.every(Number.isFinite)) {
    throw new Error(`${name} : calcul raté`);
  }
  const edge = Math.round(EDGE * RATE);
  push(looped ? sound.slice(-edge) : new Float32Array(edge));
  places[name] = [
    Number((count / RATE).toFixed(5)),
    Number((sound.length / RATE).toFixed(5)),
  ];
  push(sound);
  push(looped ? sound.slice(0, edge) : new Float32Array(edge));
  push(new Float32Array(Math.round(GAP * RATE)));
  encode(sound, `${listen}${name}.mp3`, "80k");
}
const all = new Float32Array(count);
let at = 0;
for (const part of pieces) {
  all.set(part, at);
  at += part.length;
}
encode(all, `${root}src/assets/sounds/ambience.mp3`, "64k");
writeFileSync(
  `${root}src/app/audio/ambience-bank.ts`,
  `// Fabriqué par tools/make-ambience.mjs : ne pas modifier à la main
import type { Clip } from "./bank";

/** Début et durée dans ambience.mp3 (s) */
export const AIR = ${JSON.stringify(places)} as const satisfies Record<string, Clip>;

export type AirName = keyof typeof AIR;
`,
);
console.log(`${(count / RATE).toFixed(1)} s d'ambiance`);
