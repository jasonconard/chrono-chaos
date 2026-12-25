import type { Block } from "../sim/room";
import type { Hall } from "./blueprint";

/**
 * Les emplacements des pièces du kit : une pièce dit seulement « ici, le haut du mur » ;
 * l'habillage de la salle dit quelle matière y va. Ce sont les noms des matériaux de
 * design/kit/western.py.
 */
export type Slot =
  // Dedans : le mur, de bas en haut
  | ("skirt" | "low" | "dado" | "high" | "crown" | "trim")
  | ("floor" | "ceiling" | "beam")
  // Dehors
  | ("base" | "siding" | "band" | "corner" | "casing" | "shutter")
  | ("roof" | "eave" | "wood" | "rail" | "step");

/** Une matière de la planche (design/town/atlas.py), et sa teinte */
export type Paint = readonly [cell: string, tint: string];

type Paints = Readonly<Partial<Record<Slot, Paint>>>;

export interface Dress {
  readonly name: string;
  readonly paints: Paints;
  /** Ce que la matière des murs répond aux balles */
  readonly look: Block["look"];
  /** Dehors, même sous un toit : les murs y montrent leur façade */
  readonly outside?: true;
  /** Un sol de terre battue : le terrain continue */
  readonly bare?: true;
}

const PLAIN: Paints = {
  skirt: ["dark", "#ffffff"],
  low: ["barrel", "#d8c2a4"],
  dado: ["dark", "#ffffff"],
  high: ["plaster", "#e6d3ac"],
  crown: ["dark", "#ffffff"],
  trim: ["trim", "#7a4a2a"],
  floor: ["wood", "#e8dcc8"],
  ceiling: ["batten", "#b08a5e"],
  beam: ["dark", "#e8e0d8"],
  base: ["stone", "#e0d4c4"],
  siding: ["clap", "#d9b27c"],
  band: ["trim", "#7a4a2a"],
  corner: ["trim", "#7a4a2a"],
  casing: ["trim", "#7a4a2a"],
  shutter: ["batten", "#7a4a2a"],
  roof: ["shingle", "#ffffff"],
  eave: ["dark", "#d8ccc0"],
  wood: ["dirtwood", "#e8d8c0"],
  rail: ["trim", "#7a4a2a"],
  step: ["wood", "#ffffff"],
};

/** Façade : la couleur du bardage, puis celle des moulures */
const facade = (
  siding: Paint,
  trim: string,
  shutter = trim,
  roof: Paint = ["shingle", "#ffffff"],
): Paints => ({
  ...{ siding, roof },
  band: ["trim", trim],
  corner: ["trim", trim],
  casing: ["trim", trim],
  rail: ["trim", trim],
  shutter: ["batten", shutter],
});

const RED = facade(["clap", "#c0523a"], "#f0dfb8", "#3f6a5c");
const CREAM = facade(["clap", "#ecd6a0"], "#8a3f2a", "#4a7a6a");
const TEAL = facade(["clap", "#5f9a8c"], "#f2e4c0", "#b04a36", [
  ...(["slate", "#e8e0e8"] as const),
]);
const BARN = facade(["batten", "#a8452f"], "#efe0c4", "#efe0c4", [
  ...(["tin", "#ffffff"] as const),
]);
const PLUM = facade(["clap", "#8f7bb0"], "#f4e6c8", "#4a5f8a");

const dress = (
  name: string,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...{ name, look },
  paints: Object.assign({}, PLAIN, ...paints) as Paints,
});

