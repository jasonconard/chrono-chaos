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
  /** 0 à 100 */
  readonly volume: number;
  readonly effects: number;
  readonly cries: number;
  /** Le vent, le piano, les bruits de la ville */
  readonly ambience: number;
  /** Vitesse de visée, de -10 à 10 */
  readonly aim: number;
  /** Montre les mesures du jeu */
  readonly fps: boolean;
  /** Des giclées et des taches, au lieu des étoiles */
  readonly gore: boolean;
}

/** Dans l'app, le gyroscope est prêt ; un navigateur doit d'abord le demander */
export const DEFAULTS: Settings = {
  gyro: nativeFeel()?.hasGyro() ? "normal" : "off",
  ...{ haptics: true, level: "normal", fps: false, gore: false },
  ...{ volume: 80, effects: 90, cries: 50, ambience: 60, aim: 0 },
};

/** De la moitié au double */
export const aimGain = (aim: number): number => 2 ** (aim / 10);

const KEY = "fps-settings";
const SPEEDS = Object.keys(GYRO_GAIN) as GyroSpeed[];
const GRADES = Object.keys(LEVELS) as Level[];

export function loadSettings(): Settings {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? "{}",
    ) as Partial<Settings>;
    const flag = (key: "haptics" | "fps" | "gore") =>
      typeof saved[key] === "boolean" ? saved[key] : DEFAULTS[key];
    const level = (
      key: "volume" | "effects" | "cries" | "ambience" | "aim",
      min = 0,
    ) => {
      const value = saved[key];
      const max = min < 0 ? -min : 100;
      return typeof value === "number" && value >= min && value <= max
        ? value
        : DEFAULTS[key];
    };
    return {
      gyro: SPEEDS.find((speed) => speed === saved.gyro) ?? DEFAULTS.gyro,
      level: GRADES.find((grade) => grade === saved.level) ?? DEFAULTS.level,
      ...{ haptics: flag("haptics"), fps: flag("fps"), gore: flag("gore") },
      ...{ volume: level("volume"), effects: level("effects") },
      ...{ cries: level("cries"), ambience: level("ambience") },
      aim: level("aim", -10),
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
