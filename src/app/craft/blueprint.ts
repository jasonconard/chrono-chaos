import type { KitKind } from "../sim/kits";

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
  /** Ce qui ferme chaque côté du terrain ; sans réglage, une clôture */
  readonly edges?: Readonly<Partial<Record<Side, Rim>>>;
  /** Plateaux, fosses et sol remis à plat ; le dernier posé gagne (relief.ts) */
  readonly mounds?: readonly Mound[];
  readonly ramps?: readonly Ramp[];
  /** Les cases passées au pinceau, qui relient leurs voisines en pente (mask.ts) */
  readonly soft?: string;
  readonly pools?: readonly Pool[];
  /** Le sol de chaque case : 0, celui de l'horizon ; sinon 1 + son rang dans `ERAS` */
  readonly paint?: string;
  /** Où poussent les herbes */
  readonly grass?: string;
  readonly fences?: readonly Fence[];
  readonly halls: readonly Hall[];
  /** Les bâtiments connus, posés d'un bloc ; leurs meubles sont dans `things` */
  readonly houses?: readonly House[];
  readonly flights?: readonly Flight[];
  readonly things?: readonly Thing[];
  readonly signs?: readonly Sign[];
  /** Les départs ; le premier est celui du joueur */
  readonly spawns: readonly Place[];
  /** Les armes : `slot` dit laquelle du set (2 à 5) */
  readonly arms: readonly (Place & { readonly slot: 2 | 3 | 4 | 5 })[];
  readonly kits?: readonly (Place & { readonly gives: KitKind })[];
  /** Les zones à tenir : 0 pour A, 1 pour B, 2 pour C ; le sablier est en A */
  readonly areas?: readonly (Place & { readonly rank: 0 | 1 | 2 })[];
  /** Les deux bases du magot */
  readonly bases?: readonly (Place & { readonly camp: 0 | 1 })[];
  /** Par où arrive la horde ; sans elles, par les départs */
  readonly gates?: readonly Place[];
  /** Ce qu'on tente seul sur cette carte (quests.ts) */
  readonly quest?: Quest;
  /** Les anneaux de la course dans leur ordre, ou les cartons du stand de tir */
  readonly marks?: readonly Place[];
  /** Les mécanismes, et les fils qui les relient (works.ts) */
  readonly gadgets?: readonly Gadget[];
  readonly wires?: readonly Wire[];
  readonly mood?: Mood;
}

/** Une course, un stand de tir, tout casser, ou tenir contre la horde */
export const QUESTS = ["race", "range", "smash", "siege"] as const;
export type QuestKind = (typeof QUESTS)[number];
export interface Quest {
  readonly kind: QuestKind;
  /** Le temps du casse-tout (s) ; celui d'office s'il manque */
  readonly time?: number;
}

/** Les cartes officielles, dont une carte peut reprendre la musique, les bruits et les armes */
export const ERAS = [
  ...(["town", "castle", "tower"] as const),
  ...(["alley", "planet", "manor"] as const),
  // (toujours à la fin : le sol peint d'une carte enregistrée compte leur rang)
  "karaoke",
] as const;
export type Era = (typeof ERAS)[number];

/** Ceux qui ont leur lointain ; Karaoké-chō est au bord de l'avenue */
export type Land = Exclude<Era, "karaoke">;
/** Ce qui peut entourer une carte : un de ces univers, ou la rue au pied des tours */
export const HORIZONS = [
  ...(["town", "castle", "tower", "alley", "planet", "manor"] as const),
  "avenue",
] as const satisfies readonly (Land | "avenue")[];
export type Horizon = (typeof HORIZONS)[number];

