/**
 * Fabrique les voix des gardes de l'infiltration, leur talkie-walkie et leurs clés, sans
 * enregistrement ni service en ligne : une glotte régulière, un souffle, une bouche faite
 * de quatre résonances, et un haut-parleur étroit pour la radio.
 * Écrit design/sounds/gardes/<qui>-<quoi>.mp3, puis ceux qu'on a gardés bout à bout dans
 * src/assets/sounds/guards.mp3, et leur place dans src/app/audio/guards-bank.ts.
 *   node tools/make-guards.mjs      (il faut ffmpeg)
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const RATE = 44100;
const root = fileURLToPath(new URL("..", import.meta.url));
const dir = `${root}design/sounds/gardes/`;

/** Chaque son de bouche : ses quatre résonances (Hz), et la force de chacune */
const MOUTH = {
  a: [
    [740, 1250, 2500, 3500],
    [1, 0.75, 0.35, 0.18],
  ],
  e: [
    [430, 1950, 2600, 3500],
    [1, 0.6, 0.42, 0.2],
  ],
  i: [
    [290, 2150, 2900, 3600],
    [1, 0.45, 0.4, 0.2],
  ],
  o: [
    [440, 860, 2450, 3300],
    [1, 0.8, 0.18, 0.1],
  ],
  u: [
    [320, 800, 2250, 3200],
    [1, 0.55, 0.12, 0.08],
  ],
  // (« hein », le nez ouvert)
  n: [
    [560, 1350, 2450, 3400],
    [1, 0.5, 0.3, 0.14],
  ],
  // (bouche fermée)
  m: [
    [255, 1050, 2150, 3000],
    [1, 0.35, 0.2, 0.1],
  ],
  // (fond de gorge, pour ronfler)
  r: [
    [520, 1150, 1750, 2900],
    [1, 0.9, 0.5, 0.2],
  ],
};
const WIDTH = [80, 100, 150, 240];

/** `pitch` : hauteur (Hz) ; `size` : plus grand, plus petite gorge ; `grit` : raclement */
const WHO = {
  kenji: { pitch: 132, size: 1.02, grit: 0.06, air: 0.16 },
  mika: { pitch: 208, size: 1.17, grit: 0.04, air: 0.14 },
  ronfle: { pitch: 92, size: 0.91, grit: 0.3, air: 0.2 },
};

/** Le hasard, toujours le même pour une graine */
function dice(seed) {
  // (il ne doit jamais tourner en rond : un souffle qui se répète siffle)
  let state = seed * 7919 + 13;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entre deux points d'une courbe [instant (s), valeur] */
function along(points, s) {
  let last = points[0];
  for (const next of points) {
    if (s <= next[0]) {
      const k = (s - last[0]) / Math.max(1e-6, next[0] - last[0]);
      return last[1] + (next[1] - last[1]) * Math.min(1, Math.max(0, k));
    }
    last = next;
  }
  return last[1];
}

/** De quelle bouche à quelle autre, et où l'on en est */
function shape(mouth, s) {
  let last = mouth[0];
  for (const next of mouth) {
    if (s <= next[0]) {
      const k = (s - last[0]) / Math.max(1e-6, next[0] - last[0]);
      const ease = Math.min(1, Math.max(0, k));
      return [MOUTH[last[1]], MOUTH[next[1]], ease * ease * (3 - 2 * ease)];
    }
    last = next;
  }
  return [MOUTH[last[1]], MOUTH[last[1]], 0];
}

/**
 * `mouth` : [s, bouche] ; `tune` : [s, demi-tons] ; `loud` : [s, voix] ;
 * `puff` : [s, souffle seul] ; `flap` : battements d'un ronflement (par s)
 */
const say = (length, mouth, tune, loud, puff = [[0, 0]], more = {}) => ({
  ...{ length, mouth, tune, loud, puff, ...more },
});

function sing(voice, piece, seed) {
  const random = dice(seed);
  const { pitch, size, grit, air } = voice;
  const { length, mouth, tune, loud, puff, flap = 0 } = piece;
  const count = Math.floor(length * RATE);
  const out = new Float32Array(count);
  const memory = WIDTH.map(() => [0, 0]);
  let [phase, drift, shake, beat, prior, soft] = [0, 0, 1, 1, 0, 0];
  for (let i = 0; i < count; i++) {
    const s = i / RATE;
    drift += (random() - 0.5) * 0.0005 - drift * 0.0006;
    const hz = pitch * 2 ** (along(tune, s) / 12);
    phase += (hz * (1 + drift) * shake) / RATE;
    if (phase >= 1) {
      phase -= 1;
      shake = 1 + (random() - 0.5) * (0.012 + 0.12 * grit);
      beat = 1 - random() * (0.05 + 0.5 * grit);
    }
    const open = phase / 0.6;
    const pulse = open < 1 ? open * open * (1 - open) * 6.75 : 0;
    // (la glotte qui claque en se fermant : c'est elle qui fait sonner la bouche)
    const edge = (pulse - prior) * 9;
    prior = pulse;
    const hiss = random() * 2 - 1;
    soft += (hiss - soft) * 0.5;
    const flutter = flap
      ? Math.max(0, Math.sin(2 * Math.PI * flap * s + drift * 90)) ** 2
      : 1;
    const voiced = (edge + (pulse - 0.32) * 0.4) * beat * along(loud, s);
    const source =
      voiced +
      soft * (air * pulse * along(loud, s) + 1.1 * flutter * along(puff, s));
    const [from, to, k] = shape(mouth, s);
    let sum = 0;
    for (let n = 0; n < 4; n++) {
      const hum = (from[0][n] + (to[0][n] - from[0][n]) * k) * size;
      const part = from[1][n] + (to[1][n] - from[1][n]) * k;
      const r = Math.exp((-Math.PI * WIDTH[n]) / RATE);
      const c = 2 * r * Math.cos((2 * Math.PI * hum) / RATE);
      const [a, b] = memory[n];
      const y = source * (1 - r) * 2 + c * a - r * r * b;
      memory[n] = [y, a];
      sum += y * part * (1 + n * 0.9) * (n % 2 ? -1 : 1);
    }
    out[i] = sum;
  }
  return leveled(out);
}

function leveled(samples) {
  const peak = samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0) || 1;
  return samples.map((x) => Math.tanh((x / peak) * 1.5));
}

