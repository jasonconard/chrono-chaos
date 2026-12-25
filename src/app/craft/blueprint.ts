import type { KitKind } from "../sim/kits";
import type { PropSpot } from "../sim/props";

/**
 * Une carte faite de modules : ce qu'on enregistre, jamais les triangles. Tout se
 * range sur une grille de 1 m ; `x` va vers l'est, `z` vers le sud, et `level` compte
 * les étages (0 : le sol, -1 : la cave).
 */
export interface Blueprint {
  readonly version: 1;
  readonly name: string;
  /** Le terrain, sur lequel tout se pose ; sans lui, pas d'extérieur */
  readonly ground?: Rect;
  readonly halls: readonly Hall[];
  readonly flights?: readonly Flight[];
  readonly things?: readonly Thing[];
  readonly signs?: readonly Sign[];
  /** Les départs ; le premier est celui du joueur */
  readonly spawns: readonly Place[];
  /** Les armes : `slot` dit laquelle du set (2 à 5) */
  readonly arms: readonly (Place & { readonly slot: 2 | 3 | 4 | 5 })[];
  readonly kits?: readonly (Place & { readonly gives: KitKind })[];
  /** Ce qui se casse, en mètres depuis le coin du terrain */
  readonly props?: readonly PropSpot[];
}

export interface Rect {
  readonly x: number;
  readonly z: number;
  /** Largeur le long de x, profondeur le long de z (cases) */
  readonly w: number;
  readonly d: number;
}

export interface Place {
  readonly x: number;
  readonly z: number;
  readonly level?: number;
}

/** Le coin nord-ouest de ce qu'on pose dans la carte */
export interface Where extends Place {
  readonly level: number;
}

/** Ce qu'on a choisi dans la carte : son rang dans `halls` ou dans `flights` */
export interface Pick {
  readonly kind: "hall" | "flight";
  readonly at: number;
}

/** Le terrain le plus grand (cases), et les étages du plus bas au plus haut */
export const FIELD = 80;
export const LEVELS = { low: -1, high: 3 } as const;

export type Side = "n" | "s" | "w" | "e";
export const SIDES: readonly Side[] = ["n", "s", "w", "e"];

/** Ce qu'un raccord peut être ; `parapet` : un muret, au bord d'un toit */
export type Joint =
  | ("wall" | "none" | "door" | "arch" | "window" | "glass")
  | ("rail" | "parapet");

/** Une ouverture : où elle commence sur ce côté, depuis l'ouest ou le nord (cases) */
export interface Cut {
  readonly at: number;
  readonly kind: Joint;
  /** Portes, arches et fenêtres font toujours 2 cases ; les autres, au choix */
  readonly long?: number;
}

/** Sans réglage, un côté s'ouvre sur son voisin, et se mure s'il n'en a pas */
export type Wall = Joint | readonly Cut[];

/** Toit pentu, terrasse où l'on marche, toit plat d'un porche, ou ciel ouvert */
export type Top = "gable" | "terrace" | "flat" | "open";

/** Ce qu'on habille séparément dans une salle */
export type Part = "walls" | "floor" | "ceiling" | "facade";

/** Une salle, un couloir, un porche, une cour murée */
export interface Hall extends Rect {
  readonly level?: number;
  /** Hauteur en étages : 2 pour un grand hall */
  readonly tall?: 1 | 2;
  /** L'habillage : murs, sol, plafond et façade (dresses.ts) */
  readonly dress: string;
  /** Ce qui remplace une partie de l'habillage (FINISHES, dresses.ts) */
  readonly finish?: Readonly<Partial<Record<Part, string>>>;
  readonly walls?: Readonly<Partial<Record<Side, Wall>>>;
  /** Les côtés du second étage d'un grand hall */
  readonly upper?: Readonly<Partial<Record<Side, Wall>>>;
  /** Sans réglage : un toit pentu, ou une terrasse s'il reste un étage à côté */
  readonly top?: Top;
  /** Le bord de la terrasse : un muret, ou une balustrade */
  readonly rim?: "parapet" | "rail";
  /** Une fausse façade de western au-dessus de ce côté */
  readonly front?: Side;
}

/** Un escalier : 2 cases de large, 6 de long, un étage de haut */
export interface Flight {
  readonly x: number;
  readonly z: number;
  /** L'étage d'où il part, et vers où il monte */
  readonly level?: number;
  readonly to: Side;
}

/** Un objet de décor (design/decors/), en mètres depuis le coin du terrain */
export interface Thing extends Place {
  readonly piece: string;
  /** Hauteur au-dessus du sol de l'étage (m) */
  readonly y?: number;
  /** Degrés ; un objet solide ne tourne que par quarts de tour */
  readonly turn?: number;
  readonly scale?: number;
  /** Pour une lampe : le circuit qui la commande, 0 sinon */
  readonly circuit?: 0 | 1 | 2;
}

/** Une enseigne à plat sur un mur : son milieu, en mètres, et où elle regarde */
export interface Sign extends Place {
  readonly image: string;
  readonly y: number;
  readonly to: Side;
  readonly wide: number;
  readonly high: number;
}

export const STOREY = 3.8;
/** L'épaisseur d'un plancher, et la hauteur libre dessous (m) */
export const SLAB = 0.4;
export const CLEAR = STOREY - SLAB;
/** Demi-épaisseur d'un mur, centré sur une ligne de la grille (m) */
export const HALF = 0.175;
export const FLIGHT = { wide: 2, long: 6, step: STOREY / 6 } as const;
/** Un toit monte d'autant par mètre, à partir de `eave` au-dessus du plafond */
export const ROOF = { slope: 0.6, eave: 0.22 } as const;

/** Les ouvertures larges de 2 cases, et leurs parties pleines, en bas puis en haut (m) */
export const OPENINGS = {
  door: { low: 0, high: 2.5 },
  arch: { low: 0, high: 2.45 },
  window: { low: 1, high: 2.5 },
  glass: { low: 0.45, high: 2.75 },
} as const;
export type Opening = keyof typeof OPENINGS;
export const isOpening = (kind: Joint): kind is Opening => kind in OPENINGS;
/** Le haut d'une arche, au milieu */
export const ARCH_TOP = 2.85;
export const RAIL = 0.95;
export const PARAPET = 0.9;
/** Un mur sans rien au-dessus s'arrête là */
export const FREE_WALL = 3;

/** Où sont les cases d'un escalier, et les deux lignes par où on y entre et en sort */
export function flightRect({ x, z, to }: Flight): Rect {
  const { wide, long } = FLIGHT;
  return to === "n" || to === "s"
    ? { x, z, w: wide, d: long }
    : { x, z, w: long, d: wide };
}