/** L'ambiance ; ce qui manque garde le réglage d'origine, écrit ici à côté */
export interface Mood {
  /** Le soir */
  readonly hour?: "day" | "dusk" | "night";
  /** Un temps clair */
  readonly weather?: "clear" | "rain" | "sand";
  /** Celle des autres cartes */
  readonly gravity?: "low" | "normal";
  /** La musique et les bruits de la ville de western */
  readonly tune?: Era | "none";
  readonly air?: Era | "none";
  /** Ce qu'on voit au loin, et la matière du sol : le désert de la ville */
  readonly horizon?: Horizon;
  /** Le set conseillé ; sans lui, celui du joueur */
  readonly arms?: Era;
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

/** Une sorte de point de jeu */
export type PointKind =
  "spawn" | "arm" | "kit" | "area" | "base" | "gate" | "mark";

/** Où chacune se range, et combien on peut en poser */
export const POINTS = {
  spawn: { list: "spawns", most: 16 },
  arm: { list: "arms", most: 24 },
  kit: { list: "kits", most: 24 },
  area: { list: "areas", most: 3 },
  base: { list: "bases", most: 2 },
  gate: { list: "gates", most: 8 },
  mark: { list: "marks", most: 30 },
} as const satisfies Readonly<
  Record<PointKind, { list: keyof Blueprint; most: number }>
>;

/** Un morceau de terrain qu'on reprend, et la liste où il est rangé */
export const LANDS = {
  mound: "mounds",
  ramp: "ramps",
  pool: "pools",
  fence: "fences",
} as const;
export type LandKind = keyof typeof LANDS;

/** Tout ce qu'on peut choisir : salle, escalier, bâtiment, objet, point de jeu, terrain */
export type Choice =
  | Pick
  | {
      readonly kind: "house" | "thing" | "gadget" | PointKind | LandKind;
      readonly at: number;
    };

/** Le terrain le plus grand (cases), et les étages du plus bas au plus haut */
export const FIELD = 80;
export const LEVELS = { low: -1, high: 3 } as const;

export type Side = "n" | "s" | "w" | "e";
export const SIDES: readonly Side[] = ["n", "s", "w", "e"];

/**
 * Ce qu'un raccord peut être. `swing` : une porte et ses battants de saloon, qui
 * n'arrêtent rien ; `bars` : des barreaux, du sol au plafond ; `parapet` : un muret, au
 * bord d'un toit ; `battlement` : des créneaux
 */
export type Joint =
  | ("wall" | "none" | "door" | "swing" | "arch" | "window" | "glass")
  /** Une baie vitrée, du sol au linteau : fermée tant qu'un tir ne l'a pas cassée */
  | "curtain"
  | ("rail" | "bars" | "parapet" | "battlement");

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

/** Ce qui borde une terrasse : un muret, une balustrade, des créneaux */
export const BRINKS = ["parapet", "rail", "battlement"] as const;
export type Brink = (typeof BRINKS)[number];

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
  /** Le bord de la terrasse ; sans réglage, celui de son univers */
  readonly rim?: Brink;
  /** Une fausse façade de western au-dessus de ce côté */
  readonly front?: Side;
}

/** Une clôture à claire-voie, un mur, des rochers, ou plus rien : on tombe */
export const RIMS = ["fence", "wall", "rocks", "void"] as const;
export type Rim = (typeof RIMS)[number];

/** Ce qu'un plateau peut faire de haut, et une fosse de profond (m) ; 0 : remis à plat */
export const HIGHS = [-3, -2, -1, 0, 1, 2, 3, 3.8] as const;
export interface Mound extends Rect {
  readonly high: (typeof HIGHS)[number];
}
/** Une rampe : du sol de son pied à celui de son bout, vers `to` */
export interface Ramp extends Rect {
  readonly to: Side;
}
/** Un bassin : 30 cm d'eau, ou 2,5 m où l'on se noie */
export interface Pool extends Rect {
  readonly deep?: true;
}
/** Une clôture sur une ligne de la grille, depuis son bout ouest ou nord */
export interface Fence {
  readonly x: number;
  readonly z: number;
  readonly along: "x" | "z";
  readonly long: number;
}

