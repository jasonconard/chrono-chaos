import type { Block } from "../sim/room";
import type { Part } from "./blueprint";
import type { Dress, Finish, Paint, Paints } from "./dresses";

/** Une matière de la planche de Bourbon Alley (design/kit/planche-ruelle.py) */
const of = (cell: string, tint = "#ffffff"): Paint => [`alley/${cell}`, tint];

const PANEL = of("panel");
const DARK = of("dark");
const SASH = of("sash");
const COPING = of("coping");
const LIME = of("limestone");
const BRICK = of("brick");
const TAR = of("tar");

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

/** Une façade : son mur, ses encadrements et ses bandeaux de pierre, son socle */
const facade = (
  siding: Paint,
  corner: Paint = LIME,
  base: Paint = COPING,
): Paints => ({
  ...{ siding, corner, casing: corner, band: corner, base, roof: TAR },
});

const PLAIN: Paints = {
  ...walls(PANEL, of("stripes")),
  ...facade(BRICK),
  trim: DARK,
  floor: of("parquet"),
  ceiling: of("tinceil"),
  beam: of("sash", "#e8dcc8"),
  eave: COPING,
  wood: DARK,
  rail: of("iron"),
  step: of("dark", "#e4d0c0"),
  iron: of("iron"),
  leaf: of("greenp"),
  glass: of("glass"),
};

/** L'escalier de secours : des grilles pour marches, un limon rouillé, du noir derrière */
const IRON: Paints = {
  ...{ step: of("grid", "#ffffff"), low: of("grid"), trim: of("black") },
  ...{ wood: of("rust"), rail: of("iron") },
};

const dress = (
  name: string,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...{ name, look, era: "alley", cornice: true },
  // (le dessus d'une terrasse, et de presque tous les toits du quartier : du goudron)
  ...{ flat: TAR },
  // (sans les emplacements vidés : qui lit les matières n'a pas à s'en soucier)
  paints: Object.fromEntries(
    Object.entries(Object.assign({}, PLAIN, ...paints) as Paints).filter(
      ([, paint]) => paint,
    ),
  ),
});
/** Dehors : pas de toit, sauf réglage ; l'escalier est de secours, tout en fer */
const outside = (name: string, floor: Paint, look: Block["look"]): Dress => ({
  ...dress(name, look, { floor }, IRON),
  ...{ outside: true, flat: floor, form: "fer" },
});
/** Un habillage qui a des pièces à lui (`alley/brut/mur`, `alley/nu/mur`) */
const shaped = (form: string, one: Dress): Dress => ({ ...one, form });
/** Des carreaux jusqu'à la cimaise : pas de panneaux */
const tiled = (...parts: Parameters<typeof dress>): Dress =>
  shaped("nu", dress(...parts));
/** Des murs nus : ni lambris, ni cimaise, ni moulure au plafond */
const bare = (...parts: Parameters<typeof dress>): Dress =>
  shaped("brut", dress(...parts));

/** Les habillages de Bourbon Alley */
export const ALLEY_DRESSES: Readonly<Record<string, Dress>> = {
  "alley/flat": dress("Appartement", "siding"),
  "alley/hotel": dress(
    ...(["Hôtel fané", "siding"] as const),
    walls(PANEL, of("damask")),
    { floor: of("carpet"), leaf: of("redp") },
  ),
  "alley/speakeasy": dress(
    ...(["Bar clandestin", "siding"] as const),
    walls(PANEL, of("deco"), of("gold"), DARK),
    { floor: of("parquet", "#c8b0a0"), ceiling: of("dark"), leaf: PANEL },
  ),
  "alley/bank": dress(
    ...(["Banque", "stone"] as const),
    walls(of("marble"), LIME, of("copper"), COPING),
    { floor: of("marblef"), trim: of("marble"), leaf: of("panel") },
    { rail: of("gold"), step: of("marble") },
    facade(LIME, of("marble")),
  ),
  "alley/office": dress(
    ...(["Bureau de privé", "siding"] as const),
    walls(PANEL, of("flowers"), SASH),
    { trim: SASH, leaf: PANEL },
    facade(of("brick2")),
  ),
  "alley/kitchen": tiled(
    ...(["Arrière-cuisine", "stone"] as const),
    walls(of("subway"), of("plaster"), of("tilesg")),
    { floor: of("lino"), trim: SASH },
    facade(of("brick2")),
  ),
  "alley/laundry": tiled(
    ...(["Blanchisserie", "stone"] as const),
    walls(of("tilew"), of("plaster", "#dce8e0"), of("tilesg")),
    { floor: of("hexa"), trim: SASH },
    facade(of("brickp"), of("greenp"), COPING),
  ),
  "alley/garage": bare(
    ...(["Garage", "stone"] as const),
    walls(of("brick3"), of("brickp"), of("steel"), of("steel")),
    { floor: of("concrete"), ceiling: of("tin"), beam: of("steel") },
    { trim: of("steel"), leaf: of("redp"), step: of("concrete") },
    facade(of("brick3"), of("steel")),
  ),
  "alley/cinema": dress(
    ...(["Cinéma", "siding"] as const),
    walls(PANEL, of("velvet"), of("gold")),
    { floor: of("carpet"), ceiling: of("deco"), leaf: of("redp") },
    facade(of("redp"), of("gold"), of("marble")),
  ),
  "alley/store": bare(
    ...(["Entrepôt", "siding"] as const),
    plain(of("brick2"), DARK),
    { floor: of("plank"), ceiling: of("beam"), beam: DARK, leaf: DARK },
    facade(of("brick2"), of("brick3")),
  ),
  "alley/cellar": bare(
    ...(["Sous-sol", "stone"] as const),
    plain(of("mould"), of("stone")),
    { floor: of("concrete"), ceiling: of("concrete"), beam: undefined },
    { trim: of("stone"), leaf: of("steel"), step: of("concrete") },
    facade(of("brick3"), of("stone")),
  ),
  /** Dehors, autour, et dessus */
  "alley/street": outside("Chaussée", of("asphalt"), "stone"),
  "alley/lane": outside("Ruelle pavée", of("cobble"), "stone"),
  "alley/roof": outside("Toit goudronné", TAR, "stone"),
};

