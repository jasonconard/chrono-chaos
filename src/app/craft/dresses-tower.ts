import type { Block } from "../sim/room";
import type { Part } from "./blueprint";
import type { Dress, Finish, Paint, Paints } from "./dresses";

/** Une matière de la planche de la tour (design/kit/planche-tour.py) */
const of = (cell: string, tint = "#ffffff"): Paint => [`tower/${cell}`, tint];

const STEEL = of("metal");
const DARK = of("metaldark");
const PLASTER = of("plaster");
const TILES = of("ceiling");
const CONCRETE = of("concrete");

/** Le bas et le haut d'un mur ; sa plinthe, et ce qu'un mur du western montre en plus */
const walls = (low: Paint, high: Paint, skirt: Paint = DARK): Paints => ({
  ...{ skirt, low, dado: skirt, high, crown: high },
});

/** Une façade : ses panneaux, le bandeau au bord de chaque plancher, et le socle */
const facade = (
  siding: Paint,
  band: Paint = of("ribbon"),
  base: Paint = of("stone", "#c8ccd2"),
  casing: Paint = DARK,
): Paints => ({
  ...{ siding, band, base, casing, corner: STEEL },
});
const PANELS = facade(of("panel"));
const RAW = facade(CONCRETE, of("slab"), of("concrete", "#a8a8a8"));

const PLAIN: Paints = {
  ...walls(PLASTER, PLASTER),
  ...PANELS,
  trim: STEEL,
  floor: of("carpetblue"),
  ceiling: TILES,
  roof: of("metal", "#a8b4c0"),
  eave: STEEL,
  wood: STEEL,
  rail: of("metal", "#eef2f6"),
  step: of("slab"),
  iron: of("metaldark", "#d8dce4"),
  leaf: of("metal", "#b8c8d8"),
  glass: of("glass"),
};

const dress = (
  name: string,
  look: Block["look"],
  ...paints: Paints[]
): Dress => ({
  ...{ name, look, era: "tower", flat: of("gravel") },
  paints: Object.assign({}, PLAIN, ...paints) as Paints,
});

/** Les habillages de la tour de bureaux ; sans `beam`, un plafond lisse : pas de poutres */
export const TOWER_DRESSES: Readonly<Record<string, Dress>> = {
  "tower/office": dress(
    "Bureau moderne",
    "wall",
    walls(of("plaster", "#8fa6c8"), of("plaster", "#f4f2ea")),
  ),
  "tower/open": dress(
    "Open space",
    "wall",
    walls(of("plaster", "#b4b8be"), of("plaster", "#fbfaf4")),
    { floor: of("carpetgrey") },
  ),
  "tower/meeting": dress(
    "Salle de réunion",
    "siding",
    walls(of("wood", "#e8d8c8"), of("plaster", "#e8dcc4")),
    { floor: of("carpetgrey", "#b8a0a8"), trim: of("wood", "#c8a888") },
    { leaf: of("wood", "#e0c8b0") },
  ),
  "tower/boss": dress(
    "Direction",
    "siding",
    walls(of("walnut"), of("walnut"), of("brass")),
    { floor: of("parquet"), ceiling: of("walnut", "#d8c8b8") },
    { trim: of("brass"), rail: of("brass"), leaf: of("walnut", "#fff0e0") },
  ),
  "tower/lobby": dress(
    "Hall de marbre",
    "stone",
    walls(of("marble"), of("marble"), of("marbledark")),
    { floor: of("marble", "#f4ece0"), ceiling: of("plaster", "#ffffff") },
    { trim: of("brass"), rail: of("brass"), step: of("marbledark") },
  ),
  "tower/servers": dress(
    "Salle des serveurs",
    "wall",
    walls(of("metaldark", "#c8d0e0"), of("metaldark", "#a8b0c4"), of("black")),
    { floor: of("raised", "#b8c0cc"), ceiling: of("ceiling", "#7c828e") },
    { trim: of("metaldark", "#e8ecf4") },
  ),
  "tower/restroom": dress(
    "Sanitaires",
    "stone",
    walls(of("tilewhite", "#b8dcd8"), of("tilewhite"), of("tilewhite")),
    { floor: of("tilefloor") },
  ),
  "tower/cafeteria": dress(
    "Cafétéria",
    "wall",
    walls(of("tilewhite"), of("plaster", "#f8dc9c"), of("orange", "#e8d8c8")),
    { floor: of("lino"), trim: of("orange", "#f0e0d0") },
  ),
  "tower/stairwell": dress(
    "Cage d’escalier",
    "stone",
    walls(of("concrete", "#d8dce0"), CONCRETE, of("concrete", "#a0a0a0")),
    { floor: of("slab"), ceiling: CONCRETE, beam: CONCRETE },
    { trim: of("green", "#a8c8b0"), rail: of("yellow", "#f0e0c0") },
  ),
  "tower/parking": dress(
    "Parking",
    "stone",
    walls(of("concrete", "#d4d8dc"), CONCRETE, of("hazard")),
    { floor: of("asphalt"), ceiling: of("concrete", "#c8c8c8") },
    { beam: CONCRETE, trim: of("yellow"), rail: of("yellow") },
    RAW,
  ),
  "tower/site": dress(
    "Chantier",
    "stone",
    walls(of("plasterboard"), of("plasterboard"), CONCRETE),
    { floor: of("rawfloor"), ceiling: CONCRETE, beam: of("steel") },
    { trim: of("wood"), rail: of("steel"), leaf: of("plywood") },
    RAW,
  ),
  /** Dehors, en haut d'un immeuble ou au pied : pas de plafond, sauf réglage */
  "tower/roof": {
    ...dress("Toit-terrasse", "stone", {
      floor: of("gravel"),
      ceiling: CONCRETE,
      beam: CONCRETE,
    }),
    outside: true,
  },
};

