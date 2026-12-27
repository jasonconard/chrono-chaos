import { LEVELS, Level } from "../sim/level";
import { nativeFeel } from "../shared/native-feel";

/** Le dernier cran du gyroscope */
export const MAX_GYRO = 16;
/** Celui de départ, une fois allumé */
export const START_GYRO = 8;

/** Vitesse du regard pour un même mouvement du téléphone. 1 : autant que lui. */
export const gyroGain = (gyro: number): number => gyro / 4;

/** Les anciens choix, avant la jauge à crans */
const OLD_GYRO: Record<string, number> = {
  ...{ off: 0, soft: 4, normal: 8, fast: 12 },
};

/** L'écart des yeux, pour la télé 3D : celui de départ, et le plus grand (cm) */
export const EYES = 7;
export const MAX_EYES = 15;

export interface Settings {
  /** Vitesse du gyroscope, de 0 (éteint) à MAX_GYRO */
  readonly gyro: number;
  readonly haptics: boolean;
  /** Difficulté des bots */
  readonly level: Level;
  /** 0 à 100 */
  readonly volume: number;
  readonly effects: number;
  readonly cries: number;
  /** Le vent, le piano, les bruits de la ville */
  readonly ambience: number;
  /** Celle des menus et des cartes */
  readonly music: number;
  /** Vitesse de visée, de -10 à 10 */
  readonly aim: number;
  /** Tout l'écran, sans la barre d'état ni celle du navigateur */
  readonly fullscreen: boolean;
  /** Montre les réglages d'essai ; sans eux, `fps` et `unlock` sont éteints */
  readonly debug: boolean;
  /** Montre les mesures du jeu */
  readonly fps: boolean;
  /** Pour les essais : toutes les épreuves et leurs récompenses (game/ligue.ts) */
  readonly unlock: boolean;
  /** Des giclées et des taches, au lieu des étoiles */
  readonly gore: boolean;
  /** Une image par œil, côte à côte, pour une télé 3D */
  readonly stereo: boolean;
  /** L'écart des yeux (cm), de 0 (aucun relief) à MAX_EYES */
  readonly eyes: number;
}

/** Dans l'app, le gyroscope est prêt ; un navigateur doit d'abord le demander */
export const DEFAULTS: Settings = {
  gyro: nativeFeel()?.hasGyro() ? START_GYRO : 0,
  ...{ haptics: true, level: "normal", fps: false, gore: false },
  ...{ unlock: false, debug: false, fullscreen: true },
  ...{ volume: 80, effects: 90, cries: 50, ambience: 60 },
  ...{ music: 60, aim: 0, stereo: false, eyes: EYES },
};

/** De la moitié au double */
export const aimGain = (aim: number): number => 2 ** (aim / 10);

const KEY = "fps-settings";
const GRADES = Object.keys(LEVELS) as Level[];

function notch(saved: unknown): number {
  const gyro = typeof saved === "string" ? OLD_GYRO[saved] : saved;
  const known = Number.isInteger(gyro) && +gyro! >= 0 && +gyro! <= MAX_GYRO;
  return known ? (gyro as number) : DEFAULTS.gyro;
}

export function loadSettings(): Settings {
  try {
    const saved = JSON.parse(
      localStorage.getItem(KEY) ?? "{}",
    ) as Partial<Settings>;
    const flag = (
      key:
        | "haptics"
        | "fps"
        | "gore"
        | "unlock"
        | "debug"
        | "fullscreen"
        | "stereo",
    ) => (typeof saved[key] === "boolean" ? saved[key] : DEFAULTS[key]);
    // (réglés avant que « Debug » existe : ils restent, et on peut les éteindre)
    const tried = saved.fps === true || saved.unlock === true;
    const debug = typeof saved.debug === "boolean" ? saved.debug : tried;
    const level = (
      key:
        "volume" | "effects" | "cries" | "ambience" | "music" | "aim" | "eyes",
      min = 0,
      max = min < 0 ? -min : 100,
    ) => {
      const value = saved[key];
      return typeof value === "number" && value >= min && value <= max
        ? value
        : DEFAULTS[key];
    };
    return {
      gyro: notch(saved.gyro),
      level: GRADES.find((grade) => grade === saved.level) ?? DEFAULTS.level,
      ...{ haptics: flag("haptics"), gore: flag("gore") },
      ...{ fullscreen: flag("fullscreen"), debug },
      ...{ fps: debug && flag("fps"), unlock: debug && flag("unlock") },
      ...{ volume: level("volume"), effects: level("effects") },
      ...{ cries: level("cries"), ambience: level("ambience") },
      ...{ music: level("music"), aim: level("aim", -10) },
      ...{ stereo: flag("stereo"), eyes: level("eyes", 0, MAX_EYES) },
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
