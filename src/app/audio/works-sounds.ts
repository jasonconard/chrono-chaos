import type { MoverSpot, Style, SwitchSpot } from "../sim/works";

/** Une note qui glisse ; `rate` et `depth` : elle tremble, tant de fois par seconde et d'autant */
interface Note {
  readonly kind: "note";
  readonly from: number;
  readonly to: number;
  readonly length: number;
  readonly volume: number;
  readonly delay?: number;
  readonly rate?: number;
  readonly depth?: number;
}

/** Du bruit filtré ; `q` : autour de cette hauteur, plutôt que tout ce qui est dessous */
interface Hiss {
  readonly kind: "noise";
  readonly frequency: number;
  readonly length: number;
  readonly volume: number;
  readonly delay?: number;
  readonly q?: number;
}

/** Un son est fait de quelques bruits, joués par `Sounds` */
export type Part = Note | Hiss;

export const note = (
  from: number,
  to: number,
  length: number,
  volume: number,
  delay = 0,
): Part => ({ kind: "note", from, to, length, volume, delay });

export const wobble = (
  [from, to]: readonly [number, number],
  length: number,
  volume: number,
  [rate, depth]: readonly [number, number],
  delay = 0,
): Part => ({
  ...{ kind: "note", from, to, length, volume, delay },
  ...{ rate, depth },
});

export const hiss = (
  frequency: number,
  length: number,
  volume: number,
  delay = 0,
  q?: number,
): Part => ({
  ...{ kind: "noise", frequency, length, volume, delay },
  ...(q ? { q } : {}),
});

export const click = (delay: number, frequency: number, volume: number): Part =>
  hiss(frequency, 0.035, volume, delay, 2.5);

/** `count` fois le même petit bruit, de `from` à `to` (s) */
export const row = (
  count: number,
  [from, to]: readonly [number, number],
  make: (delay: number, i: number) => Part,
): Part[] =>
  Array.from({ length: count }, (_, i) =>
    make(from + ((to - from) * i) / (count - 1), i),
  );