/** Les habillages de l'univers western */
export const DRESSES: Readonly<Record<string, Dress>> = {
  saloon: dress("Saloon", "siding", RED, {
    low: ["barrel", "#c89a6a"],
    high: ["paperr", "#f0c0b0"],
    trim: ["trim", "#8a5a34"],
    floor: ["wood", "#dcc0a0"],
    ceiling: ["batten", "#a8764a"],
  }),
  suite: dress("Chambre violette", "siding", RED, {
    low: ["batten", "#ead9b8"],
    high: ["paperp", "#f0e8f4"],
    trim: ["trim", "#e6d0a0"],
    skirt: ["trim", "#e6d0a0"],
    dado: ["trim", "#e6d0a0"],
    crown: ["trim", "#e6d0a0"],
    floor: ["wood", "#c8a888"],
    ceiling: ["plaster", "#e8dcc4"],
  }),
  parlor: dress("Salon vert", "siding", RED, {
    low: ["barrel", "#b08a62"],
    high: ["paperg", "#d8ecd0"],
    ceiling: ["plaster", "#e4d8bc"],
  }),
  lobby: dress("Réception", "siding", RED, {
    low: ["batten", "#8a5f42"],
    high: ["plaster", "#a9c4c0"],
    ceiling: ["batten", "#dcc8a0"],
  }),
  kitchen: dress("Cuisine", "siding", RED, {
    low: ["tile", "#ffffff"],
    high: ["plaster", "#f2dfae"],
    trim: ["trim", "#5a8a80"],
    skirt: ["trim", "#5a8a80"],
    dado: ["trim", "#5a8a80"],
    crown: ["trim", "#5a8a80"],
    floor: ["brick", "#d8b098"],
    ceiling: ["batten", "#d8c096"],
  }),
  cellar: dress("Cave", "stone", {
    skirt: ["rock", "#c8bcb0"],
    low: ["field", "#d0c0b0"],
    dado: ["dark", "#d8c8b8"],
    high: ["field", "#d8c8b8"],
    crown: ["dark", "#d8c8b8"],
    floor: ["stone", "#c0ac98"],
    ceiling: ["wood", "#a07c60"],
    trim: ["dark", "#ffffff"],
  }),
  tunnel: dress("Galerie de mine", "stone", {
    skirt: ["rock", "#8e8f98"],
    low: ["rock", "#8e8f98"],
    dado: ["dirtwood", "#c0a890"],
    high: ["rock", "#a3a2aa"],
    crown: ["dirtwood", "#c0a890"],
    floor: ["sack", "#a88a6c"],
    ceiling: ["rock", "#83828a"],
    beam: ["dirtwood", "#d8c0a0"],
    trim: ["dirtwood", "#d8c0a0"],
  }),
  barn: dress("Écurie", "plank", BARN, {
    skirt: ["dirtwood", "#d8c8b0"],
    low: ["dirtwood", "#e0c8a4"],
    dado: ["dark", "#ffffff"],
    high: ["batten", "#c09468"],
    floor: ["sack", "#c0a07c"],
    ceiling: ["wood", "#b08860"],
    trim: ["dark", "#ffffff"],
  }),
  office: dress("Bureau", "siding", TEAL, {
    low: ["batten", "#a87c54"],
    high: ["plaster", "#b8cbb0"],
    ceiling: ["batten", "#d8c8a4"],
  }),
  store: dress("Boutique", "siding", CREAM, {
    low: ["batten", "#6f9a8a"],
    high: ["plaster", "#f0d8a4"],
    trim: ["trim", "#6f9a8a"],
    ceiling: ["batten", "#e0cca4"],
  }),
  house: dress("Maison", "siding", PLUM, {
    high: ["paperp", "#efe6f2"],
    ceiling: ["plaster", "#e8dcc4"],
  }),
  cabin: dress("Cabane en rondins", "plank", {
    siding: ["log", "#e8d4b8"],
    skirt: ["log", "#e8d4b8"],
    low: ["log", "#e8d4b8"],
    high: ["log", "#e8d4b8"],
    crown: ["dark", "#ffffff"],
  }),
  adobe: dress("Maison d'adobe", "wall", {
    ...facade(["adobe", "#f0dcc0"], "#7a4a2a", "#4a8a8a"),
    base: ["adobe", "#d8b898"],
    low: ["adobe", "#ecd8bc"],
    skirt: ["adobe", "#c8a888"],
    high: ["adobe", "#f4e4cc"],
    floor: ["copper", "#d8a080"],
  }),
  /** Dehors, sous un toit ou un balcon : le mur est celui de la salle d'à côté */
  porch: {
    ...dress("Porche", "plank", RED, {
      floor: ["wood", "#d8c0a0"],
      ceiling: ["batten", "#c8b490"],
    }),
    outside: true,
  },
  yard: {
    ...dress("Cour", "plank", {
      floor: ["sack", "#e0b888"],
      siding: ["dirtwood", "#e8d0b0"],
    }),
    ...{ outside: true, bare: true },
  },
};

export const dressOf = ({ dress }: Pick<Hall, "dress">): Dress =>
  DRESSES[dress] ?? DRESSES["saloon"]!;

/** Ce que les murs de cette salle répondent aux balles */
export const outsideLook = (hall: Pick<Hall, "dress">): Block["look"] =>
  dressOf(hall).look;
