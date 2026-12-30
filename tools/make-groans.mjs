/**
 * Fabrique les voix des morts-vivants, sans enregistrement ni service en ligne : une
 * glotte irrégulière, un souffle, et une bouche faite de quatre résonances.
 * Écrit design/sounds/morts/<qui>-<quoi>.mp3.   node tools/make-groans.mjs [qui]
 */
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const RATE = 44100;
const dir = fileURLToPath(new URL("../design/sounds/morts/", import.meta.url));

/** Les quatre résonances de chaque voyelle (Hz) */
const VOWELS = {
  a: [730, 1090, 2440, 3400],
  o: [500, 850, 2400, 3300],
  u: [320, 760, 2250, 3200],
  e: [530, 1700, 2450, 3500],
  // (bouche fermée)
  m: [240, 950, 2100, 3000],
  // (fond de gorge)
  r: [580, 1180, 1650, 3000],
};
const WIDTH = [90, 110, 170, 260];
// (le haut-parleur d'un téléphone n'a pas de graves : la bouche compte plus que la glotte)
const PART = [1, 0.85, 0.45, 0.2];

/**
 * `pitch` : hauteur (Hz) ; `size` : longueur de la gorge ; `grit` : raclement ;
 * `air` : souffle ; `wet` : gargouillis
 */
const WHO = {
  suaire: { pitch: 148, size: 1.12, grit: 0.35, air: 0.5, wet: 0 },
  compost: { pitch: 72, size: 0.9, grit: 0.6, air: 0.25, wet: 0.55 },
  canape: { pitch: 98, size: 0.98, grit: 0.4, air: 0.3, wet: 0.1 },
  rogaton: { pitch: 122, size: 1.04, grit: 0.85, air: 0.35, wet: 0.15 },
  demesure: { pitch: 54, size: 0.78, grit: 0.7, air: 0.3, wet: 0.1 },
  girolle: { pitch: 64, size: 0.84, grit: 0.5, air: 0.2, wet: 0.85 },
  frisson: { pitch: 118, size: 1.06, grit: 0.45, air: 0.4, wet: 0 },
  // (les yōkai : l'un n'a plus de bouche, l'autre n'a presque qu'une langue)
  personne: { pitch: 112, size: 0.9, grit: 0.12, air: 0.3, wet: 0 },
  pepin: { pitch: 210, size: 1.3, grit: 0.3, air: 0.3, wet: 0.6 },
  // (un vieux batracien plein d'eau ; une dame très bien élevée)
  glouglou: { pitch: 78, size: 0.86, grit: 0.35, air: 0.2, wet: 0.9 },
  etirette: { pitch: 236, size: 1.2, grit: 0.08, air: 0.45, wet: 0 },
  // (une femme qui a trop pleuré ; une veuve qui ronronne, et claque des ongles)
  rancune: { pitch: 196, size: 1.08, grit: 0.3, air: 0.7, wet: 0.05 },
  filandre: { pitch: 158, size: 1.1, grit: 0.25, air: 0.55, wet: 0 },
};

