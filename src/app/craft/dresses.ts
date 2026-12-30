import type { Block } from "../sim/room";
import type { Brink, Era, Hall, Part, Top } from "./blueprint";
import { CASTLE_DRESSES, CASTLE_FINISHES } from "./dresses-castle";
import { ALLEY_DRESSES, ALLEY_FINISHES } from "./dresses-alley";
import { PLANET_DRESSES, PLANET_FINISHES } from "./dresses-planet";
import { KARAOKE_DRESSES, KARAOKE_FINISHES } from "./dresses-karaoke";
import { VILLA_DRESSES, VILLA_FINISHES } from "./dresses-manor";
import { TOWER_DRESSES, TOWER_FINISHES } from "./dresses-tower";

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
  | ("roof" | "eave" | "wood" | "rail" | "step")
  // Partout pareil : les barreaux et les gonds, les battants d'une porte
  | ("iron" | "leaf")
  // Les lattes d'un battant de saloon, dans son cadre
  | "slat"
  // Le chant d'une vitre, dans les garde-corps de la tour
  | "glass"
  // À la Planète K : le sable contre un socle, les sacs d'un parapet
  | ("drift" | "bag")
  // À Karaoké-chō : le tube sous un toit ou un plafond, la bande au-dessus d'une vitrine
  | "neon";

/** Une matière de la planche, et sa teinte ; « tower/… » : celle d'un autre univers (sheets.ts) */
export type Paint = readonly [cell: string, tint: string];

export type Paints = Readonly<Partial<Record<Slot, Paint>>>;

export interface Dress {
  readonly name: string;
  readonly paints: Paints;
  /** Ce que la matière des murs répond aux balles */
  readonly look: Block["look"];
  /** L'univers dont il prend la forme des pièces ; sans lui, le western */
  readonly era?: Era;
  /** Les pièces qu'il a à lui dans le kit de son univers (« labo » : `manor/labo/mur`) ; les autres sont celles de l'univers */
  readonly form?: string;
  /** Dehors, même sous un toit : les murs y montrent leur façade */
  readonly outside?: true;
  /** Un sol de terre battue : le terrain continue */
  readonly bare?: true;
  /** Sans réglage, un toit plat bordé d'un acrotère : ce qu'on y a sous les pieds */
  readonly flat?: Paint;
  /** Le sol de ses terrasses et de son toit plat, sans en changer le toit d'office */
  readonly deck?: Paint;
  /** Ce qui borde ses terrasses, si ce n'est pas un muret */
  readonly brink?: Brink;
  /** Une corniche fait le tour de ses toits (cornices.ts) */
  readonly cornice?: true;
  /** Ses portes sont à lui, même vers une salle qui en a d'autres : le sas d'un vaisseau (doors.ts) */
  readonly hatch?: true;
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
  // (sans teinte : la partie éclaire les battants à part, render/craft-doors.ts)
  iron: ["iron", "#ffffff"],
  leaf: ["wood", "#ffffff"],
  slat: ["wood", "#ffffff"],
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

const RED: Paints = {
  ...facade(["clap", "#c0523a"], "#f0dfb8", "#3f6a5c"),
  // (le cadre rouge des battants de Trou-les-Mouches : design/town/town.py)
  leaf: ["red", "#ffffff"],
};
const CREAM = facade(["clap", "#ecd6a0"], "#8a3f2a", "#4a7a6a");
const TEAL = facade(["clap", "#5f9a8c"], "#f2e4c0", "#b04a36", [
  ...(["slate", "#e8e0e8"] as const),
]);
const BARN = facade(["batten", "#a8452f"], "#efe0c4", "#efe0c4", [
  ...(["tin", "#ffffff"] as const),
]);
const PLUM = facade(["clap", "#8f7bb0"], "#f4e6c8", "#4a5f8a");
/** De la pierre taillée tout autour, comme à la banque ; ni volets, ni bois peint */
const masonry = (siding: Paint, stone: Paint, roof: Paint): Paints => ({
  ...{ siding, roof, shutter: undefined },
  ...{ band: stone, corner: stone, casing: stone, rail: stone },
});
const TIN: Paint = ["tin", "#ffffff"];
// Les couleurs de la ville (design/town/buildings.py) : la banque, l'église, le shérif
const BRICK = masonry(["brick", "#ffffff"], ["limestone", "#ffffff"], TIN);
const STONE = masonry(["limestone", "#e4d8c4"], ["limestone", "#ffffff"], TIN);
const FIELD = masonry(["field", "#ffffff"], ["limestone", "#cfc6b8"], TIN);
const WHITE = facade(["clap", "#ffffff"], "#dfe6ea", "#5a7f92", [
  ...(["slate", "#ffffff"] as const),
]);

const dress = (
  name: string,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...{ name, look },
  paints: Object.assign({}, PLAIN, ...paints) as Paints,
});