/** Une petite pièce autour de la voix */
function roomy(dry) {
  const room = new Float32Array(dry.length + Math.floor(0.12 * RATE));
  room.set(dry);
  for (const [ms, back] of [
    [19, 0.14],
    [37, 0.1],
    [61, 0.06],
  ]) {
    const late = Math.floor((ms / 1000) * RATE);
    dry.forEach((x, i) => (room[i + late] += x * back));
  }
  return room;
}

// ================= les mots =================
const flat = [[0, 0]];
/** Une voix qui s'ouvre et se referme, de `a` à `b` (s) */
const swell = (a, b, force = 1) => [
  ...[
    [a, 0],
    [a + 0.045, force],
  ],
  ...[
    [b - 0.09, force * 0.7],
    [b, 0],
  ],
];
const many = (...all) => all.flat();

/** « Hm ? » : bouche fermée, et la voix qui monte */
const hm = (rise, long = 0.36) =>
  say(
    long + 0.08,
    [[0, "m"]],
    [
      [0, -1],
      [long * 0.35, -2],
      [long * 0.85, rise + 1],
    ],
    swell(0.05, long + 0.05),
    [
      [0, 0],
      [0.03, 0.5],
      [0.08, 0],
    ],
  );
/** « Hein ? » */
const hein = (rise, long = 0.34) =>
  say(
    long + 0.1,
    [
      [0, "n"],
      [long, "n"],
    ],
    [
      [0.06, 0],
      [0.15, 0],
      [long * 0.85, rise + 1],
    ],
    swell(0.07, long + 0.06),
    [
      [0, 0],
      [0.03, 0.8],
      [0.1, 0.1],
      [0.14, 0],
    ],
  );
/** Deux « hm » serrés : il réfléchit, et se met en marche */
const hmhm = say(
  0.72,
  [[0, "m"]],
  [
    [0, -2],
    [0.26, -3],
    [0.3, 0],
    [0.5, 1],
    [0.68, 3],
  ],
  many(swell(0.03, 0.24, 0.8), swell(0.3, 0.7)),
  [
    [0, 0],
    [0.02, 0.4],
    [0.05, 0],
    [0.27, 0],
    [0.29, 0.4],
    [0.33, 0],
  ],
);
/** « Oh ? Oh-oh… » */
const ohoh = say(
  0.78,
  [[0, "o"]],
  [
    [0, 3],
    [0.24, 2],
    [0.3, -1],
    [0.74, -3],
  ],
  many(swell(0.03, 0.24), swell(0.33, 0.76, 0.9)),
  [
    [0, 0],
    [0.02, 0.4],
    [0.05, 0],
    [0.28, 0],
    [0.3, 0.4],
    [0.35, 0],
  ],
);
/** « Mmh. » et un soupir : rien, finalement */
const phew = (voice = 0.8) =>
  say(
    0.95,
    [
      [0, "m"],
      [0.34, "m"],
      [0.46, "u"],
      [0.9, "u"],
    ],
    [
      [0, 1],
      [0.36, -4],
    ],
    swell(0.03, 0.38, voice),
    [
      [0.38, 0],
      [0.5, 0.32],
      [0.7, 0.2],
      [0.93, 0],
    ],
  );
