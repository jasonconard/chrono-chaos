/**
 * Réunit les sons gardés de design/sounds/ en un seul fichier pour le jeu :
 * src/assets/sounds/bank.mp3, et la place de chacun dans src/app/audio/bank.ts.
 *   node tools/make-bank.mjs      (il faut ffmpeg)
 */
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { lengthOf, partsOf } from "./sound-parts.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const RATE = 44100;
/** Silence entre deux sons, pour qu'aucun ne déborde sur l'autre (s) */
const GAP = 0.12;

/** Un son retenu sans découpage : son premier passage sonore */
const EFFECTS = {
  shot: "shot",
  reload: "reload",
  bonk: "bonk-2",
  blast: "mac/dynamite_v2",
  splash: "freesound/eclat-445109",
  whiz: "freesound/siffle-392975",
};
/** Le souffle du joueur à bout, gardé en entier : il tourne en boucle */
const BREATHS = {
  man: "freesound/souffle-homme-554907",
  woman: "freesound/souffle-femme-151215",
};
/** Les deux derniers passages de chaque prise sont le cri de chute */
const CASTS = [
  "cowboy",
  "rosa",
  "rascasse",
  "noel",
  "alba",
  "anselme",
  "johnny",
  "lady",
  "lad",
  "lass",
];

const pcm = [];
let at = 0;
function add(name, [from, to]) {
  const { stdout } = spawnSync(
    "ffmpeg",
    [
      ...["-v", "error", "-i", `${root}design/sounds/${name}.mp3`],
      ...["-af", `atrim=${from}:${to},asetpts=PTS-STARTPTS`],
      ...["-ac", "1", "-ar", `${RATE}`, "-f", "f32le", "-"],
    ],
    { maxBuffer: 1 << 28 },
  );
  const data = new Float32Array(new Uint8Array(stdout).buffer);
  const top = data.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
  // (même volume pour tous, et des bords qui ne claquent pas)
  const edge = RATE * 0.02;
  const clip = data.map(
    (v, i) => (v / top) * 0.85 * Math.min(1, (data.length - i) / edge),
  );
  const place = [
    Number(at.toFixed(4)),
    Number((clip.length / RATE).toFixed(4)),
  ];
  const gap = new Float32Array(Math.round(RATE * GAP));
  pcm.push(clip, gap);
  at += (clip.length + gap.length) / RATE;
  return place;
}

const effects = Object.fromEntries(
  Object.entries(EFFECTS).map(([key, name]) => {
    const [[from, to]] = partsOf(`${root}design/sounds/${name}.mp3`, 0.03);
    return [key, add(name, [from, to + 0.15])];
  }),
);
const breaths = Object.fromEntries(
  Object.entries(BREATHS).map(([key, name]) => [
    key,
    add(name, [0, lengthOf(`${root}design/sounds/${name}.mp3`)]),
  ]),
);
const cries = Object.fromEntries(
  CASTS.map((cast) => {
    const name = `cries-${cast}`;
    const places = partsOf(`${root}design/sounds/${name}.mp3`).map((part) =>
      add(name, part),
    );
    return [cast, { hit: places.slice(0, -2), fall: places.slice(-2) }];
  }),
);

const input = Buffer.concat(pcm.map((part) => Buffer.from(part.buffer)));
const done = spawnSync(
  "ffmpeg",
  [
    ...["-v", "error", "-y", "-f", "f32le", "-ar", `${RATE}`, "-ac", "1"],
    ...["-i", "-", "-b:a", "96k", `${root}src/assets/sounds/bank.mp3`],
  ],
  { input },
);
if (done.status !== 0) {
  throw new Error(String(done.stderr));
}
writeFileSync(
  `${root}src/app/audio/bank.ts`,
  `// Fabriqué par tools/make-bank.mjs : ne pas modifier à la main

/** Début et durée dans bank.mp3 (s) */
export type Clip = readonly [at: number, length: number];

export const EFFECTS = ${JSON.stringify(effects)} as const satisfies Record<string, Clip>;

export const BREATHS = ${JSON.stringify(breaths)} as const satisfies Record<string, Clip>;

interface Voice {
  readonly hit: readonly Clip[];
  readonly fall: readonly Clip[];
}

export const CRIES = ${JSON.stringify(cries)} as const satisfies Record<string, Voice>;
`,
);
console.log(`${at.toFixed(1)} s de sons`);
