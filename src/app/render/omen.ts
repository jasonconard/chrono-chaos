import type { Siege } from "../sim/horde";
import { TURNED } from "./omen-signs";

/** Où en est la bascule du quartier, chaque part de 0 (comme d'habitude) à 1 */
export interface Omen {
  /** Les néons éteints */
  readonly dark: number;
  /** Ceux qui restent hésitent */
  readonly flicker: number;
  /** La brume au ras du sol */
  readonly mist: number;
  /** Les lanternes rouges */
  readonly red: number;
  /** Les enseignes disent autre chose */
  readonly words: number;
  /** La lune rouge */
  readonly moon: number;
}

export const CALM: Omen = {
  ...{ dark: 0, flicker: 0, mist: 0 },
  ...{ red: 0, words: 0, moon: 0 },
};
const KEYS = Object.keys(CALM) as (keyof Omen)[];
/** À partir de quelle vague ; la dernière dure jusqu'au bout */
const WAVES: readonly (readonly [wave: number, omen: Omen])[] = [
  [3, { ...CALM, flicker: 0.5, mist: 0.45, dark: 0.12 }],
  [4, { ...CALM, flicker: 0.6, mist: 0.55, dark: 0.22 }],
  [5, { ...CALM, flicker: 0.6, mist: 0.65, dark: 0.36, red: 1, words: 1 }],
  [6, { ...CALM, flicker: 0.7, mist: 0.7, dark: 0.44, red: 1, words: 1 }],
  [7, { ...CALM, flicker: 0.8, mist: 0.75, dark: 0.54, red: 1, words: 1 }],
  [8, { flicker: 0.6, mist: 0.85, dark: 0.9, red: 1, words: 1, moon: 1 }],
];
/** Ce qu'il en reste pendant le repos */
const REST = { dark: 0.45, flicker: 0.5, mist: 0.75 } as const;
/** Ce que chacun parcourt en une seconde : le courant tombe vite, la brume monte lentement */
const PACE: Omen = {
  ...{ dark: 0.35, flicker: 1, mist: 0.12 },
  ...{ red: 0.3, words: 0.25, moon: 0.15 },
};

type Wave = Pick<Siege, "wave" | "resting">;

/** Vers quoi tend le quartier à cette vague ; nul : pas de Horde ici */
export function omenOf(siege: Wave | null): Omen {
  const now = [...WAVES].reverse().find(([from]) => (siege?.wave ?? 0) >= from);
  if (!now) {
    return CALM;
  }
  const [, omen] = now;
  return siege!.resting
    ? {
        ...omen,
        dark: omen.dark * REST.dark,
        flicker: omen.flicker * REST.flicker,
        mist: omen.mist * REST.mist,
      }
    : omen;
}

/** La bascule en cours : elle suit les vagues sans à-coup */
export class OmenDrift {
  readonly now: { -readonly [K in keyof Omen]: number } = { ...CALM };
  private goal = CALM;
  private wave = 0;
  private resting = false;

  /** Vrai à l'instant où le courant se met à tomber */
  update(dt: number, siege: Wave | null): boolean {
    const { wave = 0, resting = false } = siege ?? {};
    let falls = false;
    if (wave !== this.wave || resting !== this.resting) {
      this.wave = wave;
      this.resting = resting;
      const before = this.goal.dark;
      this.goal = omenOf(siege);
      falls = this.goal.dark > before;
    }
    const { goal } = this;
    for (const key of KEYS) {
      const step = PACE[key] * dt;
      const gap = goal[key] - this.now[key];
      this.now[key] =
        Math.abs(gap) <= step
          ? goal[key]
          : this.now[key] + Math.sign(gap) * step;
    }
    return falls;
  }
}

const smooth = (from: number, to: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

/** Entre éteint et allumé */
export const EDGE = 0.07;
/** Jamais tout à fait éteint : on devine encore les murs */
export const EMBER = 0.05;

/**
 * Ce qu'il reste de courant ici, de 0 à 1. La matière du décor fait le même calcul
 * (`current`, omen-light.ts) : garder les deux d'accord.
 */
export function currentAt(
  x: number,
  y: number,
  z: number,
  time: number,
  { dark, flicker }: Pick<Omen, "dark" | "flicker">,
): number {
  if (dark + flicker === 0) {
    return 1;
  }
  const { sin } = Math;
  const luck =
    0.5 +
    0.3 * sin(x * 0.53 + 1.7 * sin(z * 0.41 + y * 0.3)) +
    0.2 * sin(z * 0.67 - x * 0.29 + y * 0.9 + 2);
  const holds = EMBER + (1 - EMBER) * smooth(dark - EDGE, dark + EDGE, luck);
  const shaky = smooth(0.1, 0.3, sin(x * 0.83 - z * 0.47 + y * 0.6 + 4));
  const fit = smooth(0.35, 0.5, sin(time * 1.3 + luck * 31));
  const beat = smooth(-0.1, 0.1, sin(time * 41 + luck * 57) * sin(time * 17));
  return (dark > 0 ? holds : 1) * (1 - flicker * shaky * fit * beat);
}

/** Où cette image de la planche trouve son autre texte (px), et quand elle en change (0 à 1) */
export interface Turn {
  readonly dx: number;
  readonly dy: number;
  readonly fate: number;
}

export function turnedAt(u: number, v: number): Turn | null {
  const i = TURNED.findIndex(
    ([x, y, wide, high]) =>
      u > x - 0.6 && u < x + wide + 0.6 && v > y - 0.6 && v < y + high + 0.6,
  );
  if (i < 0) {
    return null;
  }
  const [x, y, , , toX, toY] = TURNED[i]!;
  // (l'une après l'autre, dans le désordre)
  return { dx: toX - x, dy: toY - y, fate: 0.08 + ((i * 7) % 19) * 0.045 };
}

/**
 * Le liseré de lune d'un combattant, `far` mètres plus loin : rien de jour, et d'autant plus
 * fort qu'il est loin dans le noir. On doit toujours voir venir la Horde.
 */
export const rimOf = (dark: number, far: number): number =>
  dark * (0.35 + 1.25 * smooth(3, 14, far));