/** Un frottement de tissu : des coups de chiffon, de `at` pendant `last` (s) */
const rub = (strokes) => {
  let [slow, prior] = [0, 0];
  return (s, random) => {
    const hiss = random() * 2 - 1;
    slow += (hiss - slow) * 0.45;
    const edge = slow - prior;
    prior = slow;
    return strokes.reduce((sum, [at, last, force]) => {
      const k = (s - at) / last;
      return k > 0 && k < 1 ? sum + edge * force * Math.sin(Math.PI * k) : sum;
    }, 0);
  };
};
/** Un ressort qu'on lâche : une note qui plonge en vibrant */
const spring = (from, force) => (s) => {
  const t = s - from;
  const sweep =
    2 * Math.PI * (190 * t + 16 * Math.sin(t * 58) * Math.exp(-3 * t));
  return t > 0 ? Math.sin(sweep) * Math.exp(-5.5 * t) * force : 0;
};
/** Du bois et du papier huilé qu'on plie : des craquements serrés jusqu'à `until` (s) */
const creak = (until, force) => {
  let left = 0;
  let ring = 0;
  return (s, random) => {
    if (s < until && random() < (30 + 160 * (s / until)) / RATE) {
      left = 1;
      ring = 900 + random() * 1300;
    }
    left *= 0.996;
    return left * Math.sin(2 * Math.PI * ring * s) * force;
  };
};
/** Des bulles qui remontent : `rate` par seconde, entre `from` et `until` (s) */
const bubbles = (from, until, rate, force) => {
  const live = [];
  return (s, random) => {
    if (s > from && s < until && random() < rate / RATE) {
      live.push({ at: s, tone: 260 + random() * 420 });
    }
    return live.reduce((sum, { at, tone }) => {
      const t = s - at;
      const rise = 2 * Math.PI * tone * (t + 5 * t * t);
      return t < 0.09
        ? sum + Math.sin(rise) * Math.sin((Math.PI * t) / 0.09) * force
        : sum;
    }, 0);
  };
};
/** Un jet d'eau, de `from` pendant `last` (s) */
const jet = (from, last, force) => {
  let slow = 0;
  return (s, random) => {
    slow += (random() * 2 - 1 - slow) * 0.3;
    const k = (s - from) / last;
    return k > 0 && k < 1 ? slow * force * (1 - k) * Math.min(1, k * 14) : 0;
  };
};
/** Une peau qu'on étire : un grincement qui monte, de `from` à `until` (s) */
const stretch = (from, until, force) => {
  let phase = 0;
  return (s) => {
    const k = (s - from) / (until - from);
    if (k <= 0 || k >= 1) {
      return 0;
    }
    phase += (150 + 520 * k * k + 26 * Math.sin(s * 71)) / RATE;
    const grip = 0.55 + 0.45 * Math.sin(2 * Math.PI * (19 + 24 * k) * s);
    return ((phase % 1) - 0.5) * grip * Math.sin(Math.PI * k) ** 0.6 * force;
  };
};
/** L'air qu'on fend : un souffle bref et haut */
const whip = (from, last, force) => {
  let [slow, prior] = [0, 0];
  return (s, random) => {
    slow += (random() * 2 - 1 - slow) * 0.35;
    const edge = slow - prior * 0.7;
    prior = slow;
    const k = (s - from) / last;
    return k > 0 && k < 1 ? edge * Math.sin(Math.PI * k) ** 2 * force : 0;
  };
};
/** Des ongles sur du dur : [instant (s), force] */
const taps = (hits) => (s, random) =>
  hits.reduce((sum, [at, force], i) => {
    const t = s - at;
    if (t < 0 || t > 0.07) {
      return sum;
    }
    const tone = 1650 + ((i * 577) % 900);
    const knock =
      Math.sin(2 * Math.PI * tone * t) * Math.exp(-120 * t) +
      Math.sin(2 * Math.PI * 610 * t) * Math.exp(-75 * t) * 0.7 +
      (random() * 2 - 1) * Math.exp(-420 * t) * 0.8;
    return sum + knock * force;
  }, 0);
/** De la soie qu'on tire : un crissement fin, par saccades, de `from` à `until` (s) */
const silk = (from, until, force) => {
  let [a, b] = [0, 0];
  return (s, random) => {
    const k = (s - from) / (until - from);
    if (k <= 0 || k >= 1) {
      return 0;
    }
    const grip = Math.max(0, Math.sin(2 * Math.PI * (34 + 46 * k) * s)) ** 2;
    const c = 2 * 0.9 * Math.cos((2 * Math.PI * (2100 + 1700 * k)) / RATE);
    const y = (random() * 2 - 1) * 0.5 * grip + c * a - 0.9 ** 2 * b;
    [a, b] = [y, a];
    return y * Math.sin(Math.PI * k) ** 0.5 * force;
  };
};
/** Un choc sourd, à `at` (s) */
const thud = (at, force) => (s, random) => {
  const t = s - at;
  return t > 0 && t < 0.4
    ? (Math.sin(2 * Math.PI * (150 * t - 130 * t * t)) * Math.exp(-13 * t) +
        (random() * 2 - 1) * Math.exp(-48 * t) * 0.8) *
        force
    : 0;
};
/** Du bois laqué qui se fend, à `at` (s) */
const split = (at, force) => {
  const parts = [0, 0.045, 0.07, 0.16].map((late, i) => [at + late, i]);
  return (s, random) =>
    parts.reduce((sum, [from, i]) => {
      const t = s - from;
      return t > 0 && t < 0.2
        ? sum +
            ((random() * 2 - 1) * Math.exp(-90 * t) +
              Math.sin(2 * Math.PI * (980 - 170 * i) * t) * Math.exp(-42 * t)) *
              force *
              (i ? 0.55 : 1)
        : sum;
    }, 0);
};
const both =
  (...all) =>
  (s, random) =>
    all.reduce((sum, one) => sum + one(s, random), 0);