/** « Hé ! » : net, retenu, jamais un cri */
const he = (long = 0.3, top = 5) =>
  say(
    long + 0.1,
    [
      [0, "e"],
      [long, "e"],
    ],
    [
      [0.05, top - 2],
      [0.11, top],
      [long, top - 4],
    ],
    swell(0.05, long + 0.05),
    [
      [0, 0],
      [0.02, 1],
      [0.07, 0.15],
      [0.1, 0],
    ],
  );
/** « Hep ! » : coupé sec */
const hep = say(
  0.26,
  [[0, "e"]],
  [
    [0.03, 4],
    [0.18, 6],
  ],
  [
    [0.03, 0],
    [0.06, 1],
    [0.17, 0.95],
    [0.18, 0],
  ],
  [
    [0, 0],
    [0.02, 0.9],
    [0.06, 0.1],
    [0.18, 0],
    [0.205, 0],
    [0.21, 0.5],
    [0.24, 0],
  ],
);
/** Il se réveille : un bâillement, puis « hein ? » */
const wake = say(
  1.5,
  [
    [0, "m"],
    [0.25, "a"],
    [0.6, "a"],
    [0.85, "u"],
    [1.05, "n"],
    [1.45, "n"],
  ],
  [
    [0, -3],
    [0.35, 4],
    [0.85, -5],
    [1.05, 0],
    [1.42, 6],
  ],
  many(
    [
      [0.02, 0],
      [0.3, 0.6],
      [0.6, 0.5],
      [0.88, 0],
    ],
    swell(1.08, 1.44),
  ),
  [
    [0, 0.05],
    [0.4, 0.16],
    [0.85, 0.3],
    [0.98, 0],
    [1.02, 0.6],
    [1.1, 0],
  ],
);
/** Une expiration qui siffle à peine, une aspiration qui racle */
const snore = (flap, rasp) =>
  say(
    2.1,
    [
      [0, "r"],
      [0.95, "r"],
      [1.1, "u"],
      [2, "u"],
    ],
    [
      [0, -12],
      [1, -10],
    ],
    [
      [0.1, 0],
      [0.5, 0.3 * rasp],
      [0.95, 0],
    ],
    [
      [0.02, 0],
      [0.35, 0.7],
      [0.85, 1],
      [0.98, 0],
      [1.2, 0],
      [1.45, 0.16],
      [2.05, 0],
    ],
    { flap },
  );

/** Une petite phrase sans mots : [bouche, demi-tons, durée (s), pause après] */
function mutter(syllables) {
  const [mouth, tune, loud] = [[], [], []];
  const puff = [[0, 0]];
  let at = 0.03;
  syllables.forEach(([vowel, tone, last, rest = 0.02], i) => {
    mouth.push([at, i % 3 ? "m" : "u"], [at + 0.045, vowel]);
    mouth.push([at + last, vowel]);
    tune.push([at, tone], [at + last, tone - 0.8]);
    loud.push(...swell(at, at + last, 0.75 + 0.25 * ((i * 7) % 3 === 0)));
    if (i % 2) {
      // (une consonne soufflée)
      puff.push([at - 0.03, 0], [at - 0.01, 0.5], [at + 0.02, 0]);
    }
    at += last + rest;
  });
  return say(at + 0.05, mouth, tune, loud, puff);
}

const CHAT = {
  kenji: mutter([
    ["o", 1, 0.13],
    ["e", 3, 0.1],
    ["a", 2, 0.16, 0.1],
    ["i", 2, 0.09],
    ["a", 0, 0.11],
    ["o", -2, 0.22],
  ]),
  mika: mutter([
    ["a", 3, 0.1],
    ["i", 2, 0.08],
    ["o", 1, 0.14, 0.07],
    ["e", 1, 0.09],
    ["a", -1, 0.1],
    ["e", -3, 0.18],
  ]),
  ronfle: mutter([
    ["o", 0, 0.18],
    ["u", 1, 0.14],
    ["a", 2, 0.2, 0.12],
    ["o", -1, 0.16],
    ["u", -3, 0.3],
  ]),
};
/** Un fredonnement de ronde : cinq notes à lui, bouche fermée */
const hum = (notes) => {
  const tune = [];
  const loud = [];
  let at = 0.04;
  for (const [tone, last] of notes) {
    tune.push([at, tone], [at + last - 0.03, tone]);
    loud.push(...swell(at, at + last, 0.7));
    at += last + 0.02;
  }
  return say(at + 0.05, [[0, "m"]], tune, loud);
};

