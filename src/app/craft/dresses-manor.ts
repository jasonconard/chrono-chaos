import type { Block } from "../sim/room";
import type { Part } from "./blueprint";
import type { Dress, Finish, Paint, Paints } from "./dresses";

/** Une matière de la planche de la villa (design/kit/planche-villa.py) */
const of = (cell: string, tint = "#ffffff"): Paint => [`manor/${cell}`, tint];

const PANEL = of("panel");
const DARK = of("woodd");
const BRICK = of("brick");
const LIME = of("lime");
const SLATE = of("slate");

/** Un mur, de bas en haut : lambris, cimaise, papier peint, corniche */
const walls = (
  low: Paint,
  high: Paint,
  dado: Paint = DARK,
  crown: Paint = dado,
): Paints => ({ skirt: dado, low, dado, high, crown });
/** D'une seule matière, du sol au plafond */
const plain = (all: Paint, skirt: Paint = all): Paints => ({
  ...{ skirt, low: all, dado: skirt, high: all, crown: all },
});

/** Une façade : son mur, ses chaînes d'angle et ses encadrements, son socle, son toit */
const facade = (
  siding: Paint,
  corner: Paint = LIME,
  base: Paint = of("limed"),
  roof: Paint = SLATE,
): Paints => ({
  ...{ siding, corner, casing: corner, band: corner, base, roof },
});

const PLAIN: Paints = {
  ...walls(PANEL, of("damask")),
  ...facade(BRICK),
  trim: DARK,
  floor: of("parquet"),
  ceiling: of("ceil", "#fff4ea"),
  beam: of("beam"),
  // (gouttières, rives et faîtage ; la villa met du bois sous ses toits)
  eave: of("copper"),
  wood: DARK,
  rail: DARK,
  step: of("woodd", "#e8d4c4"),
  iron: of("iron"),
  leaf: of("panel", "#ffe4d0"),
  glass: of("glassw"),
};

const dress = (
  name: string,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...{ name, look, era: "manor" },
  // (le dessus d'une terrasse : ni moquette, ni parquet)
  deck: of("stonef"),
  // (sans les emplacements vidés : qui lit les matières n'a pas à s'en soucier)
  paints: Object.fromEntries(
    Object.entries(Object.assign({}, PLAIN, ...paints) as Paints).filter(
      ([, paint]) => paint,
    ),
  ),
});
/** Dehors : pas de toit, sauf réglage */
const outside = (name: string, floor: Paint, look: Block["look"]): Dress => ({
  ...dress(name, look, { floor }),
  ...{ outside: true, flat: floor },
});

/** Un habillage qui a des pièces à lui (`manor/labo/mur`, `manor/nu/mur`) */
const shaped = (form: string, one: Dress): Dress => ({ ...one, form });
/** Des murs sans panneaux : des carreaux, des planches ou des pierres jusqu'en bas */
const flat = (...parts: Parameters<typeof dress>): Dress =>
  shaped("nu", dress(...parts));

const LAB: Paints = {
  ...plain(of("labw"), of("teal")),
  ...{ trim: of("tin"), wood: of("tin"), leaf: of("panelt") },
  ...{ rail: of("chrome"), step: of("concr") },
};
const STONE: Paints = {
  ...plain(of("dungeon"), of("stonef")),
  ...{ trim: of("tomb"), wood: of("tomb"), leaf: of("rustiron") },
  ...{ rail: of("iron"), step: of("stonef") },
};

/** Les habillages de la villa et de ce qu'il y a dessous */
export const VILLA_DRESSES: Readonly<Record<string, Dress>> = {
  "manor/hall": dress("Grand hall", "siding", {
    ...{ floor: of("checker"), ceiling: of("coffer") },
  }),
  "manor/salon": dress(
    ...(["Salon rayé", "siding"] as const),
    walls(PANEL, of("stripes")),
  ),
  "manor/library": dress(
    ...(["Étude", "siding"] as const),
    walls(PANEL, of("books")),
    { floor: of("carpetg"), ceiling: of("coffer") },
  ),
  "manor/bedroom": dress(
    ...(["Chambre à roses", "siding"] as const),
    walls(of("panel2"), of("roses"), of("woodd", "#c8b0d0")),
    { floor: of("carpetb"), trim: of("panel2") },
  ),
  "manor/sixties": dress(
    ...(["Chambre 1960", "siding"] as const),
    walls(of("panelo"), of("circles"), of("cream")),
    { floor: of("carpeto"), trim: of("cream"), leaf: of("panelo") },
    facade(of("panelo"), of("cream"), of("concr"), of("copper")),
  ),
  "manor/kitchen": flat(
    ...(["Cuisine avocat", "siding"] as const),
    walls(of("tileav"), of("plaster"), of("cream")),
    { floor: of("checkr"), trim: of("cream"), leaf: of("panelt") },
  ),
  "manor/bath": flat(
    ...(["Salle de bains", "stone"] as const),
    walls(of("tilew"), of("lilac"), of("teal")),
    { floor: of("tileav"), trim: of("cream") },
  ),
  "manor/attic": flat(
    ...(["Grenier", "siding"] as const),
    plain(of("plankd"), of("beam")),
    { floor: of("plankd", "#ffe8d0"), ceiling: of("beam") },
  ),
  // (des murs nus, des tuyaux, une porte à hublot)
  "manor/lab": shaped(
    "labo",
    dress(
      ...(["Laboratoire", "stone"] as const),
      LAB,
      { floor: of("labf"), ceiling: of("concr"), beam: undefined },
      facade(of("concr"), of("tin"), of("concr", "#c8c8c8"), of("copper")),
    ),
  ),
  "manor/crypt": flat(
    ...(["Crypte", "stone"] as const),
    STONE,
    { floor: of("stonef"), ceiling: of("dungeon"), beam: undefined },
    facade(of("limed"), of("tomb"), of("stonef")),
  ),
  "manor/mine": flat(
    ...(["Galerie de mine", "siding"] as const),
    plain(of("soil", "#e8d8cc"), of("beam")),
    { floor: of("gravel", "#c8b8ac"), ceiling: of("soil"), trim: of("wood") },
  ),
  "manor/glasshouse": flat(
    ...(["Serre", "stone"] as const),
    plain(BRICK, of("copper")),
    { floor: of("terra"), ceiling: of("glassg"), beam: of("copper") },
    { trim: of("copper"), wood: of("copper"), leaf: of("copper") },
    facade(BRICK, of("copper"), of("brickd"), of("glassg")),
  ),
  /** Dehors, autour */
  "manor/garden": outside("Jardin", of("grass"), "stone"),
  "manor/yard": outside("Cour de gravier", of("gravel"), "stone"),
};