const wall = (
  name: string,
  look: Block["look"],
  ...paints: Parameters<typeof walls>
): Finish => ({ name, look, paints: walls(...paints) });
const floor = (name: string, paint: Paint): Finish => ({
  ...{ name, paints: { floor: paint } },
});
/** (une fenêtre de bureau n'a pas de volets, même sur une salle du western) */
const front = (name: string, look: Block["look"], paints: Paints): Finish => ({
  name,
  look,
  paints: { ...paints, shutter: undefined },
});

/** Les finitions de la tour, partie par partie */
export const TOWER_FINISHES: Readonly<
  Record<Part, Readonly<Record<string, Finish>>>
> = {
  walls: {
    "tower/white": wall(
      ...(["Murs blancs", "wall"] as const),
      ...([of("plaster", "#f8f6f0"), of("plaster", "#fbfaf6")] as const),
    ),
    "tower/twotone": wall(
      ...(["Deux tons", "wall"] as const),
      ...([of("plaster", "#8fa6c8"), of("plaster", "#f4f2ea")] as const),
    ),
    "tower/paper": wall(
      ...(["Papier brun", "wall"] as const),
      ...([of("walnut"), of("paperwall", "#f0dcc8")] as const),
      of("walnut"),
    ),
    "tower/walnut": wall(
      ...(["Noyer", "siding"] as const),
      ...([of("walnut"), of("walnut"), of("brass")] as const),
    ),
    "tower/marble": wall(
      ...(["Marbre", "stone"] as const),
      ...([of("marble"), of("marble"), of("marbledark")] as const),
    ),
    "tower/tiles": wall(
      ...(["Faïence", "stone"] as const),
      ...([of("tilewhite"), of("tilewhite"), of("tilewhite")] as const),
    ),
    "tower/metal": wall(
      ...(["Tôle sombre", "wall"] as const),
      ...([of("metaldark"), of("metaldark"), of("black")] as const),
    ),
    "tower/board": wall(
      ...(["Placo", "wall"] as const),
      ...([of("plasterboard"), of("plasterboard"), CONCRETE] as const),
    ),
    "tower/concrete": wall(
      ...(["Béton", "stone"] as const),
      ...([CONCRETE, CONCRETE, of("concrete", "#a0a0a0")] as const),
    ),
  },
  floor: {
    "tower/blue": floor("Moquette bleue", of("carpetblue")),
    "tower/grey": floor("Moquette grise", of("carpetgrey")),
    "tower/marble": floor("Sol de marbre", of("marble", "#f4ece0")),
    "tower/dark": floor("Marbre noir", of("marbledark")),
    "tower/parquet": floor("Parquet ciré", of("parquet")),
    "tower/lino": floor("Lino", of("lino")),
    "tower/checker": floor("Damier", of("tilefloor")),
    "tower/raised": floor("Faux plancher", of("raised")),
    "tower/slab": floor("Béton lissé", of("slab")),
    "tower/asphalt": floor("Bitume", of("asphalt")),
    "tower/gravel": floor("Gravier", of("gravel")),
  },
  ceiling: {
    "tower/tiles": {
      name: "Faux plafond",
      paints: { ceiling: TILES, beam: undefined },
    },
    "tower/white": {
      name: "Plafond blanc",
      paints: { ceiling: of("plaster", "#ffffff"), beam: undefined },
    },
    "tower/concrete": {
      name: "Béton nu",
      paints: { ceiling: CONCRETE, beam: CONCRETE },
    },
  },
  facade: {
    "tower/panels": front("Panneaux clairs", "wall", PANELS),
    "tower/blue": front(
      ...(["Panneaux bleus", "wall"] as const),
      facade(of("panel", "#9cbce0"), of("metal", "#eef2f6")),
    ),
    "tower/smoked": front(
      ...(["Verre fumé", "wall"] as const),
      facade(of("ribbon"), DARK, of("marbledark"), STEEL),
    ),
    "tower/marble": front(
      ...(["Marbre clair", "stone"] as const),
      facade(of("marble"), of("brass"), of("marbledark"), of("brass")),
    ),
    "tower/concrete": front("Béton brut", "stone", RAW),
  },
};