const LINES = {
  kenji: {
    "doute-1": hm(5),
    "doute-2": hein(4),
    "cherche-1": hmhm,
    "cherche-2": ohoh,
    rien: phew(),
    "vu-1": he(),
    "vu-2": hep,
    reveil: wake,
    dort: snore(27, 0.4),
    ronde: hum([
      [0, 0.2],
      [2, 0.2],
      [4, 0.34],
      [2, 0.2],
      [-3, 0.5],
    ]),
  },
  mika: {
    "doute-1": hm(4, 0.3),
    "doute-2": hein(5, 0.28),
    "cherche-1": hmhm,
    "cherche-2": ohoh,
    rien: phew(0.5),
    "vu-1": he(0.26, 4),
    "vu-2": hep,
    reveil: wake,
    dort: snore(33, 0.15),
    ronde: CHAT.mika,
  },
  ronfle: {
    "doute-1": hm(4, 0.5),
    "doute-2": hein(3, 0.46),
    "cherche-1": hmhm,
    "cherche-2": ohoh,
    rien: phew(1),
    "vu-1": he(0.42, 6),
    "vu-2": hep,
    reveil: wake,
    dort: snore(21, 1),
    ronde: CHAT.ronfle,
  },
};

// ================= le talkie-walkie =================
/** Un filtre à deux pôles : ce qui est au-dessus ou au-dessous de `hz` */
function pass(samples, hz, high) {
  const w = (2 * Math.PI * hz) / RATE;
  const [c, al] = [Math.cos(w), Math.sin(w) / 1.4];
  const b1 = high ? -(1 + c) : 1 - c;
  const b0 = Math.abs(b1) / 2;
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return samples.map((x) => {
    const y =
      (b0 * x + b1 * x1 + b0 * x2 + 2 * c * y1 - (1 - al) * y2) / (1 + al);
    [x2, x1, y2, y1] = [x1, x, y1, y];
    return y;
  });
}
/** La voix dans un petit haut-parleur : bouton, souffle, mots écrasés, bouton */
function radio(voice, seed, blips = 1) {
  const random = dice(seed);
  const head = Math.floor(0.13 * RATE);
  const tail = Math.floor(0.2 * RATE);
  const out = new Float32Array(head + voice.length + tail);
  const end = out.length / RATE;
  for (let i = 0; i < out.length; i++) {
    const s = i / RATE;
    // (les aigus d'abord : c'est eux qui portent les mots)
    const word =
      ((voice[i - head] ?? 0) - 0.93 * (voice[i - head - 1] ?? 0)) * 9;
    const air = (random() * 2 - 1) * (s < 0.1 || s > end - 0.15 ? 0.3 : 0.06);
    // (la voix se coupe par instants, comme un mauvais signal)
    const gap = Math.sin(s * 37 + seed) > 0.93 ? 0.25 : 1;
    out[i] = Math.tanh(word * 3.2) * 0.62 * gap + air;
  }
  let heard = out;
  for (const [hz, high] of [
    [520, true],
    [520, true],
    [2600, false],
    [2600, false],
  ]) {
    heard = pass(heard, hz, high);
  }
  const press = (at, hz, force) => {
    const from = Math.floor(at * RATE);
    for (let i = 0; i < 0.03 * RATE && from + i < heard.length; i++) {
      const s = i / RATE;
      heard[from + i] +=
        (Math.sin(2 * Math.PI * hz * s) + (random() * 2 - 1) * 0.6) *
        Math.exp(-s * 230) *
        force;
    }
  };
  press(0.004, 1250, 0.3);
  for (let n = 0; n < blips; n++) {
    press(end - 0.05 + n * 0.03, 980, 0.26);
  }
  return leveled(heard);
}

// ================= les clés =================
/** Un trousseau à la ceinture : quelques petits chocs de métal mat */
function keys(seed, count, low) {
  const random = dice(seed);
  const out = new Float32Array(Math.floor(0.3 * RATE));
  for (let n = 0; n < count; n++) {
    const from = Math.floor(
      (0.005 + 0.11 * (n / count) + 0.03 * random()) * RATE,
    );
    const force = 0.35 + 0.65 * random();
    const tones = [1, 1.47, 2.09].map((k) => low * k * (0.9 + 0.25 * random()));
    for (let i = 0; i < 0.1 * RATE && from + i < out.length; i++) {
      const s = i / RATE;
      const ring = tones.reduce(
        (sum, hz, k) =>
          sum + Math.sin(2 * Math.PI * hz * s) * Math.exp(-s * (85 + 50 * k)),
        0,
      );
      out[from + i] +=
        (ring * 0.4 + (random() * 2 - 1) * Math.exp(-s * 400)) * force;
    }
  }
  return leveled(out);
}

