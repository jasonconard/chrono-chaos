import type { Block } from "../sim/room";
import type { Part } from "./blueprint";
import type { Dress, Finish, Paint, Paints } from "./dresses";

/** Une matière de la planche de Karaoké-chō (design/kit/planche-karaoke.py) */
const of = (cell: string, tint = "#ffffff"): Paint => [`karaoke/${cell}`, tint];

const ALU = of("alu");
const STEEL = of("steel");
const BLACK = of("black");
const DARK = of("dark");
const PALE = of("pale");
const WHITE = of("white");
const CONCRETE = of("concrete");
const TAR = of("tar");

/** Un mur, de bas en haut : plinthe, soubassement, lisse, haut du mur, filet du plafond */
const walls = (
  low: Paint,
  high: Paint,
  dado: Paint = ALU,
  crown: Paint = dado,
): Paints => ({ skirt: dado, low, dado, high, crown });
/** D'une seule matière, du sol au plafond */
const plain = (all: Paint, skirt: Paint = all): Paints => ({
  ...{ skirt, low: all, dado: skirt, high: all, crown: all },
});
/** Une façade : son mur, ses cadres de métal, son socle de béton, le néon sous son toit */
const facade = (
  siding: Paint,
  neon: string,
  casing: Paint = ALU,
  corner: Paint = STEEL,
): Paints => ({
  ...{ siding, corner, casing, band: corner, base: CONCRETE, roof: TAR },
  neon: of(neon),
});

const PLAIN: Paints = {
  ...walls(of("panelw"), of("plaster")),
  ...facade(of("tilea"), "neonp"),
  ...{ trim: ALU, floor: of("line"), ceiling: of("ceilw"), beam: undefined },
  ...{ eave: STEEL, wood: STEEL, rail: STEEL, iron: of("iron") },
  // (le nez des marches : du métal gaufré)
  ...{ step: of("metal"), leaf: ALU, glass: of("frost") },
};

/** L'escalier de secours : du caillebotis, un limon rouillé, du noir derrière */
const IRON: Paints = {
  ...{ step: of("grille"), low: of("grille"), trim: BLACK },
  ...{ wood: of("rust"), rail: of("iron") },
};

const dress = (
  name: string,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...{ name, look, era: "karaoke", cornice: true, flat: TAR },
  // (sans les emplacements vidés : qui lit les matières n'a pas à s'en soucier)
  paints: Object.fromEntries(
    Object.entries(Object.assign({}, PLAIN, ...paints) as Paints).filter(
      ([, paint]) => paint,
    ),
  ),
});
/** Un habillage qui a des pièces à lui (`karaoke/neon/mur`) */
const shaped = (form: string, ...parts: Parameters<typeof dress>): Dress => ({
  ...dress(...parts),
  form,
});
/** Un tube court sous le plafond, tout autour de la salle */
const glowing = (neon: string, ...parts: Parameters<typeof dress>): Dress => {
  const one = shaped("neon", ...parts);
  return { ...one, paints: { ...one.paints, neon: of(neon) } };
};
/** Dehors : pas de toit, sauf réglage ; l'escalier est de secours, tout en fer */
const outside = (name: string, floor: Paint): Dress => ({
  ...dress(name, "stone", { floor }, IRON),
  ...{ outside: true, flat: floor, form: "fer" },
});