/** Les habillages de l'univers western */
const TOWN_DRESSES: Readonly<Record<string, Dress>> = {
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

/** Tous les habillages, univers par univers : ceux de la tour s'appellent « tower/… » */
export const DRESSES: Readonly<Record<string, Dress>> = {
  ...TOWN_DRESSES,
  ...TOWER_DRESSES,
  ...CASTLE_DRESSES,
  ...VILLA_DRESSES,
  ...ALLEY_DRESSES,
  ...PLANET_DRESSES,
  ...KARAOKE_DRESSES,
};

/** Ce qui remplace une partie d'un habillage, sans toucher au reste */
export interface Finish {
  readonly name: string;
  /** Un emplacement vidé (`undefined`) : rien ne s'y pose plus, ni volet ni poutre */
  readonly paints: Paints;
  /** Ce que les murs répondent alors aux balles */
  readonly look?: Block["look"];
  /** Pour des murs : la forme qui leur va (`Dress.form`) ; nulle, celle de l'univers */
  readonly form?: string | null;
}

const wall = (
  name: string,
  look: Block["look"],
  low: Paint,
  high: Paint,
  /** Les moulures : plinthe, cimaise et corniche */
  trim: Paint = ["dark", "#ffffff"],
): Finish => ({
  ...{ name, look },
  paints: { low, high, skirt: trim, dado: trim, crown: trim },
});
const front = (
  name: string,
  look: Block["look"],
  paints: Paints,
  base: Paint = PLAIN.base!,
): Finish => ({ name, look, paints: { ...paints, base } });

/** Les finitions de l'univers western, partie par partie */
const TOWN_FINISHES: Readonly<Record<Part, Readonly<Record<string, Finish>>>> =
  {
    walls: {
      damask: wall(
        "Damas rouge",
        "siding",
        ["barrel", "#c89a6a"],
        ["paperr", "#f0c0b0"],
      ),
      stripes: wall(
        "Rayures vertes",
        "siding",
        ["barrel", "#b08a62"],
        ["paperg", "#d8ecd0"],
      ),
      flowers: wall(
        "Fleurs",
        "siding",
        ["batten", "#ead9b8"],
        ["paperp", "#f0e8f4"],
        ["trim", "#e6d0a0"],
      ),
      panel: wall(
        "Lambris",
        "siding",
        ["batten", "#a87c54"],
        ["batten", "#c89a6a"],
      ),
      log: wall("Rondins", "plank", ["log", "#e8d4b8"], ["log", "#e8d4b8"]),
      plank: wall(
        "Planches",
        "plank",
        ["dirtwood", "#e0c8a4"],
        ["wood", "#d8c0a0"],
      ),
      plaster: wall(
        "Plâtre",
        "wall",
        ["plaster", "#d8c4a0"],
        ["plaster", "#f2e4c8"],
        ["trim", "#a87c54"],
      ),
      stone: wall(
        "Pierre",
        "stone",
        ["field", "#d0c0b0"],
        ["field", "#d8c8b8"],
        ["stone", "#b8a898"],
      ),
      brick: wall(
        "Brique",
        "stone",
        ["brick", "#d8b0a0"],
        ["brick", "#ecc8b8"],
        ["stone", "#d8c8b8"],
      ),
      adobe: wall(
        "Adobe",
        "wall",
        ["adobe", "#ecd8bc"],
        ["adobe", "#f4e4cc"],
        ["adobe", "#c8a888"],
      ),
    },
    floor: {
      wood: { name: "Parquet", paints: { floor: ["wood", "#dcc0a0"] } },
      tile: { name: "Carrelage", paints: { floor: ["tile", "#ffffff"] } },
      slab: { name: "Dalles", paints: { floor: ["stone", "#c8b8a4"] } },
      earth: { name: "Terre battue", paints: { floor: ["sack", "#c0a07c"] } },
    },
    ceiling: {
      batten: { name: "Lattes", paints: { ceiling: ["batten", "#d8c4a0"] } },
      plaster: { name: "Plâtre", paints: { ceiling: ["plaster", "#e8dcc4"] } },
      dark: { name: "Bois sombre", paints: { ceiling: ["dark", "#e8dcd0"] } },
    },
    facade: {
      red: front("Rouge", "siding", RED),
      cream: front("Crème", "siding", CREAM),
      teal: front("Sarcelle", "siding", TEAL),
      barn: front("Grange", "plank", BARN),
      plum: front("Prune", "siding", PLUM),
      log: front("Rondins", "plank", facade(["log", "#e8d4b8"], "#7a4a2a")),
      adobe: front(
        "Adobe",
        "wall",
        facade(["adobe", "#f0dcc0"], "#7a4a2a", "#4a8a8a"),
        ["adobe", "#d8b898"],
      ),
      brick: front("Brique", "stone", BRICK, ["limestone", "#ffffff"]),
      stone: front("Pierre taillée", "stone", STONE, ["limestone", "#b8b0a4"]),
      field: front("Moellons", "stone", FIELD, ["limestone", "#b8b0a4"]),
      white: front("Planches blanches", "siding", WHITE, ["field", "#ffffff"]),
    },
  };

/** Toutes les finitions : on habille une salle d'un univers avec les matières d'un autre */
export const FINISHES: Readonly<
  Record<Part, Readonly<Record<string, Finish>>>
> = {
  walls: {
    ...TOWN_FINISHES.walls,
    ...TOWER_FINISHES.walls,
    ...CASTLE_FINISHES.walls,
    ...VILLA_FINISHES.walls,
    ...ALLEY_FINISHES.walls,
    ...PLANET_FINISHES.walls,
    ...KARAOKE_FINISHES.walls,
  },
  floor: {
    ...TOWN_FINISHES.floor,
    ...TOWER_FINISHES.floor,
    ...CASTLE_FINISHES.floor,
    ...VILLA_FINISHES.floor,
    ...ALLEY_FINISHES.floor,
    ...PLANET_FINISHES.floor,
    ...KARAOKE_FINISHES.floor,
  },
  ceiling: {
    ...TOWN_FINISHES.ceiling,
    ...TOWER_FINISHES.ceiling,
    ...CASTLE_FINISHES.ceiling,
    ...VILLA_FINISHES.ceiling,
    ...ALLEY_FINISHES.ceiling,
    ...PLANET_FINISHES.ceiling,
    ...KARAOKE_FINISHES.ceiling,
  },
  facade: {
    ...TOWN_FINISHES.facade,
    ...TOWER_FINISHES.facade,
    ...CASTLE_FINISHES.facade,
    ...VILLA_FINISHES.facade,
    ...ALLEY_FINISHES.facade,
    ...PLANET_FINISHES.facade,
    ...KARAOKE_FINISHES.facade,
  },
};

/** Du dehors vers le dedans : sur la matière du mur, l'intérieur a le dernier mot */
const PARTS: readonly Part[] = ["facade", "ceiling", "floor", "walls"];
const worn = new Map<string, Dress>();

/** L'habillage d'une salle, finitions comprises ; on le demande pour chaque case */
export function dressOf({
  dress,
  finish,
}: Pick<Hall, "dress" | "finish">): Dress {
  const base = DRESSES[dress] ?? DRESSES["saloon"]!;
  if (!finish) {
    return base;
  }
  const key = [dress, ...PARTS.map((part) => finish[part])].join();
  let made = worn.get(key);
  if (!made) {
    const parts = PARTS.map((part) => FINISHES[part][finish[part] ?? ""]);
    const paints = Object.assign(
      ...([{}, base.paints] as const),
      ...parts.map((one) => one?.paints),
    ) as Paints;
    const own = FINISHES.walls[finish.walls ?? ""]?.form;
    made = {
      ...base,
      // (sans les emplacements vidés : qui lit les matières n'a pas à s'en soucier)
      paints: Object.fromEntries(
        Object.entries(paints).filter(([, paint]) => paint),
      ),
      look: parts.reduce((look, one) => one?.look ?? look, base.look),
      // (de la brique n'a pas de panneaux ; dehors, la forme n'est pas celle des murs)
      form: base.outside || own === undefined ? base.form : (own ?? undefined),
      // (un sol choisi recouvre la terre battue)
      bare: FINISHES.floor[finish.floor ?? ""] ? undefined : base.bare,
    };
    worn.set(key, made);
  }
  return made;
}

/** Ce que les murs de cette salle répondent aux balles */
export const outsideLook = (
  hall: Pick<Hall, "dress" | "finish">,
): Block["look"] => dressOf(hall).look;

/** Le toit d'une salle : le sien ou, sans réglage, celui de son univers */
export function topOf({
  top,
  ...hall
}: Omit<Hall, "x" | "z" | "w" | "d">): Top {
  const { flat, outside } = dressOf(hall);
  return top ?? (!flat ? "gable" : outside ? "open" : "terrace");
}

/** Ce qui borde la terrasse d'une salle : son réglage, ou l'usage de son univers */
export const brinkOf = ({ rim, dress }: Pick<Hall, "rim" | "dress">): Brink =>
  rim ?? DRESSES[dress]?.brink ?? "parapet";

const tarred = new WeakMap<Dress, Dress>();
/** Le même habillage, pour marcher sur son toit plat : la matière du toit, pas celle du plancher */
export function onRoof(dress: Dress): Dress {
  const floor = dress.flat ?? dress.deck ?? dress.paints.roof;
  let made = tarred.get(dress);
  if (!made) {
    made = { ...dress, paints: { ...dress.paints, ...(floor && { floor }) } };
    tarred.set(dress, made);
  }
  return made;
}

const lined = new WeakMap<Dress, Dress>();
/** Le même habillage, au bord d'un plancher vu d'une salle : la corniche des murs, pas le bandeau de la façade */
export function indoors(dress: Dress): Dress {
  const band = dress.paints.crown;
  let made = lined.get(dress);
  if (!made) {
    made = { ...dress, paints: { ...dress.paints, ...(band && { band }) } };
    lined.set(dress, made);
  }
  return made;
}

/** Ce qu'une ouverture couperait en deux, et ce qu'on voit autour d'elle à la place */
const CROSSED: Readonly<Record<string, string>> = {
  "castle/timber": "castle/stucco",
};
const plainer = new WeakMap<Dress, Dress>();
/** Le même habillage, autour d'une porte ou d'une fenêtre : pas de croix de charpente coupée */
export function pierced(dress: Dress): Dress {
  let made = plainer.get(dress);
  if (!made) {
    const paints = Object.entries(dress.paints);
    const cut = paints.some(([, [cell]]) => CROSSED[cell]);
    const calm = paints.map(([slot, [cell, tint]]) => [
      ...([slot, [CROSSED[cell] ?? cell, tint]] as const),
    ]);
    made = cut ? { ...dress, paints: Object.fromEntries(calm) } : dress;
    plainer.set(dress, made);
  }
  return made;
}
