import { nativeFeel } from "../shared/native-feel";

/** Vitesse du regard pour un même mouvement du téléphone. 1 : autant que lui. */
export const GYRO_GAIN = { off: 0, soft: 1, normal: 2, fast: 3 } as const;

export type GyroSpeed = keyof typeof GYRO_GAIN;

export interface Settings {
  readonly gyro: GyroSpeed;
  readonly haptics: boolean;
}

/** Dans l'app, le gyroscope est prêt ; un navigateur doit d'abord le demander */
export const DEFAULTS: Settings = {
  gyro: nativeFeel()?.hasGyro() ? "normal" : "off",
  haptics: true,
};

const KEY = "fps-settings";
const SPEEDS = Object.keys(GYRO_GAIN) as GyroSpeed[];

export const nextGyro = (speed: GyroSpeed): GyroSpeed =>
  SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!;

export function loadSettings(): Settings {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? "{}",
    ) as Partial<Settings>;
    return {
      gyro: SPEEDS.find((speed) => speed === saved.gyro) ?? DEFAULTS.gyro,
      haptics:
        typeof saved.haptics === "boolean" ? saved.haptics : DEFAULTS.haptics,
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
