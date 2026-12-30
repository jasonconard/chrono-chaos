import type { Perk } from "./perks";

/** Le geste de Madame Étirette (s) : il se dresse, frappe, rentre ; ou elle est sonnée */
export const NECK_TIMES = {
  ...{ windup: 0.85, lunge: 0.28, back: 1.45, length: 2.2, daze: 2 },
} as const;

/** Où en est l'atout de quelqu'un de la horde */
export interface Stunt {
  readonly perk: Perk;
  /** Depuis le début de son geste (s) ; nul s'il n'en fait pas */
  since: number | null;
  /** Avant le prochain (s) */
  wait: number;
  /** Son cri ou son crachat est parti ; son visage effacé, sa morsure donnée */
  done: boolean;
  /** Le kappa : sa coupelle est vide ; il salue ; depuis quand on le salue (s) */
  dry: boolean;
  bow: boolean;
  polite: number;
  /** Le long cou : où il frappe (ou d'où il tombe) ; sonnée depuis (s) */
  to: { readonly x: number; readonly y: number; readonly z: number } | null;
  daze: number | null;
}

export const createStunt = (perk: Perk, wait: number): Stunt => ({
  ...{ perk, since: null, wait, done: false },
  ...{ dry: false, bow: false, polite: 0, to: null, daze: null },
});
