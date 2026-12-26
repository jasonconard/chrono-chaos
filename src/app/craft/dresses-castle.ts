import type { Block } from "../sim/room";
import type { Part } from "./blueprint";
import type { Dress, Finish, Paint, Paints } from "./dresses";

/** Une matière de la planche du château (design/kit/planche-chateau.py) */
const of = (cell: string, tint = "#ffffff"): Paint => [`castle/${cell}`, tint];

const ASHLAR = of("ashlar");
const LIME = of("limestone");
const BEAM = of("beam");
const PLANK = of("plank");
const SLATE = of("slate");

/** Un mur, de bas en haut ; son soubassement, et ce qu'un mur du western montre en plus */
const walls = (
  low: Paint,
  high: Paint = low,
  skirt: Paint = LIME,
  crown: Paint = high,
): Paints => ({ skirt, low, dado: skirt, high, crown });

/** Une façade : ses pierres, sa chaîne d'angle et ses encadrements, son socle, son toit */
const facade = (
  siding: Paint,
  corner: Paint = LIME,
  base: Paint = of("keep", "#b8b4c4"),
  roof: Paint = SLATE,
): Paints => ({
  ...{ siding, corner, casing: corner, band: corner, base, roof },
});

const PLAIN: Paints = {
  ...walls(ASHLAR),
  ...facade(ASHLAR),
  trim: LIME,
  floor: of("flags"),
  ceiling: PLANK,
  beam: BEAM,
  eave: of("dark"),
  wood: LIME,
  rail: of("dark", "#f0e4d8"),
  step: of("limestone", "#e4dcdc"),
  iron: of("iron"),
  leaf: of("dark", "#ffe8d4"),
  glass: of("stained"),
};

const dress = (
  name: string,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...{ name, look, era: "castle", brink: "battlement", deck: of("flags") },
  // (sans les emplacements vidés : qui lit les matières n'a pas à s'en soucier)
  paints: Object.fromEntries(
    Object.entries(Object.assign({}, PLAIN, ...paints) as Paints).filter(
      ([, paint]) => paint,
    ),
  ),
});
/** Dehors, entre ses créneaux : pas de toit, sauf réglage */
const outside = (name: string, floor: Paint): Dress => ({
  ...dress(name, "stone", { floor }),
  ...{ outside: true, flat: floor },
});

/** Les habillages du château ; sans `beam`, une voûte lisse : pas de poutres */
export const CASTLE_DRESSES: Readonly<Record<string, Dress>> = {
  "castle/keep": dress("Donjon", "stone"),
  "castle/hall": dress(
    "Grande salle",
    "siding",
    walls(of("wainscot"), of("stucco"), of("dark"), of("dark")),
    { floor: of("checker"), trim: of("dark") },
  ),
  "castle/chamber": dress(
    "Chambre royale",
    "siding",
    walls(of("wainscot", "#f0dccc"), of("velvet"), of("gold"), of("gold")),
    { floor: of("wood"), trim: of("gold"), rail: of("gold") },
  ),
  "castle/chapel": dress(
    "Chapelle",
    "stone",
    walls(LIME, of("stucco"), of("limestone", "#c4b8b4"), LIME),
    { floor: of("checker"), ceiling: of("stars"), beam: LIME },
  ),
  "castle/kitchen": dress(
    "Cuisine",
    "stone",
    walls(of("field"), of("field", "#fff0dc")),
    { floor: of("tiles"), trim: of("wood") },
  ),
  "castle/library": dress(
    "Bibliothèque",
    "siding",
    walls(of("wainscot"), of("books"), of("dark"), of("dark")),
    { floor: of("carpet"), trim: of("dark") },
  ),
  "castle/mage": dress(
    "Tour du mage",
    "stone",
    walls(of("tower"), of("tower", "#f4e8ff"), of("purple", "#c8b0d8")),
    facade(of("tower"), of("limestone", "#e8dcf0"), of("tower"), of("cone")),
    { floor: PLANK, ceiling: of("stars"), trim: of("copper") },
  ),
  "castle/armory": dress(
    "Armurerie",
    "stone",
    walls(of("keep"), ASHLAR, of("iron"), of("iron")),
    { trim: of("iron", "#e0e4f0") },
  ),
  "castle/jail": dress(
    "Cachots",
    "stone",
    walls(of("dungeon"), of("dungeon"), of("dungeon", "#a8a8b8")),
    { floor: of("wetstone"), ceiling: of("dungeon", "#b8b8c8") },
    { beam: undefined, trim: of("keep", "#a8a4b4"), leaf: of("iron") },
    facade(of("mossy"), of("keep")),
  ),
  "castle/cellar": dress(
    "Cellier",
    "stone",
    walls(of("field", "#d8c4b0"), of("field", "#c8b4a4"), of("dark")),
    { floor: of("dirt"), ceiling: of("dark"), trim: of("wood", "#d8c0a8") },
    facade(of("mossy"), of("keep")),
  ),
  "castle/stable": dress(
    "Écurie",
    "siding",
    walls(of("wood"), of("timber"), of("dark")),
    { floor: of("straw"), trim: of("dark") },
    facade(of("timber"), of("dark"), of("field"), of("thatch")),
  ),
  /** Dehors, entre les murs ou en haut */
  "castle/court": outside("Cour pavée", of("cobble")),
  "castle/rampart": outside("Rempart", of("flags")),
};

