import { isTouchScreen, nativeFeel } from "../shared/native-feel";

/** Durée (ms) et force (0 à 1) */
export type Step = readonly [ms: number, force: number];

/** Calés sur les sons (`audio/sounds.ts`) et les animations */
export const PATTERNS = {
  /** Un coup sec, puis l'arme qui retombe */
  shot: [
    [28, 1],
    [34, 0.35],
  ],
  /** Le coup, puis la balle qui touche */
  hit: [
    [28, 1],
    [24, 0.25],
    [40, 0],
    [16, 0.6],
  ],
  /** Le coup, la balle, puis la cible qui claque au sol */
  down: [
    [28, 1],
    [24, 0.25],
    [40, 0],
    [18, 0.9],
    [150, 0],
    [40, 0.7],
  ],
  /** L'arc : tendu à fond, la corde lâchée, la flèche qui touche */
  taut: [[12, 0.45]],
  loose: [
    [16, 0.8],
    [22, 0.25],
  ],
  strike: [[18, 0.7]],
  swap: [[14, 0.5]],
  /** Un bouton tactile qui répond */
  tap: [[12, 0.4]],
  /** Ouvrir (0,16 s), douilles (0,42 s), insérer (0,87 s), refermer (1,17 s) */
  reload: [
    [160, 0],
    [14, 0.5],
    [246, 0],
    [10, 0.25],
    [440, 0],
    [16, 0.6],
    [284, 0],
    [26, 1],
  ],
  land: [[22, 0.45]],
  pick: [
    [16, 0.6],
    [70, 0],
    [24, 1],
  ],
  /** Touché : un coup sourd, plus long que ceux de l'arme */
  hurt: [
    [45, 0.8],
    [40, 0.3],
  ],
  die: [
    [90, 1],
    [60, 0],
    [160, 0.6],
    [120, 0.25],
  ],
  /** Les menus : se déplacer, choisir, revenir, lancer, un cran de jauge */
  move: [[9, 0.3]],
  choose: [[16, 0.6]],
  back: [[12, 0.35]],
  go: [
    [20, 0.6],
    [35, 0],
    [36, 1],
  ],
  notch: [[8, 0.35]],
  /** Vibrations cochées : à fond, pour bien sentir qu'elles marchent */
  rumble: [
    [140, 1],
    [70, 0],
    [380, 1],
  ],
} as const satisfies Record<string, readonly Step[]>;

export type HapticName = keyof typeof PATTERNS;

/** Un nouveau motif remplace celui en cours. Vide : arrêt. */
export type Buzz = (steps: readonly Step[]) => void;

export class Haptics {
  on = true;

  constructor(private readonly buzz: Buzz = createBuzz()) {}

  play(name: HapticName): void {
    if (this.on) {
      this.buzz(PATTERNS[name]);
    }
  }

  stop(): void {
    this.buzz([]);
  }
}

export const hasHaptics = (): boolean =>
  nativeFeel()?.hasVibrator() ?? ("vibrate" in navigator && isTouchScreen());

/** Le navigateur ne connaît que marche et arrêt, en commençant par marche */
export function toWeb(steps: readonly Step[]): number[] {
  const out = [0];
  let on = true;
  for (const [ms, force] of steps) {
    if (force > 0 !== on) {
      on = !on;
      out.push(0);
    }
    out[out.length - 1]! += ms;
  }
  return out;
}

function createBuzz(): Buzz {
  const native = nativeFeel();
  if (native) {
    return (steps) =>
      native.vibrate(
        steps.map(([ms]) => ms).join(),
        steps.map(([, force]) => Math.round(force * 255)).join(),
      );
  }
  return hasHaptics()
    ? (steps) => void navigator.vibrate(toWeb(steps))
    : () => undefined;
}