export const WORKS_SOUNDS = {
  /** Le bras du levier, puis le cran où il tombe */
  lever: [
    click(0, 820, 0.7),
    note(230, 140, 0.08, 0.4, 0.03),
    click(0.09, 1350, 0.7),
    note(420, 400, 0.07, 0.16, 0.09),
  ],
  /** Un gros bouton d'acier, et sa lampe qui répond */
  press: [
    click(0, 1250, 0.65),
    note(170, 110, 0.07, 0.4),
    note(620, 616, 0.1, 0.12, 0.06),
    note(930, 926, 0.16, 0.1, 0.12),
  ],
  /** Le « ding » d'un stand de tir : le plomb, puis la clochette */
  ding: [
    click(0, 1500, 0.55),
    note(1050, 1046, 0.95, 0.26, 0.012),
    note(1054, 1050, 0.8, 0.16, 0.012),
    note(2097, 2090, 0.32, 0.06, 0.012),
    note(2890, 2880, 0.1, 0.04, 0.012),
  ],
  /** Des planches qui cèdent sous le pied, et le déclic dessous */
  sink: [
    hiss(420, 0.13, 0.6),
    note(150, 82, 0.13, 0.5),
    click(0.1, 1050, 0.45),
  ],
  lift: [note(92, 138, 0.11, 0.3), click(0.05, 1200, 0.3)],
  /** Une porte monte : un contrepoids descend, sa chaîne passe sur la poulie */
  hoist: [
    hiss(560, 0.42, 0.6, 0, 0.8),
    note(78, 116, 0.42, 0.3),
    note(196, 262, 0.4, 0.12),
    ...row(5, [0, 0.38], (delay, i) =>
      click(delay, 700 + (i % 2) * 160, 0.85 - i * 0.06),
    ),
  ],
  /** Et tape en haut, ou en bas : du bois contre du bois */
  thud: [
    note(140, 52, 0.17, 0.75),
    hiss(480, 0.1, 0.65),
    note(300, 190, 0.05, 0.25),
  ],
  /** Des barreaux dans leurs rails */
  bars: [
    hiss(480, 0.6, 0.45, 0, 0.8),
    ...row(8, [0, 0.62], (delay, i) =>
      click(delay, 980 + ((i * 5) % 3) * 210, 0.9 - (i % 2) * 0.25),
    ),
    ...row(4, [0.02, 0.5], (delay, i) =>
      note(430 + (i % 2) * 70, 410, 0.08, 0.18, delay),
    ),
  ],
  clank: [
    note(122, 48, 0.2, 0.7),
    note(392, 380, 0.3, 0.2),
    note(611, 598, 0.22, 0.12, 0.004),
    hiss(700, 0.09, 0.6),
  ],
  /** Une étagère pleine glisse, et ses bocaux tintent */
  shelf: [
    ...row(4, [0, 0.55], (delay, i) =>
      hiss(520 + (i % 2) * 90, 0.34, 0.85 - i * 0.08, delay, 0.8),
    ),
    note(66, 84, 0.85, 0.2),
    ...row(5, [0.08, 0.72], (delay, i) =>
      note(1240 + ((i * 3) % 5) * 60, 1230, 0.07, 0.05, delay),
    ),
  ],
  /** Elle se cale : sourde, tous ses livres avec */
  settle: [
    note(105, 46, 0.18, 0.6),
    hiss(300, 0.16, 0.6),
    ...row(3, [0.03, 0.12], (delay) => click(delay, 620, 0.25)),
  ],
  /** Un monte-charge qu'on lâche : le frein, puis les cordes qui se tendent */
  depart: [
    click(0, 760, 0.7),
    note(72, 124, 0.42, 0.35, 0.05),
    note(174, 262, 0.4, 0.14, 0.05),
    hiss(420, 0.5, 0.6, 0.05, 0.8),
    click(0.16, 900, 0.7),
    click(0.29, 940, 0.55),
  ],
  arrive: [
    note(128, 58, 0.24, 0.65),
    hiss(340, 0.18, 0.55),
    click(0.1, 800, 0.5),
    note(523, 521, 0.28, 0.09, 0.14),
  ],
  /** On est aspiré, puis rendu : une note qui monte, une autre qui l'attend en haut */
  warp: [
    wobble([240, 960], 0.3, 0.32, [15, 0.05]),
    note(480, 1180, 0.24, 0.14, 0.03),
    hiss(1500, 0.3, 0.24, 0, 1.1),
    note(784, 780, 0.42, 0.13, 0.22),
    note(1175, 1170, 0.36, 0.08, 0.27),
  ],
  /** Le ressort d'un tremplin, et l'air qu'on fend */
  sproing: [
    click(0, 700, 0.8),
    note(110, 300, 0.12, 0.6),
    wobble([210, 430], 0.5, 0.42, [24, 0.2], 0.02),
    hiss(820, 0.34, 0.4, 0.05, 1.3),
  ],
  /** Un tube qui chauffe : le contact, puis un petit chant qui monte */
  screen: [
    click(0, 900, 0.7),
    note(120, 190, 0.3, 0.3, 0.02),
    note(392, 588, 0.22, 0.2, 0.06),
    note(784, 784, 0.18, 0.1, 0.24),
    hiss(1700, 0.22, 0.14, 0.03, 0.9),
  ],
  /** Un cran, et de la neige à l'écran */
  channel: [
    click(0, 1100, 0.7),
    hiss(1800, 0.09, 0.24, 0.02, 0.8),
    note(520, 660, 0.09, 0.2, 0.07),
  ],
  /** L'image se referme en un point */
  dark: [
    click(0, 800, 0.65),
    note(560, 130, 0.24, 0.26, 0.02),
    note(110, 70, 0.2, 0.3, 0.02),
  ],
  /** Une lentille éclate, et ce qui l'éclairait grésille */
  blind: [
    hiss(2300, 0.07, 0.75, 0, 0.8),
    note(150, 60, 0.14, 0.55),
    ...row(5, [0.03, 0.28], (delay, i) =>
      note(1380 - i * 90, 1300 - i * 90, 0.09, 0.15 - i * 0.02, delay),
    ),
    wobble([240, 90], 0.42, 0.3, [31, 0.35], 0.09),
    ...row(4, [0.16, 0.5], (delay, i) =>
      click(delay, 1500 - i * 140, 0.4 - i * 0.07),
    ),
  ],
} as const satisfies Record<string, readonly Part[]>;

export type WorksSound = keyof typeof WORKS_SOUNDS;

/** Des univers d'acier peint ; les autres sont de bois et de fer */
const STEEL: readonly Style[] = ["tower", "alley", "karaoke"];

export function switchSound(
  { kind, style }: Pick<SwitchSpot, "kind" | "style">,
  on: boolean,
): WorksSound {
  switch (kind) {
    case "button":
      return STEEL.includes(style) ? "press" : "lever";
    case "target":
      return "ding";
    case "plate":
      return on ? "sink" : "lift";
  }
}

/** `at` : la caméra qu'il regarde, -1 s'il se lève ; `already` : il était assis */
export const watchSound = (at: number, already: boolean): WorksSound =>
  at < 0 ? "dark" : already ? "channel" : "screen";

const MOVES = {
  door: ["hoist", "thud"],
  gate: ["bars", "clank"],
  secret: ["shelf", "settle"],
  platform: ["depart", "arrive"],
} as const satisfies Record<MoverSpot["kind"], readonly WorksSound[]>;

/** Il se met en route */
export const goSound = (kind: MoverSpot["kind"]): WorksSound => MOVES[kind][0];
/** Il arrive au bout de sa course */
export const stopSound = (kind: MoverSpot["kind"]): WorksSound =>
  MOVES[kind][1];
