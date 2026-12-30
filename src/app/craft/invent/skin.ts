import type { Land } from "../blueprint";
import type { Stamp } from "../stamp";
import type { Dice } from "./dice";
import { HOMES, type Home } from "./homes";

/** Une chose d'un petit groupe : où, par rapport à son milieu, et tournée de combien */
export type Piece = readonly [
  piece: string,
  dx: number,
  dz: number,
  turn: number,
];

/** Une sorte de bâtisse, du bas vers le haut : des habillages et une façade */
export interface Theme {
  readonly core: string;
  readonly low: readonly string[];
  readonly high: readonly string[];
  readonly facade: string;
}

/** De quoi une carte au hasard est faite ; sa forme, elle, ne dépend pas de l'univers */
export interface Skin {
  /** Un bâtiment dessiné pour le western, avec les salles et les matières de cet univers */
  wear(dice: Dice, stamp: Stamp): Stamp;
  /** On y voit les bâtiments de Trou-les-Mouches */
  readonly known: boolean;
  /** Les maisons d'une rue ; une sorte citée deux fois vient deux fois plus */
  readonly homes: readonly Home[];
  /** Celles d'une vallée, à l'écart ; sans elles, un village du western */
  readonly village?: readonly Home[];
  /** Une grande bâtisse qui passe avant les autres, là où elle tient */
  readonly gate?: Home;
  /** Ce qu'une carte de cet univers montre toujours, une sorte par rangée ou par maison */
  readonly must?: readonly Home[];
  readonly themes: readonly Theme[];
  /** Au milieu du chemin, ce qui attire l'œil (dans 8 × 4 cases) */
  heap(dice: Dice): readonly Piece[];
  /** Celle d'une grande bâtisse, où elle tombe dans une salle ; sans elle, la même */
  indoors?(dice: Dice): readonly Piece[];
  /** Dans un enclos, rangée par rangée ; et ce qui traîne parfois devant */
  readonly plots: readonly string[];
  readonly offering: string | null;
  /** L'herbe : au-dessus de ce seuil, trois vagues font une tache (3 : jamais) */
  readonly grass: { readonly some: number; readonly wild: number };
  /** Ce qui pousse ou traîne sur chaque sol */
  readonly plants: Readonly<Record<Land, readonly string[]>>;
  /** De quoi se cacher au milieu d'une rue ; `lone` : un seul de chaque */
  readonly covers: readonly string[];
  readonly lone: readonly string[];
  /** Des coins tout prêts (lots.ts) */
  readonly yards: readonly string[];
  readonly large: readonly string[];
  readonly small: readonly string[];
  /** Contre un mur */
  readonly leaning: readonly string[];
}

/** Le western, qui sert aussi aux univers dont le kit n'existe pas encore */
export const TOWN: Skin = {
  wear: (_, stamp) => stamp,
  known: true,
  homes: HOMES,
  themes: [
    {
      // Un hôtel
      ...{ core: "lobby", facade: "cream" },
      low: ["saloon", "kitchen", "parlor", "office", "store", "saloon"],
      high: ["suite", "house", "suite", "parlor", "house"],
    },
    {
      // Un ranch
      ...{ core: "cabin", facade: "barn" },
      low: ["barn", "kitchen", "cabin", "store", "parlor", "barn"],
      high: ["house", "cabin", "suite", "office"],
    },
    {
      // Une mission
      ...{ core: "adobe", facade: "adobe" },
      low: ["adobe", "adobe", "kitchen", "cellar", "store", "saloon"],
      high: ["adobe", "house", "office", "adobe"],
    },
    {
      // Un tripot
      ...{ core: "saloon", facade: "plum" },
      low: ["saloon", "parlor", "saloon", "kitchen", "lobby", "store"],
      high: ["parlor", "suite", "lobby", "suite"],
    },
  ],
  // Une diligence dévalisée en travers du chemin, son or par terre
  heap: (dice) => [
    ["diligence", 0, 0, dice.pick([0, 90])],
    ["coffre", 2.6, 1.2, 0],
    ["valises", -2.4, 1.3, 40],
    ["sac", -2.7, -1.1, 70],
    ["lingots", 2.7, 0.2, 20],
    ["pieces-or", 3.3, 0.8, 0],
    ["pieces-or", 2.1, 2, 50],
    ["crane", -3.2, 0.2, 200],
  ],
  // Un cimetière
  plots: ["tombe", "tombe", "croix-pierre"],
  offering: "fleurs-tombe",
  grass: { some: 0.8, wild: 0.2 },
  plants: {
    town: ["cactus", "cactus", "pierre", "touffe-seche"],
    castle: ["pierre", "pierre", "fagot", "touffe-seche"],
    tower: ["pierre", "touffe-seche", "fagot"],
    alley: ["pierre", "touffe-seche", "fagot"],
    planet: ["cactus", "pierre", "pierre", "crane"],
    manor: ["pierre", "touffe-seche", "fagot", "cactus"],
  },
  covers: [
    ...["charrette-foin", "charrette-foin", "etal-primeurs", "abreuvoir"],
    ...["diligence", "puits"],
  ],
  lone: ["diligence", "puits"],
  yards: ["puits", "halte", "campement", "halte"],
  large: [
    ...["latrines", "poteau-directions", "linge-long", "niche"],
    ...["charrette-foin", "chateau-eau", "abreuvoir", "latrines"],
  ],
  small: ["touffe-seche", "crane", "poule", "touffe-seche", "crottin"],
  leaning: ["tonneau", "tonneau", "fagot", "sac", "seau", "fourche"],
};