const wall = (
  name: string,
  look: Block["look"],
  ...paints: Parameters<typeof walls>
): Finish => ({ name, look, paints: walls(...paints) });
const floor = (name: string, paint: Paint): Finish => ({
  ...{ name, paints: { floor: paint } },
});
const ceiling = (name: string, paint: Paint, beam?: Paint): Finish => ({
  ...{ name, paints: { ceiling: paint, beam } },
});
/** (un château n'a pas de volets, même sur une salle du western) */
const front = (name: string, look: Block["look"], paints: Paints): Finish => ({
  ...{ name, look },
  paints: { ...paints, shutter: undefined },
});

/** Les finitions du château, partie par partie */
export const CASTLE_FINISHES: Readonly<
  Record<Part, Readonly<Record<string, Finish>>>
> = {
  walls: {
    "castle/ashlar": wall("Pierre de taille", "stone", ASHLAR),
    "castle/field": wall("Moellons", "stone", of("field")),
    "castle/lime": wall("Calcaire", "stone", LIME, of("stucco")),
    "castle/dungeon": wall("Pierre sombre", "stone", of("dungeon")),
    "castle/panels": wall(
      ...(["Lambris clairs", "siding"] as const),
      ...([of("wainscot"), of("stucco"), of("dark"), of("dark")] as const),
    ),
    "castle/velvet": wall(
      ...(["Velours", "siding"] as const),
      ...([of("wainscot"), of("velvet"), of("gold"), of("gold")] as const),
    ),
    "castle/books": wall(
      ...(["Livres", "siding"] as const),
      ...([of("wainscot"), of("books"), of("dark"), of("dark")] as const),
    ),
    "castle/timber": wall(
      ...(["Pans de bois", "siding"] as const),
      ...([of("wood"), of("timber"), of("dark")] as const),
    ),
  },
  floor: {
    "castle/flags": floor("Dalles", of("flags")),
    "castle/checker": floor("Damier rouge", of("checker")),
    "castle/tiles": floor("Tomettes", of("tiles")),
    "castle/carpet": floor("Tapis royal", of("carpet")),
    "castle/plank": floor("Planches", PLANK),
    "castle/cobble": floor("Pavés ronds", of("cobble")),
    "castle/wet": floor("Pierre humide", of("wetstone")),
    "castle/straw": floor("Paille", of("straw")),
    "castle/snow": floor("Neige", of("snow")),
  },
  ceiling: {
    "castle/plank": ceiling("Poutres", PLANK, BEAM),
    "castle/stars": ceiling("Ciel étoilé", of("stars")),
    "castle/vault": ceiling("Voûte", of("dungeon", "#b8b8c8")),
  },
  facade: {
    "castle/ashlar": front("Pierre claire", "stone", facade(ASHLAR)),
    "castle/mossy": front(
      ...(["Pierre moussue", "stone"] as const),
      facade(of("mossy"), of("keep")),
    ),
    "castle/mage": front(
      ...(["Pierre mauve", "stone"] as const),
      facade(of("tower"), LIME, of("tower"), of("cone")),
    ),
    "castle/timber": front(
      ...(["Colombage", "siding"] as const),
      facade(of("timber"), of("dark"), of("field"), of("thatch")),
    ),
  },
};