/** Les habillages de Karaoké-chō : dix commerces et une réserve, puis dehors */
export const KARAOKE_DRESSES: Readonly<Record<string, Dress>> = {
  "karaoke/arcade": glowing(
    ...(["neonp", "Salle de jeux", "wall"] as const),
    walls(of("tiled"), of("night"), BLACK),
    { floor: of("carpeta"), ceiling: of("star"), trim: of("purple") },
    { step: of("purple"), leaf: BLACK },
    facade(of("tiled"), "neonp", BLACK),
  ),
  "karaoke/dance": glowing(
    ...(["neonc", "Piste de danse", "wall"] as const),
    walls(of("tilep"), of("tilek"), BLACK),
    { floor: of("checker", "#e8d8f4"), ceiling: of("star"), trim: BLACK },
    { step: of("pink"), leaf: of("pink") },
    facade(of("tiled"), "neonc", BLACK),
  ),
  "karaoke/ramen": dress(
    ...(["Ramen", "siding"] as const),
    walls(of("woodr"), PALE, DARK),
    { floor: of("tileg"), ceiling: of("beam"), beam: DARK, trim: DARK },
    { step: of("wood"), leaf: of("woodr") },
    facade(of("tileb"), "neonr", DARK),
  ),
  "karaoke/sushi": shaped(
    ...(["bois", "Sushis", "siding"] as const),
    walls(of("slat"), PALE, of("hinoki")),
    { floor: of("plank", "#f4e4cc"), ceiling: of("hinoki"), trim: of("wood") },
    { step: of("wood"), leaf: of("wood") },
    facade(of("slab"), "neonw", of("wood")),
  ),
  "karaoke/bar": dress(
    ...(["Mini-bar", "siding"] as const),
    walls(of("slatd"), of("brick"), DARK),
    { floor: of("parquet", "#c89a84"), ceiling: BLACK, trim: DARK },
    { step: DARK, leaf: DARK },
    facade(of("brick2"), "neonc", DARK),
  ),
  "karaoke/konbini": glowing(
    ...(["litb", "Supérette", "stone"] as const),
    walls(of("tilew"), of("panelw"), of("green")),
    { floor: of("tilew"), step: of("tilew") },
    facade(of("panelw"), "neong", ALU, WHITE),
  ),
  "karaoke/karaoke": glowing(
    ...(["neonp", "Karaoké", "siding"] as const),
    walls(of("slatd"), of("velvetr"), of("gold")),
    { floor: of("carpetr"), ceiling: BLACK, trim: of("gold") },
    { step: of("carpetr"), leaf: of("gold") },
    facade(of("tileb"), "neonp", BLACK),
  ),
  "karaoke/capsule": glowing(
    ...(["litb", "Hôtel capsule", "wall"] as const),
    walls(of("panelw"), of("panelw"), of("navy")),
    { floor: of("carpetb"), trim: WHITE, leaf: WHITE, step: of("carpetb") },
    facade(of("tilec"), "neonb"),
  ),
  "karaoke/baths": dress(
    ...(["Bains", "stone"] as const),
    walls(of("tileblue"), of("tilew"), WHITE),
    { floor: of("tileblue", "#d8e8f0"), ceiling: of("hinoki"), trim: WHITE },
    { step: of("tilew"), leaf: of("hinoki") },
    facade(of("tilec"), "neonc"),
  ),
  "karaoke/tatami": shaped(
    ...(["bois", "Salle à tatamis", "siding"] as const),
    walls(PALE, PALE, DARK),
    { floor: of("tatami"), ceiling: of("hinoki"), beam: DARK, trim: DARK },
    { step: of("wood"), leaf: DARK },
    facade(PALE, "neony", DARK, DARK),
  ),
  "karaoke/backroom": shaped(
    ...(["brut", "Réserve, cuisine", "stone"] as const),
    walls(of("tilew"), CONCRETE, STEEL),
    { floor: of("checker"), ceiling: CONCRETE, trim: STEEL, leaf: STEEL },
    facade(CONCRETE, "neonw", STEEL),
  ),
  /** Dehors, autour, et dessus */
  "karaoke/street": outside("Asphalte mouillé", of("asphalt")),
  "karaoke/lane": outside("Ruelle à pavés", of("cobble")),
  "karaoke/roof": outside("Toit d’immeuble", TAR),
};

/** `form` : celle que ces murs demandent, sans quoi la lisse et le filet de l'univers */
const wall = (
  name: string,
  look: Block["look"],
  paints: Paints,
  form: string | null = null,
): Finish => ({ name, look, paints, form });
const lit = (
  name: string,
  look: Block["look"],
  neon: string,
  paints: Paints,
): Finish => wall(name, look, { ...paints, neon: of(neon) }, "neon");
const floor = (name: string, cell: string): Finish => ({
  ...{ name, paints: { floor: of(cell) } },
});
const ceiling = (name: string, paint: Paint, beam?: Paint): Finish => ({
  ...{ name, paints: { ceiling: paint, beam } },
});
/** (pas de volets, même sur une salle du western) */
const front = (name: string, look: Block["look"], paints: Paints): Finish => ({
  ...{ name, look },
  paints: { ...paints, shutter: undefined },
});

/** Les finitions de Karaoké-chō, partie par partie */
export const KARAOKE_FINISHES: Readonly<
  Record<Part, Readonly<Record<string, Finish>>>
