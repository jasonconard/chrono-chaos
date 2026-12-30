/**
 * Fabrique les bruits de pas, un jeu de quatre par matière de sol, sans enregistrement :
 * un talon, une pointe, et ce que le sol fait dessous (grains, planches, tôle, eau).
 * Écrit design/sounds/pas/<sol>-<n>.mp3, src/assets/sounds/steps.mp3 et la place de
 * chacun dans src/app/audio/steps-bank.ts.
 *   node tools/make-steps.mjs      (il faut ffmpeg)
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const RATE = 32000;
const TAKES = 4;
const GAP = 0.08;

let state = 1;
const random = () => {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
};
const between = (a, b) => a + random() * (b - a);

/** Une résonance à deux pôles : le corps de ce qu'on frappe */
function mode(hz, ring) {
  const r = Math.exp(-1 / (ring * RATE));
  const c = 2 * r * Math.cos((2 * Math.PI * hz) / RATE);
  let [a, b] = [0, 0];
  return (x) => {
    const y = x * (1 - r) * 6 + c * a - r * r * b;
    [a, b] = [y, a];
    return y;
  };
}

/** Un appui : une bouffée de bruit à travers les résonances du sol */
function knock(out, at, force, modes, fade = 0.006) {
  const bank = modes.map(([hz, ring, part]) => [
    mode(hz * between(0.93, 1.07), ring),
    part,
  ]);
  const from = Math.floor(at * RATE);
  for (let i = from; i < out.length; i++) {
    const t = (i - from) / RATE;
    const x = (random() * 2 - 1) * Math.exp(-t / fade) * force;
    out[i] += bank.reduce((sum, [ring, part]) => sum + ring(x) * part, 0);
  }
}

/** Des grains écrasés : `count` petits chocs, serrés au début, entre `at` et `at + last` */
function crunch(out, at, last, count, force, [low, high], ring = 0.0016) {
  for (let n = 0; n < count; n++) {
    const from = Math.floor((at + last * random() ** 1.5) * RATE);
    const loud = force * between(0.25, 1) ** 2;
    const grain = mode(between(low, high), ring);
    for (let i = 0; i < RATE * ring * 7 && from + i < out.length; i++) {
      out[from + i] += grain(i < 24 ? random() * 2 - 1 : 0) * loud;
    }
  }
}

/** Un souffle filtré : tissu, semelle qui glisse, gerbe d'eau */
function brush(out, at, last, force, soft, rise = 0.15) {
  let [low, slow] = [0, 0];
  const from = Math.floor(at * RATE);
  const count = Math.floor(last * RATE);
  for (let i = 0; i < count && from + i < out.length; i++) {
    const k = i / count;
    const x = random() * 2 - 1;
    low += (x - low) * soft;
    slow += (low - slow) * 0.04;
    out[from + i] +=
      (low - slow) * Math.min(1, k / rise) * (1 - k) ** 2 * force;
  }
}

/** Des gouttes qui retombent : de petites notes qui montent */
function drops(out, at, last, count, force) {
  for (let n = 0; n < count; n++) {
    const from = Math.floor((at + last * random()) * RATE);
    const hz = between(700, 2100);
    const long = between(0.018, 0.045);
    const loud = force * between(0.3, 1);
    for (let i = 0; i < long * RATE && from + i < out.length; i++) {
      const t = i / RATE;
      out[from + i] +=
        Math.sin(2 * Math.PI * hz * (t + 7 * t * t)) *
        Math.sin((Math.PI * t) / long) *
        loud;
    }
  }
}

const STONE = [
  [420, 0.005, 1],
  [1250, 0.003, 0.9],
  [2600, 0.002, 0.6],
];
const PLANK = [
  [165, 0.022, 1.3],
  [340, 0.018, 1.2],
  [720, 0.009, 0.8],
  [1500, 0.004, 0.4],
];
const PLATE = [
  [310, 0.05, 0.7],
  [830, 0.07, 0.6],
  [1730, 0.06, 0.4],
  [2950, 0.04, 0.25],
];
const SOFT = [
  [190, 0.01, 1.2],
  [430, 0.006, 0.7],
];

