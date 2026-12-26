import type { Block } from "../sim/room";
import type { Part } from "./blueprint";
import type { Dress, Finish, Paint, Paints } from "./dresses";

/** Une matière de la planche de la Planète K (design/kit/planche-planete.py) */
const of = (cell: string, tint = "#ffffff"): Paint => [`planet/${cell}`, tint];

const FORM = of("form");
const FORMD = of("formd");
const STEEL = of("steel");
const BONE = of("bone");
const HULL = of("hull");
const SCALE = of("scale");
const STRATA = of("strata");
const SAND = of("sand");

/** Un mur, de bas en haut : socle, soubassement, bande, mur, corniche */
const walls = (
  low: Paint,
  high: Paint,
  dado: Paint = of("band"),
  crown: Paint = low,
): Paints => ({ skirt: low, low, dado, high, crown });
/** D'une seule matière, du sol au plafond */
const plain = (all: Paint, skirt: Paint = all): Paints => ({
  ...{ skirt, low: all, dado: skirt, high: all, crown: all },
});

/** Une façade : son mur, ses cadres, son socle, son toit */
const facade = (
  siding: Paint,
  corner: Paint = FORMD,
  base: Paint = FORMD,
  roof: Paint = of("vaultw"),
): Paints => ({
  ...{ siding, corner, casing: corner, band: corner, base, roof },
});

const PLAIN: Paints = {
  ...walls(FORMD, FORM),
  ...facade(FORM),
  trim: STEEL,
  floor: of("concrete2"),
  ceiling: of("inner"),
  beam: STEEL,
  eave: FORMD,
  wood: STEEL,
  rail: STEEL,
  step: of("gangway"),
  iron: of("iron"),
  leaf: of("olive2"),
  glass: of("glass"),
  drift: SAND,
  bag: of("sandbag"),
};
/** Le vaisseau : des côtes d'os, une peau tendue */
const SHIP: Paints = {
  ...walls(SCALE, of("ribs"), BONE, BONE),
  ...facade(HULL, BONE, SCALE, of("ribs")),
  ...{ trim: BONE, floor: of("deckf"), ceiling: of("membrane2") },
  ...{ beam: BONE, eave: BONE, wood: BONE, rail: BONE, step: of("deckf") },
  ...{ iron: of("horn"), leaf: of("hull2"), glass: of("crystal2") },
};
const ROCK: Paints = {
  ...plain(STRATA, of("stratad")),
  ...facade(STRATA, of("stratad"), of("stratad"), STRATA),
  ...{ trim: of("stratad"), ceiling: of("stratad"), beam: undefined },
  ...{ wood: of("stratad"), step: of("stratad"), eave: of("stratad") },
};

const dress = (
  name: string,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...{ name, look, era: "planet" },
  // (sans les emplacements vidés : qui lit les matières n'a pas à s'en soucier)
  paints: Object.fromEntries(
    Object.entries(Object.assign({}, PLAIN, ...paints) as Paints).filter(
      ([, paint]) => paint,
    ),
  ),
});
/** Un bunker, dont on peut fouler le toit ; une dalle le borde */
const bunker = (name: string, ...paints: Paints[]): Dress => ({
  ...dress(name, "stone", ...paints),
  ...{ flat: FORMD, cornice: true },
});
/** Un habillage qui a des pièces à lui (`planet/vaisseau/mur`, `planet/nu/mur`) */
const shaped = (form: string, one: Dress): Dress => ({ ...one, form });
/** Une salle du vaisseau */
const ship = (name: string, ...paints: Paints[]): Dress =>
  shaped("vaisseau", {
    ...dress(name, "stone", SHIP, ...paints),
    ...{ deck: of("deckf"), cornice: true, hatch: true },
  });
/** Dehors : pas de toit, sauf réglage */
const outside = (
  name: string,
  floor: Paint,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...dress(name, look, ...paints, { floor }),
  ...{ outside: true, flat: floor },
});