/** `tune` : [part du temps, hauteur] ; `loud` : [part, force] ; `mouth` : voyelles */
const groan = (length, mouth, tune, loud, more = {}) => ({
  ...{ length, mouth, tune, loud, ...more },
});
const SWELL = [
  [0, 0],
  [0.12, 0.7],
  [0.45, 1],
  [0.8, 0.6],
  [1, 0],
];
const RALES = [
  groan(
    1.5,
    "mur",
    [
      [0, 0.9],
      [0.4, 1.12],
      [1, 0.72],
    ],
    SWELL,
  ),
  groan(
    1.9,
    "uoam",
    [
      [0, 0.8],
      [0.55, 1.25],
      [1, 0.8],
    ],
    SWELL,
    { grit: 1.2 },
  ),
  groan(
    1.1,
    "rra",
    [
      [0, 1.05],
      [0.3, 0.95],
      [1, 0.62],
    ],
    SWELL,
    { grit: 1.5 },
  ),
];
/** Des bouffées courtes : hoquet, toux, ricanement */
const bursts = (times, deep = 0) => {
  const loud = [[0, 0]];
  for (const [at, last, force] of times) {
    loud.push([at, deep], [at + 0.012, force], [at + last, deep]);
  }
  return [...loud, [1, 0]];
};
/** Ceux des yōkai, à eux seuls */
const OWN = {
  // Elle gémit sans reprendre son souffle, renifle, puis appelle tout bas
  rancune: [
    groan(
      1.8,
      "uuoau",
      [
        [0, 1],
        [0.35, 1.22],
        [0.42, 1.1],
        [0.7, 1.16],
        [1, 0.7],
      ],
      SWELL,
      { air: 1.3 },
    ),
    groan(
      1.2,
      "ueuu",
      [
        [0, 1.4],
        [0.2, 1.2],
        [0.5, 1.35],
        [1, 0.9],
      ],
      bursts([
        [0.02, 0.12, 0.6],
        [0.2, 0.12, 0.8],
        [0.45, 0.5, 1],
      ]),
      { air: 1.4 },
    ),
    groan(
      1.7,
      "raora",
      [
        [0, 0.62],
        [0.5, 0.75],
        [1, 0.5],
      ],
      SWELL,
      { grit: 2.6 },
    ),
  ],
  // Elle ronronne, rit bouche fermée, puis souffle entre ses crochets
  filandre: [
    groan(
      1.4,
      "mumom",
      [
        [0, 0.9],
        [0.5, 1.1],
        [1, 0.8],
      ],
      SWELL,
      {
        flap: 23,
        foley: taps([
          [0.15, 0.4],
          [0.23, 0.35],
          [0.31, 0.45],
          [0.98, 0.4],
          [1.05, 0.3],
        ]),
      },
    ),
    groan(
      1.1,
      "mmumm",
      [
        [0, 1.5],
        [0.4, 1.35],
        [1, 1.05],
      ],
      bursts([
        [0.02, 0.1, 0.8],
        [0.17, 0.1, 0.9],
        [0.32, 0.1, 1],
        [0.5, 0.42, 0.7],
      ]),
      { flap: 31 },
    ),
    groan(
      1.3,
      "reea",
      [
        [0, 0.8],
        [0.5, 1.2],
        [1, 0.7],
      ],
      SWELL,
      { air: 1.8, flap: 38, grit: 1.6 },
    ),
  ],
  // Bouche fermée : un soupir de fin de journée, un « mm » poli, une question
  personne: [
    groan(
      1.3,
      "mmm",
      [
        [0, 1.15],
        [0.3, 1.2],
        [1, 0.72],
      ],
      SWELL,
      { air: 2 },
    ),
    groan(
      0.9,
      "mum",
      [
        [0, 1],
        [0.45, 1.3],
        [0.55, 1],
        [1, 1.1],
      ],
      bursts([
        [0.02, 0.3, 0.8],
        [0.45, 0.4, 1],
      ]),
    ),
    groan(
      1.2,
      "mmum",
      [
        [0, 0.9],
        [0.6, 1],
        [1, 1.6],
      ],
      SWELL,
    ),
  ],
  // Il marmonne sous l'eau, coasse, puis déglutit
  glouglou: [
    groan(
      1.3,
      "ououo",
      [
        [0, 0.9],
        [0.5, 1.15],
        [1, 0.8],
      ],
      SWELL,
      { flap: 11, foley: bubbles(0.1, 1.1, 16, 0.4) },
    ),
    groan(
      1,
      "rara",
      [
        [0, 1],
        [0.4, 1.3],
        [1, 0.9],
      ],
      bursts([
        [0.02, 0.3, 0.9],
        [0.46, 0.38, 1],
      ]),
      { flap: 27, grit: 1.4 },
    ),
    groan(
      1.4,
      "muomu",
      [
        [0, 0.8],
        [0.6, 1.3],
        [1, 0.7],
      ],
      SWELL,
      { foley: bubbles(0.6, 1.2, 26, 0.5) },
    ),
  ],
  // Elle fredonne trois notes qui descendent, soupire, puis s'étonne poliment
  etirette: [
    groan(
      1.5,
      "mmmm",
      [
        [0, 1.06],
        [0.2, 1.06],
        [0.26, 1],
        [0.46, 1],
        [0.52, 0.8],
        [0.8, 0.75],
        [1, 0.71],
      ],
      [
        [0, 0],
        [0.06, 0.8],
        [0.2, 0.6],
        [0.26, 0.9],
        [0.46, 0.5],
        [0.54, 0.9],
        [1, 0],
      ],
    ),
    groan(
      1.2,
      "aaum",
      [
        [0, 1.25],
        [0.3, 1.15],
        [1, 0.75],
      ],
      SWELL,
      { air: 2.2 },
    ),
    groan(
      0.8,
      "mara",
      [
        [0, 0.95],
        [0.5, 1],
        [0.7, 1.35],
        [1, 1.5],
      ],
      SWELL,
      { air: 1.4 },
    ),
  ],
  // La langue bat : « bleu-bleu-bleu », puis un bâillement mou
  pepin: [
    groan(
      1.1,
      "eueae",
      [
        [0, 0.9],
        [0.5, 1.3],
        [1, 0.8],
      ],
      SWELL,
      { flap: 13, wet: 0.9 },
    ),
    groan(
      1.4,
      "uaeau",
      [
        [0, 0.7],
        [0.4, 1.5],
        [1, 0.6],
      ],
      SWELL,
      { flap: 9, wet: 0.8 },
    ),
    groan(
      0.8,
      "eae",
      [
        [0, 1.3],
        [0.5, 1.6],
        [1, 1],
      ],
      SWELL,
      { flap: 19, wet: 1 },
    ),
  ],
};
const GAGS = {
  // Sonnée : une longue plainte qui tourne, une main sur le masque
  rancune: groan(
    1.9,
    "aouaou",
    [
      [0, 1.9],
      [0.12, 1.5],
      [0.35, 1.1],
      [0.55, 1.4],
      [0.75, 0.95],
      [1, 0.7],
    ],
    [
      [0, 0],
      [0.02, 1],
      [0.3, 0.5],
      [0.55, 0.75],
      [0.75, 0.4],
      [1, 0],
    ],
  ),
  // Sur le dos : elle s'étrangle, vexée, et ses ongles battent l'air
  filandre: groan(
    1.8,
    "aererea",
    [
      [0, 1.9],
      [0.2, 1.3],
      [0.5, 1.6],
      [0.7, 1.3],
      [1, 1.7],
    ],
    bursts([
      [0.01, 0.16, 1],
      [0.24, 0.12, 0.7],
      [0.42, 0.12, 0.8],
      [0.6, 0.32, 0.7],
    ]),
    {
      flap: 33,
      foley: both(
        thud(0.02, 1.1),
        taps(
          Array.from({ length: 13 }, (_, i) => [
            0.35 + i * 0.105 + (i % 3) * 0.018,
            0.5 + (i % 2) * 0.2,
          ]),
        ),
      ),
    },
  ),
  // Il avale de travers, et hoquette une bulle
  glouglou: groan(
    1.5,
    "ruouoo",
    [
      [0, 1],
      [0.4, 0.8],
      [0.55, 1.9],
      [0.7, 0.9],
      [1, 0.7],
    ],
    bursts([
      [0.02, 0.32, 0.8],
      [0.5, 0.08, 1],
      [0.72, 0.2, 0.6],
    ]),
    { flap: 15, foley: bubbles(0.75, 1.35, 30, 0.6) },
  ),
  // Un petit rire derrière sa manche, qui finit étourdi
  etirette: groan(
    1.5,
    "ueueuoa",
    [
      [0, 1.5],
      [0.5, 1.3],
      [0.62, 1.1],
      [0.8, 1.35],
      [1, 0.8],
    ],
    bursts([
      [0.02, 0.07, 0.8],
      [0.14, 0.07, 0.9],
      [0.26, 0.07, 1],
      [0.38, 0.07, 0.8],
      [0.56, 0.38, 0.7],
    ]),
    { air: 1.6 },
  ),
  // Il s'éclaircit la gorge, puis s'excuse, sans ouvrir la bouche
  personne: groan(
    1.4,
    "mmmumm",
    [
      [0, 0.9],
      [0.3, 0.8],
      [0.4, 1.3],
      [0.7, 1.1],
      [1, 0.9],
    ],
    bursts([
      [0.02, 0.07, 1],
      [0.13, 0.09, 0.9],
      [0.42, 0.12, 0.6],
      [0.6, 0.1, 0.7],
      [0.74, 0.22, 0.6],
    ]),
    { grit: 3 },
  ),
  // Il fait vibrer sa langue au vent, et avale de travers
  pepin: groan(
    1.5,
    "eeaeuo",
    [
      [0, 1.1],
      [0.6, 0.8],
      [0.7, 1.9],
      [1, 0.8],
    ],
    [
      [0, 0],
      [0.06, 1],
      [0.58, 0.8],
      [0.64, 0],
      [0.7, 1],
      [0.78, 0.2],
      [1, 0],
    ],
    { flap: 24, wet: 1, air: 2.4 },
  ),
  // Un râle distingué, coupé d'un hoquet
  suaire: groan(
    ...[
      1.5,
      "uoeeu",
      [
        [0, 0.95],
        [0.38, 1.1],
        [0.42, 2.1],
        [0.5, 1.2],
      ],
    ],
    [
      [0, 0],
      [0.1, 0.6],
      [0.36, 0.7],
      [0.4, 0],
      [0.42, 1],
      [0.48, 0.1],
      [0.6, 0],
      [0.72, 0.45],
      [1, 0],
    ],
  ),
  // Un rot de jardinier
  compost: groan(
    ...[
      1.25,
      "orao",
      [
        [0, 1.15],
        [0.3, 0.85],
        [1, 0.6],
      ],
    ],
    [
      [0, 0],
      [0.03, 1],
      [0.6, 0.9],
      [0.85, 0.7],
      [1, 0],
    ],
    { grit: 1.7, flap: 21 },
  ),
  // Un bâillement
  canape: groan(
    ...[
      2.1,
      "maaom",
      [
        [0, 0.95],
        [0.35, 1.75],
        [0.6, 1.5],
        [1, 0.7],
      ],
    ],
    [
      [0, 0],
      [0.15, 0.35],
      [0.4, 0.9],
      [0.7, 0.8],
      [1, 0],
    ],
    { air: 1.8, grit: 0.4 },
  ),
  // Un gargarisme
  rogaton: groan(
    ...[
      1.6,
      "rara",
      [
        [0, 1],
        [0.5, 1.25],
        [1, 0.85],
      ],
    ],
    SWELL,
    { flap: 17, wet: 1 },
  ),
  // Un ricanement de savant
  demesure: groan(
    ...[
      1.6,
      "aeaeau",
      [
        [0, 1.9],
        [0.5, 1.7],
        [1, 0.95],
      ],
    ],
    bursts([
      [0.02, 0.1, 0.8],
      [0.17, 0.1, 0.9],
      [0.32, 0.1, 1],
      [0.47, 0.1, 0.9],
      [0.63, 0.3, 0.8],
    ]),
  ),
  // Des bulles, puis un petit pet de champignon
  girolle: groan(
    ...[
      1.5,
      "uouom",
      [
        [0, 0.8],
        [0.6, 1.15],
        [0.68, 1.9],
        [1, 1.1],
      ],
    ],
    [
      [0, 0],
      [0.12, 0.7],
      [0.55, 0.6],
      [0.62, 0],
      [0.66, 0.9],
      [0.95, 0.5],
      [1, 0],
    ],
    { flap: 27, wet: 1 },
  ),
  // Il bat la mesure avec la gorge : poum, tchac, poum-poum, tchac
  frisson: groan(
    ...[
      1.75,
      "uauuau",
      [
        [0, 0.8],
        [0.2, 1.7],
        [0.42, 0.8],
        [0.62, 0.8],
        [0.8, 1.8],
        [1, 1.2],
      ],
    ],
    bursts([
      [0.02, 0.12, 1],
      [0.22, 0.07, 0.9],
      [0.42, 0.08, 0.9],
      [0.55, 0.1, 1],
      [0.76, 0.18, 0.9],
    ]),
    { air: 1.6 },
  ),
};
const CRY = [
  [0, 0],
  [0.04, 1],
  [0.6, 0.9],
  [1, 0],
];
const CRIES = {
  // Elle jaillit en hurlant, et les griffes s'abattent (« Surge » : à 0,5 s)
  rancune: groan(
    1.3,
    "eaaaea",
    [
      [0, 1.5],
      [0.12, 3.1],
      [0.4, 3.4],
      [0.6, 2.7],
      [1, 1.5],
    ],
    [
      [0, 0],
      [0.03, 1],
      [0.5, 0.95],
      [0.75, 0.5],
      [1, 0],
    ],
    { grit: 2.4, foley: both(jet(0, 0.3, 2.2), whip(0.42, 0.24, 3)) },
  ),
  // Ses yeux s'ouvrent, la soie crisse, puis le fil part (« Weave » : à 0,74 s)
  filandre: groan(
    1.4,
    "mureeea",
    [
      [0, 0.8],
      [0.45, 1.4],
      [0.52, 2.2],
      [0.7, 2],
      [1, 1.1],
    ],
    [
      [0, 0],
      [0.12, 0.3],
      [0.46, 0.45],
      [0.51, 0.1],
      [0.54, 0.9],
      [0.75, 0.5],
      [1, 0],
    ],
    {
      ...{ grit: 2, flap: 36, air: 1.6 },
      foley: both(silk(0.1, 0.74, 1.1), whip(0.72, 0.34, 3)),
    },
  ),
  // Il se remplit en gargouillant, retient tout, puis le jet part (« Spout » : à 0,8 s)
  glouglou: groan(
    1.5,
    "uuoouoa",
    [
      [0, 0.8],
      [0.45, 1.6],
      [0.53, 1.8],
      [0.6, 1.2],
      [1, 0.7],
    ],
    [
      [0, 0],
      [0.1, 0.5],
      [0.46, 0.8],
      [0.51, 0.15],
      [0.54, 1],
      [0.75, 0.5],
      [1, 0],
    ],
    {
      flap: 14,
      foley: both(bubbles(0.05, 0.74, 34, 0.55), jet(0.79, 0.55, 5)),
    },
  ),
  // Une plainte qui monte avec le cou, un silence, puis il file (« Stretch » : à 0,85 s)
  etirette: groan(
    1.6,
    "muuoaaa",
    [
      [0, 0.8],
      [0.34, 1.7],
      [0.5, 2.1],
      [0.56, 2.7],
      [0.75, 2.4],
      [1, 1.3],
    ],
    [
      [0, 0],
      [0.12, 0.3],
      [0.42, 0.55],
      [0.5, 0.08],
      [0.54, 1],
      [0.72, 0.8],
      [1, 0],
    ],
    {
      grit: 2.6,
      foley: both(stretch(0.05, 0.8, 0.9), whip(0.84, 0.32, 2.6)),
    },
  ),
  // Le mouchoir frotte, puis plus rien : une voix qui crie derrière une peau (« Wipe » : à 1,02 s)
  personne: groan(
    1.7,
    "mmmmmumm",
    [
      [0, 0.8],
      [0.56, 0.8],
      [0.62, 1.6],
      [0.8, 2.7],
      [1, 2.2],
    ],
    [
      [0, 0],
      [0.55, 0],
      [0.62, 0.35],
      [0.74, 1],
      [0.9, 0.9],
      [1, 0],
    ],
    {
      grit: 4,
      foley: rub([
        [0.06, 0.16, 0.9],
        [0.36, 0.13, 2.4],
        [0.5, 0.13, 2.4],
        [0.64, 0.13, 2.6],
        [0.79, 0.2, 2.8],
      ]),
    },
  ),
  // Il se replie en craquant, puis part comme un ressort, langue au vent (« Leap » : à 0,62 s)
  pepin: groan(
    1.5,
    "uuueaae",
    [
      [0, 0.8],
      [0.38, 1.3],
      [0.43, 1.8],
      [0.7, 2.4],
      [1, 1.1],
    ],
    [
      [0, 0],
      [0.36, 0.12],
      [0.41, 0.1],
      [0.45, 1],
      [0.8, 0.7],
      [1, 0],
    ],
    { flap: 17, wet: 0.9, foley: both(creak(0.6, 0.55), spring(0.62, 0.8)) },
  ),
  suaire: groan(
    1,
    "ueea",
    [
      [0, 1.3],
      [0.3, 2.5],
      [1, 1.7],
    ],
    CRY,
    { grit: 1.8 },
  ),
  compost: groan(
    0.9,
    "rraa",
    [
      [0, 0.9],
      [0.55, 1.2],
      [1, 1.9],
    ],
    [
      [0, 0],
      [0.5, 0.7],
      [0.58, 0.1],
      [0.62, 1],
      [1, 0],
    ],
    { wet: 1, flap: 24 },
  ),
  canape: groan(
    0.8,
    "oaa",
    [
      [0, 1.1],
      [0.3, 1.7],
      [1, 1],
    ],
    CRY,
    { grit: 1.6 },
  ),
  rogaton: groan(
    1.8,
    "ueaaaa",
    [
      [0, 1],
      [0.2, 2.2],
      [0.75, 2.6],
      [1, 1.4],
    ],
    CRY,
    { grit: 1.4 },
  ),
  demesure: groan(
    1.1,
    "oaao",
    [
      [0, 1.2],
      [0.25, 2],
      [1, 0.9],
    ],
    CRY,
    { grit: 1.8 },
  ),
  girolle: groan(
    1,
    "uraa",
    [
      [0, 0.8],
      [0.55, 1.3],
      [1, 2],
    ],
    [
      [0, 0],
      [0.5, 0.7],
      [0.58, 0.1],
      [0.62, 1],
      [1, 0],
    ],
    { wet: 1, flap: 30 },
  ),
  // Un hurlement à la lune
  frisson: groan(
    1.7,
    "aouuuo",
    [
      [0, 1],
      [0.3, 2.3],
      [0.7, 2.5],
      [1, 1.5],
    ],
    CRY,
    { grit: 0.8 },
  ),
};

