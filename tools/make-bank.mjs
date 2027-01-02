/**
 * Réunit les sons gardés de design/sounds/ en un seul fichier pour le jeu :
 * src/assets/sounds/bank.mp3, et la place de chacun dans src/app/audio/bank.ts.
 *   node tools/make-bank.mjs      (il faut ffmpeg)
 */
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { partsOf } from "./sound-parts.mjs";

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
  splash: "freesound/eclat-360942",
  crash: "freesound/fracas-177959",
  chain: "freesound/chaine-370877",
  glass: "freesound/vitre-221528",
};
/** Les temps du rechargement d'un revolver : prise, début et fin (s) */
const RELOAD = {
  open: ["freesound/rechargement-722902", 0.12, 0.36],
  shells: ["freesound/douilles-693125", 0.85, 1.01],
  insert: ["freesound/rechargement-722902", 1.36, 1.62],
};
/** Une balle qui frôle : les quatre passages d'une même prise (s) */
const WHIZ = "freesound/siffle-886465";
const PASSES = [
  [0.08, 0.6],
  [1.2, 1.66],
  [2.08, 2.58],
  [2.66, 3.25],
];
/** Le souffle du joueur à bout, en boucle : prise, début et fin (s) */
const BREATHS = {
  shaky: ["freesound/souffle-homme-554906", 0, 7.04],
  rough: ["mac/souffle_v1", 0.05, 7.05],
  light: ["freesound/souffle-femme-235586-propre", 0, 5.2],
  deep: ["freesound/souffle-femme-151215", 0, 4.22],
};
/** Force des respirations les plus fortes : la même pour les quatre prises */
const BREATH = 0.2;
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

/** Les voitures : prise et durée (s) ; quatre balles dans la tôle, puis le reste */
const DENTS = [1, 2, 3, 4].map((n) => [`mac/auto-tole_v${n}`, 0.5]);
const CARS = {
  steam: ["mac/auto-vapeur_v1", 3.8],
  kindle: ["mac/auto-feu_v1", 2.3],
  blast: ["mac/auto-explosion_v1", 3.3],
  scrap: ["mac/auto-debris_v1", 2.1],
  embers: ["mac/auto-epave_v1", 5.2],
};

/** Les coups de feu : prise, début et durée (s), choisis à l'écoute ; trois coups de vapeur */
const GUNS = {
  pump: ["freesound/pompe-427595", 0.052, 1.5],
  sawed: ["freesound/canon-scie-473846", 0, 1.5],
  nine: ["freesound/neuf-427592", 0.121, 0.9],
  burst: ["freesound/mitrailleuse-212601", 0, 0.3],
  assault: ["freesound/kalachnikov-386845", 0, 0.3],
  sniper: ["freesound/precision-369782", 0.006, 1.88],
  // (son claquement est une pointe : retenue, sinon elle sature)
  flintlock: [
    "flintlock",
    0,
    1.3,
    "alimiter=limit=0.16:attack=1:release=30:level=false",
  ],
  musket: ["musket", 0, 1.9],
  blunderbuss: ["blunderbuss", 0, 1.9],
};
const PUFFS = [
  ["mac/arme-vapeur_v1", 0.055, 1.2],
  ["mac/arme-vapeur_v2", 0.054, 1.2],
  ["mac/arme-vapeur_v3", 0.002, 1.2],
];
/** Force d'un coup de feu, sur ses 120 ms les plus fortes : celle du revolver */
const BANG = 0.18;

/** Les voix des morts-vivants (tools/make-groans.mjs), choisies à l'écoute */
const GROANS = {
  suaire: { rale: "rale-3", gag: "gag" },
  compost: { rale: "rale-3", gag: "gag", cri: "cri" },
  canape: { rale: "rale-3", gag: "gag", cri: "cri" },
  rogaton: { rale: "rale-3", gag: "gag", cri: "cri" },
  demesure: { rale: "rale-2", gag: "gag", cri: "cri" },
  girolle: { rale: "rale-2", gag: "gag", cri: "cri" },
  frisson: { rale: "rale-2", gag: "gag", cri: "cri" },
  personne: { rale: "rale-1", gag: "gag", cri: "cri" },
  pepin: { rale: "rale-1", gag: "gag", cri: "cri" },
  glouglou: { rale: "rale-1", gag: "gag", cri: "cri" },
  etirette: { rale: "rale-1", gag: "gag", cri: "cri" },
  rancune: {
    ...{ rale: "rale-1", gag: "gag", cri: "cri" },
    ...{ sanglot: "sanglot", masque: "masque" },
  },
  filandre: {
    ...{ rale: "rale-1", gag: "gag", cri: "cri", chute: "chute" },
    ...{ pas1: "pas-1", pas2: "pas-2", pas3: "pas-3" },
  },
};

/**
 * Un téléphone ne rend presque rien sous 500 Hz, et ces gorges sont très graves : on
 * renforce ce qu'il sait jouer, et on serre l'écart entre faible et fort
 */
const THROAT = [
  "highpass=f=130",
  "equalizer=f=750:t=o:w=1.4:g=7",
  "equalizer=f=1700:t=o:w=1.6:g=11",
  "equalizer=f=3000:t=o:w=1.2:g=8",
  "acompressor=threshold=0.12:ratio=5:attack=4:release=90:makeup=3",
  "alimiter=limit=0.9:level=true",
].join(",");

