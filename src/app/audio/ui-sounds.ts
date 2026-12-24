import { loadSettings } from "../game/settings";
import { mix } from "./mix";

/** Une note : départ (s), durée (s), hauteur de début et de fin (Hz), force */
type Note = readonly [
  at: number,
  length: number,
  from: number,
  to: number,
  force: number,
];

/** Brefs et ronds : rien de strident, on les entend sans arrêt. Pas plus grave que
 * 140 Hz, sauf en renfort : un téléphone ne le rend pas. */
const NOTES = {
  move: [[0, 0.04, 560, 500, 0.14]],
  tap: [
    [0, 0.03, 900, 480, 0.14],
    [0.012, 0.08, 440, 330, 0.28],
  ],
  pick: [
    [0, 0.05, 587, 587, 0.22],
    [0.05, 0.09, 880, 880, 0.2],
  ],
  back: [
    [0, 0.05, 587, 587, 0.22],
    [0.05, 0.1, 392, 349, 0.26],
  ],
  go: [
    [0, 0.09, 294, 294, 0.28],
    [0.07, 0.09, 440, 440, 0.26],
    [0.14, 0.34, 587, 587, 0.26],
    [0.14, 0.34, 880, 880, 0.12],
    [0, 0.4, 110, 165, 0.3],
  ],
  rumble: [
    [0, 0.14, 150, 140, 0.45],
    [0.21, 0.38, 150, 110, 0.5],
  ],
  // Une médaille : trois marches, puis l'accord qui reste
  medal: [
    [0, 0.12, 392, 392, 0.26],
    [0.11, 0.12, 494, 494, 0.26],
    [0.22, 0.7, 587, 587, 0.28],
    [0.22, 0.7, 784, 784, 0.18],
    [0.22, 0.6, 147, 147, 0.3],
  ],
  // Le verre qui casse, un souffle grave, puis l'arpège qui monte sans fin
  secret: [
    [0, 0.09, 2300, 1400, 0.2],
    [0.03, 0.12, 1750, 900, 0.18],
    [0.05, 0.5, 220, 70, 0.5],
    ...([0, 1, 2, 3, 4, 5] as const).map((i): Note => [
      0.35 + i * 0.09,
      0.5,
      523 * 1.189 ** i,
      523 * 1.189 ** i,
      0.16,
    ]),
    [0.95, 1.6, 784, 784, 0.2],
    [0.95, 1.6, 988, 988, 0.16],
    [0.95, 1.6, 1175, 1175, 0.14],
    [0.95, 1.6, 196, 196, 0.3],
  ],
  notch: [[0, 0.028, 480, 450, 0.18]],
} as const satisfies Record<string, readonly Note[]>;

export type UiSound = keyof typeof NOTES;

/** Un son demandé trop tôt (le navigateur attend un appui) ne se joue pas après coup */
const LATE = 250;

/** Les bruits des menus, à part de ceux du jeu : rien à télécharger */
export class UiSounds {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;

  /** `height` (0 à 1) : un cran plus haut sur la jauge sonne plus aigu */
  play(name: UiSound, height = 0): void {
    // (absent des tests, et des très vieux navigateurs)
    if (typeof AudioContext === "undefined") {
      return;
    }
    const context = (this.context ??= new AudioContext());
    if (context.state === "running") {
      this.sing(context, NOTES[name], height);
      return;
    }
    const asked = performance.now();
    void context.resume().then(() => {
      if (performance.now() - asked < LATE) {
        this.sing(context, NOTES[name], height);
      }
    });
  }

  private sing(context: AudioContext, notes: readonly Note[], height: number) {
    const { master, effects } = mix(loadSettings());
    if (!this.out) {
      this.out = context.createGain();
      const soft = context.createBiquadFilter();
      soft.frequency.value = 2600;
      this.out.connect(soft).connect(context.destination);
    }
    this.out.gain.value = master * effects;
    for (const [at, length, from, to, force] of notes) {
      const start = context.currentTime + at;
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = "triangle";
      tone.frequency.setValueAtTime(from * (1 + height), start);
      tone.frequency.exponentialRampToValueAtTime(
        to * (1 + height),
        start + length,
      );
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(force, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, start + length);
      tone.connect(gain).connect(this.out);
      tone.start(start);
      tone.stop(start + length);
    }
  }
}