const wall = (name: string, look: Block["look"], paints: Paints): Finish => ({
  ...{ name, look, paints },
});
const paper = (name: string, cell: string, low = PANEL, dado = DARK): Finish =>
  wall(name, "siding", walls(low, of(cell), dado));
const floor = (name: string, cell: string): Finish => ({
  ...{ name, paints: { floor: of(cell) } },
});
const ceiling = (name: string, paint: Paint, beam?: Paint): Finish => ({
  ...{ name, paints: { ceiling: paint, beam } },
});
/** (la villa n'a pas de volets, même sur une salle du western) */
const front = (name: string, look: Block["look"], paints: Paints): Finish => ({
  ...{ name, look },
  paints: { ...paints, shutter: undefined },
});

/** Les finitions de la villa, partie par partie */
export const VILLA_FINISHES: Readonly<
  Record<Part, Readonly<Record<string, Finish>>>
> = {
  walls: {
    "manor/damask": paper("Damas rouge", "damask"),
    "manor/stripes": paper("Rayures", "stripes"),
    "manor/roses": paper("Roses", "roses", of("panel2")),
    "manor/leafy": paper("Feuillage", "leafy"),
    "manor/bats": paper("Chauves-souris", "batsb", of("panel2")),
    "manor/tartan": paper("Écossais", "tartan"),
    "manor/kids": paper("Petits fantômes", "kids", of("cream"), of("teal")),
    "manor/circles": paper("Ronds 1960", "circles", of("panelo"), of("cream")),
    "manor/books": paper("Vieux livres", "books"),
    "manor/tiles": wall(
      ...([
        "Carreaux blancs",
        "stone",
        plain(of("tilew"), of("teal")),
      ] as const),
    ),
    "manor/lab": wall("Carreaux de labo", "stone", LAB),
    "manor/stone": wall("Pierre de crypte", "stone", STONE),
  },
  floor: {
    "manor/parquet": floor("Parquet", "parquet"),
    "manor/checker": floor("Damier de marbre", "checker"),
    "manor/checkr": floor("Damier crème", "checkr"),
    "manor/tileav": floor("Carreaux avocat", "tileav"),
    "manor/carpeto": floor("Moquette orange", "carpeto"),
    "manor/carpetr": floor("Moquette rouge", "carpetr"),
    "manor/carpetb": floor("Moquette bleue", "carpetb"),
    "manor/labf": floor("Dalles de labo", "labf"),
    "manor/soil": floor("Terreau", "soil"),
    "manor/grass": floor("Herbe folle", "grass"),
    "manor/gravel": floor("Gravier", "gravel"),
  },
  ceiling: {
    "manor/plaster": ceiling("Plâtre fendu", of("ceil", "#fff4ea"), of("beam")),
    "manor/coffer": ceiling("Caissons", of("coffer")),
    "manor/stars": ceiling("Nuit étoilée", of("stars")),
  },
  facade: {
    "manor/brick": front("Brique mauve", "stone", facade(BRICK)),
    "manor/brickd": front(
      ...(["Brique sombre", "stone"] as const),
      facade(of("brickd"), of("limed")),
    ),
    "manor/lime": front(
      ...(["Pierre claire", "stone"] as const),
      facade(LIME, of("tomb"), of("limed"), of("copper")),
    ),
    "manor/panels": front(
      ...(["Panneaux 1960", "siding"] as const),
      facade(of("panelo"), of("cream"), of("concr"), of("copper")),
    ),
  },
};
