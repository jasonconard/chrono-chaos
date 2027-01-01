/** Le confort dans le casque, choisi avant d'y entrer */
export interface VrPrefs {
  readonly seated: boolean;
  /** Tourner d'un trait, au lieu de crans */
  readonly smooth: boolean;
  /** Assombrir les bords pendant qu'on avance */
  readonly vignette: boolean;
  /** Adversaires dans une partie en solo ; une petite carte en prend moins */
  readonly bots: number;
}

/** Douze combattants, soi compris : fluide sur le Quest 3, et autant que de départs */
export const MOST_BOTS = 11;

export const PREFS: VrPrefs = {
  ...{ seated: false, smooth: false, vignette: true, bots: 9 },
};

const KEY = "fps-casque";

export function loadPrefs(): VrPrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<
      Record<keyof VrPrefs, unknown>
    >;
    const flag = (key: "seated" | "smooth" | "vignette") => {
      const value = saved[key];
      return typeof value === "boolean" ? value : PREFS[key];
    };
    const { bots } = saved;
    const fair = Number.isInteger(bots) && +bots! >= 1 && +bots! <= MOST_BOTS;
    return {
      seated: flag("seated"),
      smooth: flag("smooth"),
      vignette: flag("vignette"),
      bots: fair ? (bots as number) : PREFS.bots,
    };
  } catch {
    return PREFS;
  }
}

export function savePrefs(prefs: VrPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // (stockage interdit : le réglage vaut pour cette fois)
  }
}
