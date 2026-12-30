/**
 * Fabrique l'ambiance de la ville et du château, par le calcul sauf quelques sons enregistrés :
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

let seed = 0;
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

/** La salle de jeux : trois bornes qui jouent chacune son air, des tirs, des pièces */
function arcade() {
  const out = blank(9.6);
  const beat = 0.15;
  const square = (f, seconds, fade) =>
    make(seconds, (t) => {
      const wave = Math.sin(TAU * f * t) + Math.sin(TAU * 3 * f * t) / 3;
      return Math.tanh(wave * 3) * Math.exp(-fade * t) * Math.min(1, t / 0.003);
    });
  const machines = [
    ["C5 E5 G5 C6 . G5 E5 .  D5 F5 A5 D6 . A5 F5 .", 0.2, 0],
    ["A3 A3 . A4 G3 G3 . G4  F3 F3 . F4 E3 E3 . E4", 0.26, 0.05],
    ["E6 . . B5 . . G5 .  A5 . . E6 . . C6 .", 0.12, 0.11],
  ];
  for (const [line, volume, late] of machines) {
    const notes = line.split(/ +/);
    for (let i = 0; i < 64; i++) {
      const note = notes[i % notes.length];
      if (note !== ".") {
        const at = i * beat + late;
        add(out, square(hertz(note), 0.2, 14), at, volume, true);
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    // Un vaisseau qui tire : la note tombe d'un coup
    const high = between(1200, 2400);
    const zap = make(
      0.22,
      (t) =>
        Math.sign(Math.sin((TAU * high * (1 - Math.exp(-9 * t))) / 9)) *
        Math.exp(-12 * t),
    );
    add(out, zap, between(0, 9.6), between(0.08, 0.18), true);
  }
  for (const at of [1.3, 1.42, 1.51, 5.9, 6.02, 6.09, 6.2]) {
    const coin = make(
      0.3,
      (t) =>
        (Math.sin(TAU * 3950 * t) + 0.6 * Math.sin(TAU * 5280 * t)) *
        Math.exp(-20 * t),
    );
    add(out, coin, at, 0.2, true);
  }
  return echo(out, {
    ...{ size: 0.034, decay: 0.62, wet: 0.3, dark: 0.4, wrap: true },
  });
}

/** Une voix de karaoké : sincère, en retard, et jamais tout à fait sur la note */
function croon(from, name, seconds, force) {
  const goal = hertz(name) * 2 ** (between(-70, 90) / 1200);
  const vowels = [
    [730, 1090, 2440],
    [500, 1500, 2500],
    [400, 850, 2300],
  ];
  const mouth = vowels[Math.floor(random() * vowels.length)];
  const throats = mouth.map(() => filter());
  let phase = 0;
  return make(seconds + 0.12, (t) => {
    const slide = from * (goal / from) ** smooth(t / 0.16);
    const shake = 0.017 * smooth((t - 0.25) / 0.3) * Math.sin(TAU * 5.4 * t);
    phase = (phase + (slide * (1 + shake)) / RATE) % 1;
    const cords = 1 - 2 * phase + hiss() * 0.12;
    const voice = throats.reduce(
      (sum, f, i) => sum + f(cords, mouth[i], 9).band * [1, 0.6, 0.3][i],
      0,
    );
    return voice * force * swell(t, seconds + 0.12, 0.05, 0.14);
  });
}

/** La chambre d'à côté chante fort, sur un accompagnement de poche */
function karaoke() {
  const beat = 0.46;
  const out = blank(beat * 32);
  const chords = ["F2 A3 C4 E4", "G2 B3 D4 F4", "E2 G3 B3 D4", "A2 C4 E4 G4"];
  for (let bar = 0; bar < 8; bar++) {
    const [bass, ...rest] = chords[bar % 4].split(" ");
    for (const k of [0, 1.5, 2, 3.5]) {
      const f = hertz(bass);
      const pluck = make(
        0.4,
        (t) =>
          (Math.sin(TAU * f * t) + 0.4 * Math.sin(TAU * 2 * f * t)) *
          Math.exp(-7 * t),
      );
      add(out, pluck, (bar * 4 + k) * beat, 0.5, true);
    }
    for (const k of [1, 3]) {
      for (const note of rest) {
        add(out, key(note, 0.3, 0.12), (bar * 4 + k) * beat, 1, true);
      }
      const snap = filter();
      const snare = make(
        0.12,
        (t) => snap(hiss(), 1900, 0.8).band * Math.exp(-34 * t),
      );
      add(out, snare, (bar * 4 + k) * beat, 0.5, true);
    }
  }
  const air =
    "A4 1.5 G4 .5 A4 1 C5 1 B4 3 . 1 G4 1.5 A4 .5 B4 1 D5 1 C5 3 . 1 " +
    "A4 1 C5 1 E5 1.5 D5 .5 D5 2 B4 2 G4 1 B4 1 E5 2 A4 3 . 1";
  const words = air.split(" ");
  let at = 0;
  let last = hertz("G4");
  for (let i = 0; i < words.length; i += 2) {
    const long = Number(words[i + 1]);
    if (words[i] !== ".") {
      const late = at * beat + between(0.02, 0.09);
      add(out, croon(last, words[i], long * beat * 0.94, 1.5), late, 1, true);
      last = hertz(words[i]);
    }
    at += long;
  }
  return echo(out, {
    ...{ size: 0.11, decay: 0.5, wet: 0.4, dark: 0.35, wrap: true },
  });
}

/** Un néon : le secteur, et un grésillement qui va et vient */
function neon() {
  const spark = filter();
  return make(4, (t) => {
    const net = [1, 2, 3, 5, 8].reduce(
      (sum, n) => sum + Math.sin(TAU * 100 * n * t + n) / n,
      0,
    );
    const crackle = random() < 0.0016 ? hiss() * 9 : 0;
    const slow = 0.8 + 0.2 * Math.sin((TAU * t) / 4);
    return net * 0.3 * slow + spark(crackle, 3600, 2).band * 0.8;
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

/** Un son enregistré, sans les silences autour (origines : docs/sons.md) */
const recorded = (file, from, to, soften) => () => {
  const { status, stdout, stderr } = spawnSync(
    "ffmpeg",
    [
      ...["-v", "error", "-i", `${root}design/sounds/${file}`],
      ...[
        "-af",
        [`atrim=${from}:${to}`, soften].filter(Boolean).join(),
        "-f",
        "f32le",
        "-ac",
        "1",
      ],
      ...["-ar", `${RATE}`, "-"],
    ],
    { maxBuffer: 1 << 26 },
  );
  if (status !== 0) {
    throw new Error(String(stderr));
  }
  return new Float32Array(Uint8Array.from(stdout).buffer);
};

const horse = recorded("freesound/cheval-269571.mp3", 0.12, 1.4);
const crow = recorded("mac/corbeau_v3.mp3", 0, 2.4);
/** Sans ses aigus : c'est ce qui rend un grincement pénible */
const sign = recorded(
  "freesound/enseigne-861827.mp3",
  0,
  2.6,
  "highpass=f=120,lowpass=f=2600,lowpass=f=2600",
);
const crowd = () => loop(recorded("mac/brouhaha_v2.mp3", 0.2, 11.1)(), 9.4);

// Le château
const real = (file, ...cut) => recorded(`freesound/${file}.mp3`, ...cut);
/** Une seule prise de deux secondes : trois passages à des vitesses différentes */
function fire() {
  const out = blank(8.4);
  [1, 0.86, 1.13, 0.93].reduce((at, speed) => {
    const soften = `asetrate=${44100 * speed},aresample=44100,highpass=f=140`;
    const part = real("torche-422742", 0, 2.44, soften)();
    const length = part.length / RATE;
    const faded = part.map((v, i) => v * swell(i / RATE, length, 0.25, 0.25));
    add(out, faded, at);
    return at + length - 0.25;
  }, 0);
  return loop(out, 7.8);
}
const brew = () => loop(real("chaudron-591151", 2, 9)(), 6.4);
/** Une salle de serveurs : le souffle des ventilateurs, le bourdon du courant, un disque */
function fans() {
  const [seconds, extra] = [7, 1];
  const parts = [
    [150, 0.9, 0.9],
    [430, 2.2, 0.5],
    [1150, 1.6, 0.2],
  ].map(([frequency, q, gain]) => ({ run: filter(), frequency, q, gain }));
  const out = make(seconds + extra, (t) => {
    const noise = hiss();
    const air = parts.reduce(
      (sum, { run, frequency, q, gain }) =>
        sum + run(noise, frequency, q).band * gain,
      0,
    );
    // (deux ventilateurs qui ne tournent pas tout à fait pareil : ils battent lentement)
    const whirr = Math.sin(TAU * 196 * t) + Math.sin(TAU * 196.5 * t);
    const mains = Math.sin(TAU * 100 * t) + 0.4 * Math.sin(TAU * 200 * t);
    return air + 0.05 * whirr + 0.07 * mains;
  });
  for (let at = 0.4; at < seconds; at += between(0.5, 1.6)) {
    const run = filter();
    const tick = make(0.05, (t) => {
      const crackle = run(hiss(), 1900, 3).band;
      return crackle * swell(t, 0.05, 0.004, 0.04);
    });
    for (let k = 0; k < 4; k++) {
      add(out, tick, at + k * between(0.05, 0.09), 0.18);
    }
  }
  return loop(out, seconds);
}
const owl = real("hibou-465697", 0.15, 4.2, "highpass=f=200,lowpass=f=3000");
/** Très loin : sans aigus, avec l'écho de la vallée */
const wolf = () =>
  echo(real("loup-503516", 0, 4.9, "lowpass=f=1500,lowpass=f=2200")(), {
    ...{ size: 0.17, decay: 0.6, wet: 0.5, dark: 0.2 },
  });
const drip = () =>
  echo(real("gouttes-696438", 0.85, 2.9)(), {
    ...{ size: 0.07, decay: 0.55, wet: 0.3, dark: 0.35 },
  });
const cow = real("vache-59245", 0, 1.71, "lowpass=f=2600");
const goose = real("oie-805297", 0.02, 0.6, "lowpass=f=5000");
const portcullis = real("herse-336888", 5.53, 8.2, "lowpass=f=3200");

/** L'air de la porte de la supérette : cinq notes, toujours les mêmes */
function chime() {
  const out = blank(2.4);
  const notes = ["E5", "C5", "G5", "C6", "A5"];
  notes.forEach((name, i) => {
    const f = hertz(name);
    const bell = make(
      1.1,
      (t) =>
        (Math.sin(TAU * f * t) +
          0.35 * Math.sin(TAU * 2 * f * t) +
          0.12 * Math.sin(TAU * 4.1 * f * t) * Math.exp(-9 * t)) *
        Math.exp(-4.2 * t) *
        Math.min(1, t / 0.004),
    );
    add(out, bell, i * 0.21, 0.7);
  });
  return echo(out, { size: 0.03, decay: 0.5, wet: 0.2, dark: 0.4 });
}

/** Le métro aérien : il gronde, et ses roues passent les joints deux par deux */
function rail() {
  const [low, high] = [filter(), filter()];
  const out = make(6, (t) => {
    const force = swell(t, 6, 2, 2.6);
    const n = hiss();
    return (
      force *
      (low(n, 170, 1).low * 1.6 + high(n, 1500 + 500 * force, 3).band * 0.16)
    );
  });
  for (let t = 0.7; t < 5.2; t += 0.62) {
    for (const late of [0, 0.13]) {
      const loud = swell(t, 6, 2, 2.6);
      add(out, thud(0.2, 115, 26), t + late, loud * 0.7);
    }
  }
  return echo(out, { size: 0.12, decay: 0.45, wet: 0.25, dark: 0.25 });
}

/** Le passage piéton : deux oiseaux électriques se répondent */
function crossing() {
  const out = blank(3.4);
  for (let i = 0; i < 6; i++) {
    const high = i % 2 ? 1560 : 2050;
    const bird = make(0.22, (t) => {
      const drop = high * (1 - 0.22 * smooth(t / 0.16));
      return Math.sin(TAU * drop * t) * swell(t, 0.22, 0.01, 0.1);
    });
    add(out, bird, i * 0.54, 0.6);
  }
  return echo(out, { size: 0.08, decay: 0.4, wet: 0.2, dark: 0.3 });
}

/** Le quartier hanté : une nappe très grave, qui respire */
function murk() {
  const [seconds, extra] = [12, 1.5];
  const [air, throat] = [filter(), filter()];
  const out = make(seconds + extra, (t) => {
    const breath = 0.55 + 0.45 * Math.sin((TAU * t) / 6);
    const low =
      Math.sin(TAU * 73.4 * t) +
      Math.sin(TAU * 74.3 * t + 1) +
      0.6 * Math.sin(TAU * 110.2 * t) +
      0.35 * Math.sin(TAU * 155.6 * t + 2) * (1 - breath);
    const n = hiss();
    const wind =
      air(n, 260 + 160 * breath, 5).band + 0.4 * throat(n, 690, 9).band;
    return low * 0.22 + wind * (0.4 + 0.6 * breath);
  });
  return loop(out, seconds);
}

/** Une flûte de bambou, loin derrière les immeubles : plus de souffle que de note */
function flute() {
  const out = blank(5.4);
  for (const [at, last, from, to] of [
    [0.1, 1.5, "F5", "E5"],
    [1.7, 0.7, "C5", "C5"],
    [2.5, 2.4, "B4", "A#4"],
  ]) {
    const [breath, edge] = [filter(), filter()];
    let phase = 0;
    const note = make(last, (t) => {
      const slide = smooth((t - last * 0.55) / (last * 0.35));
      const base = hertz(from) * (hertz(to) / hertz(from)) ** slide;
      const shake = 1 + 0.011 * smooth(t / 0.7) * Math.sin(TAU * 4.6 * t);
      const f = base * shake * (1 - 0.05 * Math.exp(-t * 22));
      phase += (TAU * f) / RATE;
      const n = hiss();
      return (
        (Math.sin(phase) +
          0.22 * Math.sin(2 * phase) +
          0.9 * breath(n, f, 7).band +
          0.12 * edge(n, 3200, 1).band) *
        swell(t, last, 0.13, last * 0.45)
      );
    });
    add(out, note, at, 0.6);
  }
  return echo(out, { size: 0.15, decay: 0.6, wet: 0.45, dark: 0.35 });
}

/** Deux bâtons de bois qu'on frappe, de plus en plus vite : le rideau va se lever */
function clappers() {
  const out = blank(3.6);
  let gap = 0.62;
  for (let t = 0.05; t < 2.9; t += gap, gap = Math.max(0.075, gap * 0.8)) {
    const ring = between(0.985, 1.015);
    const knock = make(
      0.16,
      (s) =>
        (Math.sin(TAU * 1480 * ring * s) +
          0.6 * Math.sin(TAU * 2310 * ring * s) +
          0.25 * hiss() * Math.exp(-400 * s)) *
        Math.exp(-46 * s),
    );
    add(out, knock, t, 0.45 + 0.4 * smooth(t / 2.6));
  }
  return echo(out, { size: 0.1, decay: 0.5, wet: 0.3, dark: 0.3 });
}

/** Un grelot qu'on secoue, trois fois, sans personne au bout */
function suzu() {
  const out = blank(2.6);
  for (const at of [0.05, 0.5, 0.86]) {
    for (let k = 0; k < 7; k++) {
      const f = between(3300, 5200);
      const ping = make(
        0.24,
        (t) =>
          Math.sin(TAU * f * t) * Math.exp(-22 * t) * Math.min(1, t / 0.001),
      );
      add(out, ping, at + between(0, 0.16), between(0.15, 0.4));
    }
  }
  return echo(out, { size: 0.12, decay: 0.55, wet: 0.4, dark: 0.3 });
}

/** Le courant tombe : un gros relais claque, et tout le quartier s'éteint en descendant */
function blackout() {
  const spark = filter();
  let phase = 0;
  const out = make(2.8, (t) => {
    const f = 24 + 76 * Math.exp(-1.7 * Math.max(0, t - 0.12));
    phase += (TAU * f) / RATE;
    const hum = [1, 2, 3, 5].reduce(
      (sum, n) => sum + Math.sin(phase * n) / n,
      0,
    );
    const zap = random() < 0.012 * Math.exp(-2.6 * t) ? hiss() * 8 : 0;
    return (
      hum * 0.4 * swell(t, 2.8, 0.02, 2.2) + spark(zap, 3000, 1.5).band * 0.7
    );
  });
  add(out, thud(0.4, 88, 15), 0.02, 1.3);
  add(out, thud(0.12, 420, 40), 0.02, 0.6);
  return echo(out, { size: 0.13, decay: 0.5, wet: 0.3, dark: 0.3 });
}

const LOOPS = {
  ...{ wind, piano, crowd, fire, brew, fans },
  ...{ arcade, karaoke, neon, murk },
};
const PASSING = {
  ...{ gust, doors, wood, bell, train, horse, crow, sign },
  ...{ owl, wolf, drip, cow, goose, portcullis },
  ...{ chime, rail, crossing },
  ...{ flute, clappers, suzu, blackout },
};
/** Le tirage de chaque prise retenue : en changer donne une autre prise */
const TAKES = {
  wind: 7,
  piano: 655026134,
  gust: 907129269,
  doors: 826496391,
  wood: -1709217393,
  bell: 959791629,
  train: 959791629,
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
  seed = TAKES[name];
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
/** Ceux qui tournent en boucle */
export type LoopName = ${Object.keys(LOOPS)
    .map((name) => JSON.stringify(name))
    .join(" | ")};
`,
);
console.log(`${(count / RATE).toFixed(1)} s d'ambiance`);