/** Les habillages de la Planète K : le bunker, le vaisseau, et le désert */
export const PLANET_DRESSES: Readonly<Record<string, Dress>> = {
  "planet/bunker": bunker("Bunker"),
  "planet/mess": bunker("Cantine", walls(of("olive"), of("inner")), {
    floor: of("wood"),
    leaf: of("red"),
  }),
  "planet/dorm": bunker(
    "Dortoir",
    walls(of("tarpw"), FORM, of("wood"), of("wood")),
    { floor: of("blanket"), trim: of("wood") },
  ),
  "planet/store": shaped(
    "nu",
    bunker(
      "Soute",
      walls(of("rust"), of("vaultw"), STEEL, STEEL),
      { floor: of("gangway"), ceiling: of("vaultw") },
      facade(of("vaultw"), of("rust"), of("rust")),
    ),
  ),
  "planet/command": bunker(
    "Commandement",
    walls(of("iron"), FORMD, of("hazard"), of("iron")),
    { floor: of("gangway"), ceiling: of("iron") },
  ),
  "planet/hull": ship("Vaisseau"),
  "planet/nest": ship("Couveuse", walls(of("comb"), of("flesh"), BONE, BONE), {
    floor: of("mossy"),
    ceiling: of("membrane"),
  }),
  "planet/bridge": ship(
    "Passerelle",
    walls(of("cable"), of("ribsd"), of("plasma"), BONE),
    { ceiling: of("cable") },
  ),
  "planet/cave": shaped("nu", {
    ...dress("Grotte", "rock", ROCK, { floor: SAND }),
    flat: SAND,
  }),
  /** Dehors, autour */
  "planet/desert": outside("Désert", of("sandrip"), "rock"),
  "planet/slab": outside("Dalle ensablée", of("floorc"), "stone"),
  "planet/deck": shaped(
    "vaisseau",
    outside("Pont du vaisseau", of("deckf"), "stone", SHIP),
  ),
};

const wall = (name: string, look: Block["look"], paints: Paints): Finish => ({
  ...{ name, look, paints },
});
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

/** Les finitions de la Planète K, partie par partie */
export const PLANET_FINISHES: Readonly<
  Record<Part, Readonly<Record<string, Finish>>>
> = {
  walls: {
    "planet/form": wall("Béton coffré", "stone", walls(FORMD, FORM)),
    "planet/olive": wall("Bas olive", "stone", walls(of("olive"), FORM)),
    "planet/tarp": wall(
      ...(["Toile de tente", "siding"] as const),
      walls(of("wood"), of("tarpw"), of("rope"), of("wood")),
    ),
    "planet/tin": wall(
      ...(["Tôle ondulée", "stone"] as const),
      walls(of("rust"), of("vaultw"), STEEL, STEEL),
    ),
    "planet/ribs": wall(
      ...(["Côtes et peau", "stone"] as const),
      walls(SCALE, of("ribs"), BONE, BONE),
    ),
    "planet/ribsd": wall(
      ...(["Côtes de nuit", "stone"] as const),
      walls(of("cable"), of("ribsd"), of("plasma"), BONE),
    ),
    "planet/comb": wall(
      ...(["Alvéoles", "stone"] as const),
      walls(of("comb"), of("flesh"), BONE, BONE),
    ),
    "planet/strata": wall(
      ...(["Roche en strates", "rock"] as const),
      plain(STRATA, of("stratad")),
    ),
  },
  floor: {
    "planet/concrete2": floor("Béton quadrillé", "concrete2"),
    "planet/gangway": floor("Caillebotis", "gangway"),
    "planet/blanket": floor("Couvertures", "blanket"),
    "planet/sand": floor("Sable fin", "sand"),
    "planet/sandrip": floor("Sable ridé", "sandrip"),
    "planet/deckf": floor("Écailles usées", "deckf"),
    "planet/mossy": floor("Mousse étrange", "mossy"),
  },
  ceiling: {
    "planet/inner": ceiling("Béton nu", of("inner"), STEEL),
    "planet/membrane": ceiling("Membrane", of("membrane2"), BONE),
    "planet/vault": ceiling("Tôle rivetée", of("vaultw"), STEEL),
  },
  facade: {
    "planet/form": front("Béton de bunker", "stone", facade(FORM)),
    "planet/sandy": front(
      ...(["Béton ensablé", "stone"] as const),
      facade(of("concrete"), FORMD, SAND),
    ),
    "planet/hull": front(
      ...(["Peau du vaisseau", "stone"] as const),
      facade(HULL, BONE, SCALE, of("ribs")),
    ),
    "planet/tin": front(
      ...(["Tôle rouillée", "stone"] as const),
      facade(of("vaultw"), of("rust"), of("rust")),
    ),
    "planet/strata": front(
      ...(["Paroi rouge", "rock"] as const),
      facade(STRATA, of("stratad"), of("stratad"), STRATA),
    ),
  },
};
