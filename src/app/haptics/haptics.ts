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
  // (un blanc d'abord : sinon le déclic se perd dans l'effort)
  taut: [
    [35, 0],
    [24, 1],
    [60, 0],
  ],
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
  // (plus court ou plus faible, le moteur d'un téléphone n'a pas le temps de démarrer)
  press: [[20, 0.75]],
  move: [[12, 0.45]],
  choose: [[24, 0.95]],
  back: [[18, 0.6]],
  /** La liste des personnages passe à une autre époque */
  era: [[18, 0.7]],
  /** L'horloge s'emballe, puis le parasite déchire l'image (shared/portal.component.ts) */
  glitch: [
    [10, 0.3],
    [130, 0],
    [10, 0.35],
    [95, 0],
    [12, 0.4],
    [65, 0],
    [12, 0.5],
    [40, 0],
    [14, 0.6],
    [22, 0],
    [14, 0.7],
    [76, 0],
    [45, 1],
    [25, 0],
    [18, 0.6],
    [32, 0],
    [60, 1],
    [30, 0],
    [14, 0.5],
    [46, 0],
    [30, 0.8],
    [50, 0],
    [20, 0.35],
  ],
  go: [
    [20, 0.6],
    [35, 0],
    [36, 1],
  ],
  notch: [[14, 0.55]],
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

/** Une arme qu'on tend : temps pour la tendre à fond (s), force au bout (0 à 1) */
export interface Pull {
  readonly time: number;
  readonly force: number;
}

/** Une impulsion et son silence (ms) */
const BEAT = 50;
const HELD = 10;

/**
 * L'effort du bras depuis cette tension (0 à 1) : des impulsions toujours plus fortes,
 * qui se rejoignent. À fond, il tient : le bras tremble, plus doucement.
 */
export function effort(drawn: number, { time, force }: Pull): Step[] {
  const steps: Step[] = [];
  if (drawn >= 1) {
    for (let i = 0; i < HELD; i++) {
      steps.push([30, force * (i % 2 ? 0.35 : 0.5)], [40, 0]);
    }
    return steps;
  }
  const beats = Math.max(1, Math.round(((1 - drawn) * time * 1000) / BEAT));
  for (let i = 0; i < beats; i++) {
    const at = drawn + ((1 - drawn) * (i + 1)) / beats;
    const ms = Math.round(20 + 26 * at);
    steps.push([ms, force * (0.18 + 0.82 * at ** 1.6)], [BEAT - ms, 0]);
  }
  return steps;
}

const lasts = (steps: readonly Step[]): number =>
  steps.reduce((sum, [ms]) => sum + ms, 0) / 1000;

export class Haptics {
  on = true;
  /** Temps avant la fin du motif en cours (s), et si c'est celui de l'effort */
  private busy = 0;
  private pulling = false;

  constructor(private readonly buzz: Buzz = createBuzz()) {}

  play(name: HapticName): void {
    if (this.on) {
      this.buzz(PATTERNS[name]);
      this.busy = lasts(PATTERNS[name]);
      this.pulling = false;
    }
  }

  /** À chaque image, tant qu'on tend (0 : détendue). Passe après les autres motifs. */
  pull(drawn: number, pull: Pull, dt: number): void {
    this.busy = Math.max(0, this.busy - dt);
    if (drawn <= 0) {
      if (this.pulling) {
        this.stop();
      }
    } else if (this.on && this.busy === 0) {
      const steps = effort(drawn, pull);
      this.buzz(steps);
      this.busy = lasts(steps);
      this.pulling = true;
    }
  }

  stop(): void {
    this.busy = 0;
    this.pulling = false;
    this.buzz([]);
  }
}

export const hasHaptics = (): boolean =>
  nativeFeel()?.hasVibrator() ?? ("vibrate" in navigator && isTouchScreen());

/** Un navigateur n'a pas la main sur la force : plus court, on ne sent rien (ms) */
const FELT = 20;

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
  // (les rangs pairs vibrent ; une marche de 0 ne sert qu'à commencer par un silence)
  return out.map((ms, i) => (i % 2 || ms === 0 ? ms : Math.max(FELT, ms)));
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