/** Ce que les plus forts ont de plus : <qui>-<quoi> */
const MORE = {
  rancune: {
    // Des sanglots, puis elle s'enfonce dans l'encre (« Sob »)
    sanglot: groan(
      1.5,
      "uaueuou",
      [
        [0, 1.5],
        [0.2, 1.3],
        [0.24, 1.7],
        [0.42, 1.35],
        [0.46, 1.6],
        [0.62, 1.2],
        [1, 0.6],
      ],
      bursts(
        [
          [0.03, 0.13, 0.8],
          [0.2, 0.05, 0.5],
          [0.27, 0.14, 1],
          [0.46, 0.05, 0.5],
          [0.53, 0.4, 0.9],
        ],
        0.04,
      ),
      { air: 1.3, foley: bubbles(0.95, 1.4, 38, 0.35) },
    ),
    // Le masque se fend, et ce qu'il retenait sort (« Crack » : à 0,58 s)
    masque: groan(
      1.6,
      "mmuaaaa",
      [
        [0, 0.8],
        [0.34, 1.2],
        [0.4, 2.6],
        [0.6, 3.2],
        [1, 1.2],
      ],
      [
        [0, 0],
        [0.1, 0.25],
        [0.35, 0.35],
        [0.38, 1],
        [0.7, 0.9],
        [1, 0],
      ],
      {
        grit: 3,
        foley: both(creak(0.55, 0.5), split(0.57, 2.4)),
      },
    ),
  },
  filandre: {
    // Le fil se tend et tourne, elle inspire, tombe, s'écrase (« Plunge » : à 0,9 puis 1,18 s)
    chute: groan(
      1.7,
      "ummeaaa",
      [
        [0, 1],
        [0.5, 1.2],
        [0.55, 2.7],
        [0.7, 1.9],
        [1, 0.8],
      ],
      [
        [0, 0],
        [0.3, 0.08],
        [0.51, 0.2],
        [0.55, 0.8],
        [0.7, 0.9],
        [0.85, 0.25],
        [1, 0],
      ],
      {
        ...{ grit: 2.4, flap: 36 },
        foley: both(
          silk(0.05, 0.88, 0.7),
          whip(0.88, 0.3, 2.4),
          thud(1.18, 2.4),
          taps([1.17, 1.18, 1.2, 1.21, 1.24, 1.26].map((at) => [at, 1.1])),
        ),
      },
    ),
  },
};
/** Six ongles qui marchent au-dessus de la tête, sans voix ; se rejoue à chaque foulée */
const STEPS = [
  [
    [0.01, 1],
    [0.055, 0.7],
    [0.09, 0.85],
  ],
  [
    [0.01, 0.8],
    [0.04, 1],
    [0.1, 0.65],
  ],
  [
    [0.01, 0.9],
    [0.07, 0.75],
    [0.085, 0.95],
  ],
];

