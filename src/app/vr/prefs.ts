/** Le confort dans le casque, choisi avant d'y entrer */
export interface VrPrefs {
  readonly seated: boolean;
  /** Tourner d'un trait, au lieu de crans */
  readonly smooth: boolean;
  /** Assombrir les bords pendant qu'on avance */
  readonly vignette: boolean;
}

export const PREFS: VrPrefs = { seated: false, smooth: false, vignette: true };

const KEY = "fps-casque";

export function loadPrefs(): VrPrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<
      Record<keyof VrPrefs, unknown>
    >;
    const flag = (key: keyof VrPrefs) => {
      const value = saved[key];
      return typeof value === "boolean" ? value : PREFS[key];
    };
    return {
      seated: flag("seated"),
      smooth: flag("smooth"),
      vignette: flag("vignette"),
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