/** À la même force d'un son à l'autre, et sans claquement aux bouts */
function even(samples) {
  const loud = Math.sqrt(
    samples.reduce((sum, x) => sum + x * x, 0) / samples.length,
  );
  const peak = samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
  const k = Math.min(0.2 / loud, 0.86 / peak);
  return samples.map(
    (x, i) => x * k * Math.min(1, i / 90, (samples.length - 1 - i) / 400),
  );
}

function write(file, samples) {
  const bytes = Buffer.alloc(samples.length * 2);
  samples.forEach((x, i) => bytes.writeInt16LE(Math.round(x * 32767), i * 2));
  const { status, stderr } = spawnSync(
    "ffmpeg",
    [
      ...["-v", "error", "-y", "-f", "s16le", "-ar", `${RATE}`, "-ac", "1"],
      ...["-i", "-", "-af", "highpass=f=70,lowpass=f=7000"],
      ...["-b:a", "96k", file],
    ],
    { input: bytes },
  );
  if (status !== 0) {
    throw new Error(`${file} : ${stderr}`);
  }
}

/** Ceux que l'utilisateur a gardés à l'oreille, le 1er janvier 2027 */
const KEPT = {
  kenji: { doubt: "doute-2", seek: "cherche-2", spotted: "vu-1" },
  mika: { doubt: "doute-1", seek: "cherche-2", spotted: "vu-1" },
  ronfle: { doubt: "doute-2", seek: "cherche-2", spotted: "vu-1" },
};
const ALL = {
  ...{ relief: "rien", radio: "radio", snore: "dort", wake: "reveil" },
  ...{ round: "ronde", keys1: "cles-1", keys2: "cles-2", keys3: "cles-3" },
};
/** Entre deux sons de la banque (s) */
const GAP = 0.08;

mkdirSync(dir, { recursive: true });
const places = {};
const bank = [];
let at = 0;
Object.entries(WHO).forEach(([who, voice], n) => {
  const made = {};
  Object.entries(LINES[who]).forEach(([what, line], i) => {
    made[what] = roomy(sing(voice, line, n * 40 + i));
  });
  made.radio = radio(sing(voice, CHAT[who], n * 40 + 20), n + 3);
  const [count, low] = { kenji: [3, 2300], mika: [2, 2700], ronfle: [7, 1750] }[
    who
  ];
  for (let i = 0; i < 3; i++) {
    made[`cles-${i + 1}`] = keys(n * 40 + 30 + i, count, low);
  }
  for (const what of Object.keys(made)) {
    made[what] = even(made[what]);
    write(`${dir}${who}-${what}.mp3`, made[what]);
  }
  places[who] = Object.entries({ ...KEPT[who], ...ALL }).map(([name, what]) => {
    const clip = made[what];
    const place = `${name}: [${at.toFixed(4)}, ${(clip.length / RATE).toFixed(4)}]`;
    bank.push(clip, new Float32Array(Math.round(GAP * RATE)));
    at += clip.length / RATE + Math.round(GAP * RATE) / RATE;
    return place;
  });
});
const whole = new Float32Array(bank.reduce((sum, a) => sum + a.length, 0));
let filled = 0;
for (const part of bank) {
  whole.set(part, filled);
  filled += part.length;
}
write(`${root}src/assets/sounds/guards.mp3`, whole);
const lines = Object.entries(places).map(
  ([who, all]) => `  ${who}: {\n    ${all.join(",\n    ")},\n  },`,
);
writeFileSync(
  `${root}src/app/audio/guards-bank.ts`,
  `import type { WATCHMEN } from "../sim/cast";
import type { Clip } from "./bank";

export type Watchman = (typeof WATCHMEN)[number];
/** Ce que dit un garde */
export type GuardLine =
  | ("doubt" | "seek" | "spotted" | "relief")
  | ("radio" | "snore" | "wake" | "round");
type Keys = "keys1" | "keys2" | "keys3";

/** Fabriqué par tools/make-guards.mjs : la place de chaque son dans guards.mp3 (début et durée, s) */
export const GUARD_CLIPS: Readonly<
  Record<Watchman, Readonly<Record<GuardLine | Keys, Clip>>>
> = {
${lines.join("\n")}
};
`,
);