/** `form` : celle que ces murs demandent, sans quoi le lambris de l'univers */
const wall = (
  name: string,
  look: Block["look"],
  paints: Paints,
  form: string | null = null,
): Finish => ({ name, look, paints, form });
const paper = (name: string, cell: string, low = PANEL, dado = DARK): Finish =>
  wall(name, "siding", walls(low, of(cell), dado));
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

/** Les finitions de Bourbon Alley, partie par partie */
export const ALLEY_FINISHES: Readonly<
  Record<Part, Readonly<Record<string, Finish>>>
> = {
  walls: {
    "alley/stripes": paper("Rayures vertes", "stripes"),
    "alley/damask": paper("Losanges grenat", "damask"),
    "alley/flowers": paper("Fleurettes", "flowers", PANEL, SASH),
    "alley/deco": paper("Éventails d’or", "deco", PANEL, of("gold")),
    "alley/velvet": paper("Velours rouge", "velvet"),
    "alley/satin": paper("Capitonné", "satin", SASH, SASH),
    "alley/marble": wall(
      ...(["Marbre et cuivre", "stone"] as const),
      walls(of("marble"), LIME, of("copper"), COPING),
    ),
    "alley/subway": wall(
      ...(["Carreaux métro", "stone", plain(of("subway")), "nu"] as const),
    ),
    "alley/brickp": wall(
      ...(["Brique peinte", "stone"] as const),
      ...([plain(of("brickc"), DARK), "brut"] as const),
    ),
    "alley/brick": wall(
      ...(["Brique nue", "stone"] as const),
      ...([plain(of("brick2"), DARK), "brut"] as const),
    ),
    "alley/wainsc": wall(
      ...(["Lambris crème", "siding"] as const),
      ...([walls(of("wainsc"), of("plaster"), SASH), "nu"] as const),
    ),
  },
  floor: {
    "alley/parquet": floor("Parquet mosaïque", "parquet"),
    "alley/plank": floor("Vieilles planches", "plank"),
    "alley/marblef": floor("Marbre ancien", "marblef"),
    "alley/checker": floor("Grand damier", "checker"),
    "alley/hexa": floor("Petits hexagones", "hexa"),
    "alley/lino": floor("Lino vert", "lino"),
    "alley/terrazzo": floor("Terrazzo", "terrazzo"),
    "alley/carpet": floor("Tapis bordé d’or", "carpet"),
    "alley/concrete": floor("Béton taché", "concrete"),
    "alley/cobble": floor("Pavés mouillés", "cobble"),
    "alley/pave": floor("Trottoir", "pave"),
  },
  ceiling: {
    "alley/tinceil": ceiling("Étain pressé", of("tinceil"), SASH),
    "alley/deco": ceiling("Éventails", of("deco")),
    "alley/tin": ceiling("Tôle", of("tin"), of("steel")),
  },
  facade: {
    "alley/brick": front("Brique rouge", "stone", facade(BRICK)),
    "alley/brick2": front("Brique brune", "stone", facade(of("brick2"))),
    "alley/brick3": front("Brique bleue", "stone", facade(of("brick3"))),
    "alley/brickp": front("Brique crème", "stone", facade(of("brickp"))),
    "alley/lime": front("Pierre de banque", "stone", facade(LIME)),
    "alley/shop": front(
      ...(["Devanture verte", "siding"] as const),
      facade(of("greenp"), of("gold"), COPING),
    ),
  },
};
