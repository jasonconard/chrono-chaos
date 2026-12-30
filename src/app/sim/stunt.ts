import type { Perk } from "./perks";

/** Le geste de Madame Étirette (s) : il se dresse, frappe, rentre ; ou elle est sonnée */
export const NECK_TIMES = {
  ...{ windup: 0.85, lunge: 0.28, back: 1.45, length: 2.2, daze: 2 },
} as const;

/**
 * Dame Rancune plonge dans l'encre, ses cheveux s'étalent près de sa proie, et elle
 * surgit là. Durées : celles de ses gestes (design/roster/yokai.py)
 */
export const SINK = {
  ...{ from: 8, rest: 5, near: 2.6, far: 18 },
  /** Elle sanglote et s'enfonce, la flaque s'étale, elle surgit : en tout `length` (s) */
  ...{ windup: 1.3, pool: 0.8, rise: 1.1, length: 3.2 },
  /** Dans `rise` : ses griffes portent à ce moment (s), d'aussi loin (m) */
  ...{ strike: 0.5, reach: 2, damage: 26, pause: 1.6 },
  /** La flaque : son rayon, ce qu'on en touche, et sa distance de la proie (m) */
  ...{ size: 0.85, touch: 1, gaps: [1.5, 1.9, 1.2] },
  /** Sonnée (s) ; le masque encaisse alors autant de fois plus */
  ...{ daze: 2.5, frail: 2 },
  /** Son masque se fend (s), éclate à `split`, puis elle surgit autant de fois */
  ...{ crack: 1.5, split: 0.58, flurry: 3 },
  /** Pas plus de chemin que ça jusqu'à sa proie (cases d'un demi-mètre) */
  walk: 56,
  /** Les lumières baissent d'aussi loin (m) */
  gloom: 16,
} as const;

/**
 * Veuve Filandre : elle court sur les murs et les plafonds, lance un fil de soie, ou se
 * suspend au-dessus de sa proie et tombe. Durées : celles de ses gestes (design/roster/yokai.py)
 */
export const WEAVE = {
  ...{ from: 9, rest: 3, near: 3, far: 12, windup: 0.8, length: 1.7 },
  /** Elle se poste à cette distance de sa proie (m) */
  post: { near: 3.5, far: 9 },
  /** Le fil : il part là où était sa proie à `aim`, file, et prend à cette distance (m/s, m) */
  silk: { aim: 0.62, speed: 26, wide: 0.75, damage: 6 },
  /** Pris dans la soie : ce temps (s), à cette part de l'allure */
  ...{ snare: 2.5, slow: 0.5 },
  /**
   * La chute : elle se balance jusqu'au-dessus de sa proie, y reste pendue, tombe, puis se
   * redresse (s) ; d'aussi haut, et ce qu'elle écrase autour (m)
   */
  drop: {
    ...{ swing: 0.5, hang: 0.9, land: 1.18, length: 2.6 },
    ...{ high: 4.4, low: 3.1, far: 10, reach: 1.45, damage: 28 },
  },
  /** Ce qu'on touche du fil qui la tient (m) */
  string: { thick: 0.17, long: 6 },
  /** Sur le dos (s), puis elle se relève ; son ventre encaisse alors autant de fois plus */
  ...{ daze: 2.5, up: 0.7, frail: 2 },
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
  /** Le kappa : sa coupelle est vide (le masque de Dame Rancune, fendu) ; il salue ; depuis quand on le salue (s) */
  dry: boolean;
  bow: boolean;
  polite: number;
  /** Le long cou : où il frappe (ou d'où il tombe) ; sonnée depuis (s) */
  to: { readonly x: number; readonly y: number; readonly z: number } | null;
  daze: number | null;
  /** Dame Rancune : son masque se fend depuis (s) ; ce qu'il lui reste à surgir */
  crack: number | null;
  left: number;
  /** Veuve Filandre : ce qu'elle prépare, d'où elle part, et son chemin sur les murs */
  trick: "silk" | "drop" | null;
  from: { readonly x: number; readonly y: number; readonly z: number } | null;
  readonly route: {
    readonly path: number[];
    at: number;
    think: number;
    /** Son dernier coup était une chute */
    fell: boolean;
  };
}

export const createStunt = (perk: Perk, wait: number): Stunt => ({
  ...{ perk, since: null, wait, done: false },
  ...{ dry: false, bow: false, polite: 0, to: null, daze: null },
  ...{ crack: null, left: 0, trick: null, from: null },
  route: { path: [], at: 0, think: 0, fell: false },
});