/** De quoi amener la crête à 0,85 */
const leveled = (data) =>
  0.85 / data.reduce((most, v) => Math.max(most, Math.abs(v)), 0);

/** De quoi donner à toutes les respirations la même force à l'oreille */
const breathing = (data) => {
  const size = Math.round(RATE * 0.05);
  const loud = [];
  for (let i = 0; i + size <= data.length; i += size) {
    const part = data.subarray(i, i + size);
    loud.push(Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / size));
  }
  loud.sort((a, b) => a - b);
  return Math.min(BREATH / loud[Math.floor(loud.length * 0.92)], leveled(data));
};

/** De quoi donner à tous les coups de feu la même force à l'oreille */
const banging = (data) => {
  const size = Math.round(RATE * 0.12);
  let [sum, most] = [0, 0];
  data.forEach((v, i) => {
    sum += v * v - (i < size ? 0 : data[i - size] ** 2);
    most = Math.max(most, sum);
  });
  return BANG / Math.sqrt(most / size);
};

const pcm = [];
let at = 0;
function add(name, [from, to], level = leveled, effect = "") {
  const { stdout } = spawnSync(
    "ffmpeg",
    [
      ...["-v", "error", "-i", `${root}design/sounds/${name}.mp3`],
      ...[
        "-af",
        `atrim=${from}:${to},asetpts=PTS-STARTPTS${effect && `,${effect}`}`,
      ],
      ...["-ac", "1", "-ar", `${RATE}`, "-f", "f32le", "-"],
    ],
    { maxBuffer: 1 << 28 },
  );
  const data = new Float32Array(new Uint8Array(stdout).buffer);
  const size = level(data);
  // (même volume pour tous, et des bords qui ne claquent pas)
  const edge = RATE * 0.02;
  const start = level === breathing ? edge : 1e-9;
  const clip = data.map(
    (v, i) => v * size * Math.min(1, i / start, (data.length - i) / edge),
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
const reload = Object.fromEntries(
  Object.entries(RELOAD).map(([key, [name, from, to]]) => [
    key,
    add(name, [from, to]),
  ]),
);
const whizzes = PASSES.map((part) => add(WHIZ, part));
const breaths = Object.fromEntries(
  Object.entries(BREATHS).map(([key, [name, from, to]]) => [
    key,
    add(name, [from, to], breathing),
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

// (à la fin : la place des autres sons ne change pas)
const groans = Object.fromEntries(
  Object.entries(GROANS).map(([who, takes]) => [
    who,
    Object.fromEntries(
      Object.entries(takes).map(([kind, take]) => [
        kind,
        add(
          `morts/${who}-${take}`,
          ...[[0, 3], leveled, kind.startsWith("pas") ? "" : THROAT],
        ),
      ]),
    ),
  ]),
);

const dents = DENTS.map(([name, to]) => add(name, [0, to]));
const cars = Object.fromEntries(
  Object.entries(CARS).map(([key, [name, to]]) => [key, add(name, [0, to])]),
);
const shot = ([name, from, length, effect]) =>
  add(name, [from, from + length], banging, effect);
const guns = Object.fromEntries(
  Object.entries(GUNS).map(([key, take]) => [key, shot(take)]),
);
const puffs = PUFFS.map(shot);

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

export const RELOAD = ${JSON.stringify(reload)} as const satisfies Record<string, Clip>;

export const WHIZZES = ${JSON.stringify(whizzes)} as const satisfies readonly Clip[];

export const BREATHS = ${JSON.stringify(breaths)} as const satisfies Record<string, Clip>;

interface Voice {
  readonly hit: readonly Clip[];
  readonly fall: readonly Clip[];
}

export const CRIES = ${JSON.stringify(cries)} as const satisfies Record<string, Voice>;

interface Groan {
  readonly rale: Clip;
  readonly gag: Clip;
  readonly cri?: Clip;
  /** Dame Rancune : avant de plonger, et quand son masque se fend */
  readonly sanglot?: Clip;
  readonly masque?: Clip;
  /** Veuve Filandre : elle pend et tombe, et trois fois ses ongles */
  readonly chute?: Clip;
  readonly pas1?: Clip;
  readonly pas2?: Clip;
  readonly pas3?: Clip;
}

/** Les morts-vivants : un râle, un gag, et un cri avant d'attaquer */
export const GROANS = ${JSON.stringify(groans)} as const satisfies Record<string, Groan>;

/** Une balle dans la tôle, puis une voiture qui fume, brûle, explose et refroidit */
export const DENTS = ${JSON.stringify(dents)} as const satisfies readonly Clip[];

export const CARS = ${JSON.stringify(cars)} as const satisfies Record<string, Clip>;

/** Les coups de feu, tous de la même force, et trois coups du fusil à vapeur */
export const GUNS = ${JSON.stringify(guns)} as const satisfies Record<string, Clip>;

export const PUFFS = ${JSON.stringify(puffs)} as const satisfies readonly Clip[];
`,
);
console.log(`${at.toFixed(1)} s de sons`);