function along(points, t) {
  let last = points[0];
  for (const next of points) {
    if (t <= next[0]) {
      const k = (t - last[0]) / Math.max(1e-6, next[0] - last[0]);
      return last[1] + (next[1] - last[1]) * k;
    }
    last = next;
  }
  return last[1];
}

function sing(voice, piece, seed) {
  let state = seed * 7919 + 13;
  const random = () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
  const { pitch, size } = voice;
  const { length, mouth, tune, loud, flap = 0, foley } = piece;
  const grit = Math.min(1, voice.grit * (piece.grit ?? 1));
  const air = Math.min(1, voice.air * (piece.air ?? 1));
  const wet = Math.max(voice.wet, piece.wet ?? 0);
  const count = Math.floor(length * RATE);
  const out = new Float32Array(count);
  const memory = PART.map(() => [0, 0]);
  let [phase, drift, shake, beat, bubble, sizzle, low] = [0, 0, 1, 1, 0, 0, 0];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    // (jamais deux battements pareils : c'est ce qui fait une gorge, et pas un orgue)
    drift += (random() - 0.5) * 0.0016 - drift * 0.0004;
    phase += (pitch * along(tune, t) * (1 + drift) * shake) / RATE;
    if (phase >= 1) {
      phase -= 1;
      shake = 1 + (random() - 0.5) * (0.05 + 0.2 * grit);
      beat = beat < 1 ? 1 : 1 - grit * (0.35 + 0.5 * random());
    }
    const open = phase / 0.62;
    const pulse = open < 1 ? open * open * (1 - open) * 6.75 : 0;
    const hiss = random() * 2 - 1;
    sizzle = hiss - sizzle * 0.2;
    if (bubble <= 0 && random() < (wet * 24) / RATE) {
      bubble = 1;
    }
    bubble -= 1 / (RATE * 0.035);
    const gulp = bubble > 0 ? Math.sin(Math.PI * bubble) : 0;
    let source = (pulse - 0.32) * beat + sizzle * air * (0.05 + 0.22 * pulse);
    source *= 1 - wet * 0.75 * gulp;
    const place = t * (mouth.length - 1);
    const at = Math.min(mouth.length - 2, Math.floor(place));
    const k = place - at;
    const ease = k * k * (3 - 2 * k);
    let voiced = 0;
    for (let n = 0; n < 4; n++) {
      const from = VOWELS[mouth[at]][n];
      const to = VOWELS[mouth[at + 1]][n];
      const hum = (from + (to - from) * ease) * size * (1 + 0.5 * wet * gulp);
      const r = Math.exp((-Math.PI * WIDTH[n] * (1 + grit)) / RATE);
      const c = 2 * r * Math.cos((2 * Math.PI * hum) / RATE);
      const [a, b] = memory[n];
      const y = source * (1 - r) * 2 + c * a - r * r * b;
      memory[n] = [y, a];
      voiced += y * PART[n] * (1 + n * 0.8);
    }
    const buzz = flap
      ? 0.35 + 0.65 * Math.max(0, Math.sin((2 * Math.PI * flap * i) / RATE))
      : 1;
    low += (source - low) * 0.012;
    out[i] = (voiced + low * 0.25) * along(loud, t) * buzz;
  }
  if (foley) {
    // (autour de la voix : du tissu, du bois, un ressort)
    const top = out.reduce((most, x) => Math.max(most, Math.abs(x)), 0) || 1;
    out.forEach((x, i) => (out[i] = x / top + foley(i / RATE, random)));
  }
  const peak = out.reduce((most, x) => Math.max(most, Math.abs(x)), 0) || 1;
  // (saturé, comme une gorge qui force, puis une petite pièce autour)
  const dry = out.map((x) => Math.tanh((x / peak) * (1.6 + 2.4 * grit)));
  const tail = Math.floor(0.16 * RATE);
  const room = new Float32Array(count + tail);
  room.set(dry);
  for (const [ms, back] of [
    [23, 0.2],
    [41, 0.14],
    [67, 0.1],
  ]) {
    const late = Math.floor((ms / 1000) * RATE);
    for (let i = 0; i < count; i++) {
      room[i + late] += dry[i] * back;
    }
  }
  return room;
}