/** Un bâtiment de la ville (house-list.ts) : le coin nord-ouest de son emprise */
export interface House extends Place {
  readonly id: string;
  /** Quarts de tour, dans le sens des aiguilles */
  readonly turn?: 1 | 2 | 3;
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
  readonly circuit?: Circuit;
  /** Ce qu'on y a écrit, pour une pancarte (placards.ts) */
  readonly text?: string;
}

/** Un groupe de lampes ; celles du 0 restent toujours allumées */
export type Circuit = 0 | 1 | 2 | 3;

/** Ce qui se déclenche : un bouton, une cible où tirer, une dalle au sol */
export const SWITCHES = ["button", "target", "plate"] as const;
/** Ce qui se commande, ou marche tout seul sans fil */
export const MACHINES = [
  ...(["door", "gate", "secret"] as const),
  ...(["platform", "portal", "spring"] as const),
  // Une mitrailleuse, un lustre qui tombe, un plafond qui descend : un de chaque au plus
  ...(["turret", "lustre", "ceiling"] as const),
] as const;
/** Un ordinateur, et les caméras armées qu'il montre : ses fils ne vont que vers elles */
export const EYES = ["computer", "camera"] as const;
export type GadgetKind =
  (typeof SWITCHES)[number] | (typeof MACHINES)[number] | (typeof EYES)[number];

/**
 * Un mécanisme. `x` et `z` : le milieu de la dalle, de la plateforme ou du passage qu'une
 * porte ferme ; pour un bouton ou une cible, le point du mur où il est accroché.
 */
export interface Gadget extends Place {
  /** Ce que citent les fils : il ne change jamais, et n'est jamais redonné */
  readonly id: number;
  readonly kind: GadgetKind;
  /** Vers où il regarde ; pour une porte, en travers du mur. Au nord, sans réglage */
  readonly to?: Side;
  /** L'arrivée d'une plateforme ou d'un tremplin, l'autre bout d'un téléporteur */
  readonly end?: Place & { readonly to?: Side };
}

/** D'un déclencheur à ce qu'il commande : un mécanisme, ou un groupe de lampes */
export type Wire =
  | { readonly from: number; readonly to: number }
  | { readonly from: number; readonly lamps: Exclude<Circuit, 0> };

/** Une plateforme : son côté (cases) et son épaisseur (m) */
export const DECK = { wide: 2, thick: 0.18 } as const;

/** Le plus de mécanismes et de fils qu'une carte contient */
export const MOST_WORKS = { gadgets: 40, wires: 80 } as const;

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
  swing: { low: 0, high: 2.5 },
  arch: { low: 0, high: 2.45 },
  window: { low: 1, high: 2.5 },
  glass: { low: 0.45, high: 2.75 },
  curtain: { low: 0, high: 3.1 },
} as const;
export type Opening = keyof typeof OPENINGS;
export const isOpening = (kind: Joint): kind is Opening => kind in OPENINGS;
/** Une ouverture par où l'on passe */
export const isDoorway = (kind: Joint): kind is "door" | "swing" | "arch" =>
  kind === "door" || kind === "swing" || kind === "arch";
/** Le haut d'une arche, au milieu */
export const ARCH_TOP = 2.85;
export const RAIL = 0.95;
export const PARAPET = 0.9;
/** Le plein d'un créneau : on s'y cache debout, à la tête près */
export const MERLON = 1.6;
/** On voit et on tire par-dessus */
export const isLow = (kind: Joint): kind is Brink =>
  kind === "rail" || kind === "parapet" || kind === "battlement";
/** Un mur sans rien au-dessus s'arrête là */
export const FREE_WALL = 3;

/** Où sont les cases d'un escalier, et les deux lignes par où on y entre et en sort */
export function flightRect({ x, z, to }: Flight): Rect {
  const { wide, long } = FLIGHT;
  return to === "n" || to === "s"
    ? { x, z, w: wide, d: long }
    : { x, z, w: long, d: wide };
}