/** Durée (s), et ce qu'on entend : talon, puis pointe `toe` plus tard */
const SOILS = {
  stone: [
    0.24,
    (out, toe) => {
      knock(out, 0.004, 1, STONE);
      knock(out, toe, 0.55, STONE, 0.004);
      brush(out, toe, 0.09, 0.22, 0.5);
    },
  ],
  wood: [
    0.3,
    (out, toe) => {
      knock(out, 0.004, 1, PLANK, 0.008);
      knock(out, toe, 0.6, PLANK, 0.006);
      brush(out, toe, 0.07, 0.12, 0.4);
    },
  ],
  metal: [
    0.38,
    (out, toe) => {
      knock(out, 0.004, 0.9, [...PLATE, [1250, 0.003, 0.7]], 0.004);
      knock(out, toe, 0.5, PLATE, 0.004);
    },
  ],
  sand: [
    0.3,
    (out, toe) => {
      knock(out, 0.004, 0.5, SOFT, 0.012);
      crunch(out, 0, 0.12, 150, 0.5, [1100, 3600]);
      crunch(out, toe, 0.13, 120, 0.4, [1300, 4200]);
      brush(out, toe, 0.15, 0.28, 0.45, 0.3);
    },
  ],
  grass: [
    0.32,
    (out, toe) => {
      knock(out, 0.004, 0.55, SOFT, 0.012);
      brush(out, 0, 0.15, 0.5, 0.6, 0.35);
      brush(out, toe, 0.17, 0.42, 0.75, 0.35);
      crunch(out, 0.01, 0.2, 34, 0.35, [1800, 5200]);
    },
  ],
  snow: [
    0.34,
    (out, toe) => {
      knock(out, 0.004, 0.35, SOFT, 0.014);
      crunch(out, 0, 0.2, 330, 0.42, [700, 2300], 0.0024);
      crunch(out, toe, 0.18, 230, 0.36, [900, 2700], 0.0024);
    },
  ],
  carpet: [
    0.22,
    (out, toe) => {
      knock(out, 0.004, 0.8, SOFT, 0.014);
      knock(out, toe, 0.4, SOFT, 0.01);
      brush(out, 0.01, 0.13, 0.2, 0.22, 0.4);
    },
  ],
  // La rue sous la pluie : la semelle claque et décolle un film d'eau
  wet: [
    0.3,
    (out, toe) => {
      knock(out, 0.004, 0.8, STONE);
      knock(out, toe, 0.35, STONE, 0.004);
      brush(out, 0.006, 0.11, 0.62, 0.8, 0.12);
      brush(out, toe, 0.15, 0.5, 0.9, 0.4);
      drops(out, 0.05, 0.16, 4, 0.07);
    },
  ],
  // En plein dans une flaque
  puddle: [
    0.48,
    (out, toe) => {
      knock(out, 0.004, 0.5, STONE);
      brush(out, 0.004, 0.24, 1.35, 0.55, 0.08);
      brush(out, toe, 0.26, 0.85, 0.8, 0.25);
      drops(out, 0.03, 0.3, 17, 0.2);
    },
  ],
};

/** Même force à l'oreille d'une matière à l'autre : on règle sur le corps du bruit */
function leveled(out) {
  const loud = Math.sqrt(out.reduce((sum, v) => sum + v * v, 0) / out.length);
  const peak = out.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  const k = Math.min(0.13 / loud, 2.2 / peak);
  return out.map((v, i) => {
    const end = Math.min(1, (out.length - i) / (RATE * 0.03));
    return Math.tanh(v * k) * 0.92 * end;
  });
}

function encode(pcm, file) {
  const { status, stderr } = spawnSync(
    "ffmpeg",
    [
      ...["-v", "error", "-y", "-f", "f32le", "-ar", `${RATE}`, "-ac", "1"],
      ...["-i", "-", "-af", "highpass=f=110", "-b:a", "80k", file],
    ],
    { input: Buffer.from(pcm.buffer) },
  );
  if (status !== 0) {
    throw new Error(`${file} : ${stderr}`);
  }
}

mkdirSync(`${root}design/sounds/pas`, { recursive: true });
const all = [];
const places = {};
let at = 0;
Object.entries(SOILS).forEach(([soil, [length, tread]], s) => {
  places[soil] = [];
  for (let n = 0; n < TAKES; n++) {
    state = (s + 1) * 7919 + n * 104729;
    const out = new Float32Array(Math.round(length * RATE));
    tread(out, between(0.055, 0.085));
    const clip = leveled(out);
    encode(clip, `${root}design/sounds/pas/${soil}-${n + 1}.mp3`);
    places[soil].push(Number(at.toFixed(4)));
    const gap = new Float32Array(Math.round(GAP * RATE));
    all.push(clip, gap);
    at += (clip.length + gap.length) / RATE;
  }
});
const bank = new Float32Array(all.reduce((sum, a) => sum + a.length, 0));
let filled = 0;
for (const part of all) {
  bank.set(part, filled);
  filled += part.length;
}
encode(bank, `${root}src/assets/sounds/steps.mp3`);
const lines = Object.entries(SOILS).map(
  ([soil, [length]]) =>
    `  ${soil}: { at: [${places[soil].join(", ")}], length: ${length} },`,
);
writeFileSync(
  `${root}src/app/audio/steps-bank.ts`,
  `/** Fabriqué par tools/make-steps.mjs : la place de chaque pas dans steps.mp3 (s) */
export const STEPS = {
${lines.join("\n")}
} as const satisfies Record<
  string,
  { readonly at: readonly number[]; readonly length: number }
>;

export type Tread = keyof typeof STEPS;
`,
);