> = {
  walls: {
    "karaoke/night": lit(
      ...(["Nuit et triangles", "wall", "neonp"] as const),
      walls(of("tiled"), of("night"), BLACK),
    ),
    "karaoke/pink": lit(
      ...(["Carreaux roses", "wall", "neonc"] as const),
      walls(of("tilek"), of("tilep"), BLACK),
    ),
    "karaoke/velvetr": lit(
      ...(["Velours grenat", "siding", "neonp"] as const),
      walls(of("slatd"), of("velvetr"), of("gold")),
    ),
    "karaoke/velvetp": lit(
      ...(["Velours violet", "siding", "neonc"] as const),
      walls(of("slatd"), of("velvetp"), of("gold")),
    ),
    "karaoke/asanoha": wall(
      ...(["Étoiles d’or", "siding"] as const),
      walls(of("slatd"), of("asanoha"), of("gold"), DARK),
    ),
    "karaoke/waves": wall(
      ...(["Vagues bleues", "stone"] as const),
      walls(of("tilew"), of("seigaiha"), WHITE),
    ),
    "karaoke/tileg": wall(
      ...(["Carreaux verts", "stone"] as const),
      walls(of("tileg"), PALE, DARK),
    ),
    "karaoke/slat": wall(
      ...(["Tasseaux clairs", "siding", plain(of("slat"), DARK)] as const),
      "brut",
    ),
    "karaoke/slatd": wall(
      ...(["Tasseaux sombres", "siding", plain(of("slatd"), BLACK)] as const),
      "brut",
    ),
    "karaoke/shoji": wall(
      ...(["Papier et bois", "siding"] as const),
      ...([walls(of("hinoki"), of("shoji"), DARK), "bois"] as const),
    ),
    "karaoke/concrete": wall(
      ...(["Béton banché", "stone", plain(CONCRETE, STEEL), "brut"] as const),
    ),
    "karaoke/corrug": wall(
      ...(["Tôle ondulée", "stone", plain(of("corrug"), STEEL)] as const),
      "brut",
    ),
  },
  floor: {
    "karaoke/carpeta": floor("Moquette à éclats", "carpeta"),
    "karaoke/carpetr": floor("Moquette grenat", "carpetr"),
    "karaoke/carpetb": floor("Moquette marine", "carpetb"),
    "karaoke/tatami": floor("Tatamis", "tatami"),
    "karaoke/hinoki": floor("Cyprès clair", "hinoki"),
    "karaoke/tileblue": floor("Carreaux de bain", "tileblue"),
    "karaoke/tileg": floor("Carreaux d’eau", "tileg"),
    "karaoke/tilew": floor("Carrelage blanc", "tilew"),
    "karaoke/checker": floor("Damier net", "checker"),
    "karaoke/marblef": floor("Marbre de nuit", "marblef"),
    "karaoke/braille": floor("Dalles jaunes", "braille"),
    "karaoke/asphalt": floor("Asphalte", "asphalt"),
    "karaoke/cobble": floor("Pavés gris", "cobble"),
    "karaoke/roofgreen": floor("Toit vert", "roofgreen"),
  },
  ceiling: {
    "karaoke/star": ceiling("Ciel de confettis", of("star")),
    "karaoke/ceilw": ceiling("Dalles blanches", of("ceilw")),
    "karaoke/hinoki": ceiling("Lattes de cyprès", of("hinoki"), DARK),
    "karaoke/duct": ceiling("Gaines à nu", of("duct"), STEEL),
  },
  facade: {
    "karaoke/tilea": front(
      ...(["Carreaux bleus", "stone", facade(of("tilea"), "neonp")] as const),
    ),
    "karaoke/tilec": front(
      ...(["Carreaux beiges", "stone", facade(of("tilec"), "neonc")] as const),
    ),
    "karaoke/tiled": front(
      ...(["Carreaux de nuit", "stone"] as const),
      facade(of("tiled"), "neonb", BLACK),
    ),
    "karaoke/brick": front(
      ...(["Brique et néon", "stone"] as const),
      facade(of("brick"), "neonr", BLACK),
    ),
    "karaoke/brick2": front(
      ...(["Brique ardoise", "stone"] as const),
      facade(of("brick2"), "neony", BLACK),
    ),
    "karaoke/panelw": front(
      ...(["Panneaux blancs", "wall"] as const),
      facade(of("panelw"), "neong"),
    ),
    "karaoke/concrete": front(
      ...(["Béton brut", "stone", facade(of("concrete2"), "neonw")] as const),
    ),
    "karaoke/slat": front(
      ...(["Tasseaux de rue", "siding"] as const),
      facade(of("slat"), "neony", DARK, DARK),
    ),
  },
};
