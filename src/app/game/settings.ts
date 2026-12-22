import { LEVELS, Level } from "../sim/level";
import { nativeFeel } from "../shared/native-feel";

/** Vitesse du regard pour un même mouvement du téléphone. 1 : autant que lui. */
export const GYRO_GAIN = { off: 0, soft: 1, normal: 2, fast: 3 } as const;

export type GyroSpeed = keyof typeof GYRO_GAIN;

export interface Settings {
  readonly gyro: GyroSpeed;
  readonly haptics: boolean;
  /** Difficulté des bots */
  readonly level: Level;
}

/** Dans l'app, le gyroscope est prêt ; un navigateur doit d'abord le demander */
export const DEFAULTS: Settings = {
  gyro: nativeFeel()?.hasGyro() ? "normal" : "off",
  haptics: true,
  level: "normal",
};

export const LEVEL_NAMES: Readonly<Record<Level, string>> = {
  ...{ easy: "facile", normal: "normal", hard: "difficile" },
};

const KEY = "fps-settings";
const SPEEDS = Object.keys(GYRO_GAIN) as GyroSpeed[];
const GRADES = Object.keys(LEVELS) as Level[];

const after = <T>(list: readonly T[], now: T): T =>
  list[(list.indexOf(now) + 1) % list.length]!;

export const nextGyro = (speed: GyroSpeed) => after(SPEEDS, speed);
export const nextLevel = (level: Level) => after(GRADES, level);

export function loadSettings(): Settings {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? "{}",
    ) as Partial<Settings>;
    return {
      gyro: SPEEDS.find((speed) => speed === saved.gyro) ?? DEFAULTS.gyro,
      haptics:
        typeof saved.haptics === "boolean" ? saved.haptics : DEFAULTS.haptics,
      level: GRADES.find((level) => level === saved.level) ?? DEFAULTS.level,
    };
  } catch {
    return DEFAULTS;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // (stockage interdit : le réglage vaut pour cette partie)
  }
}