function write(name, samples) {
  const peak = samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
  const bytes = Buffer.alloc(samples.length * 2);
  samples.forEach((x, i) =>
    bytes.writeInt16LE(Math.round((x / peak) * 27000), i * 2),
  );
  const { status, stderr } = spawnSync(
    "ffmpeg",
    [
      ...["-v", "error", "-y", "-f", "s16le", "-ar", `${RATE}`, "-ac", "1"],
      ...["-i", "-", "-af", "highpass=f=45,lowpass=f=7500"],
      ...["-b:a", "96k", `${dir}${name}.mp3`],
    ],
    { input: bytes },
  );
  if (status !== 0) {
    throw new Error(`${name} : ${stderr}`);
  }
}

mkdirSync(dir, { recursive: true });
const only = process.argv[2];
Object.entries(WHO).forEach(([who, voice], n) => {
  if (only && only !== who) {
    return;
  }
  (OWN[who] ?? RALES).forEach((one, i) =>
    write(`${who}-rale-${i + 1}`, sing(voice, one, n * 10 + i)),
  );
  write(`${who}-gag`, sing(voice, GAGS[who], n * 10 + 5));
  write(`${who}-cri`, sing(voice, CRIES[who], n * 10 + 6));
  Object.entries(MORE[who] ?? {}).forEach(([what, one], i) =>
    write(`${who}-${what}`, sing(voice, one, n * 10 + 7 + i)),
  );
  if (who === "filandre") {
    const mute = [[0, 0]];
    STEPS.forEach((hits, i) =>
      write(
        `filandre-pas-${i + 1}`,
        sing(
          voice,
          groan(0.22, "mm", [[0, 1]], mute, { foley: taps(hits) }),
          i,
        ),
      ),
    );
  }
});
