import { type CarModel, type CarSpot, carAt } from "./cars";
import type { PaneSpot } from "./glass";
import {
  CATS,
  CHARMS,
  DOORS,
  MANHOLES,
  PROPS,
  ROOMS,
  ROOM_DOOR,
  WARDS,
} from "./karaoke-fittings";
import {
  type Board,
  FLOORS,
  Lot,
  type Point,
  RAIL,
  type Thing,
  balcony,
  open,
  pane,
  raise,
  rear,
} from "./karaoke-shell";
import { Masonry } from "./masonry";
import { type Block, type Room, facing } from "./room";
import { BOW, PAIR, SLING } from "./weapon";

const { road: D, one: U, two: V, roof: R } = FLOORS;
/** Jusqu'où montent les immeubles fermés, plus hauts que les toits */
const TALL = 13;
const DOOR = 2.5;

const edge = (
  kind: NonNullable<Block["edge"]>,
  min: Point,
  max: Point,
): Block => ({ look: "stone", min, max, hidden: true, edge: kind });

const m = new Masonry();
const panes: PaneSpot[] = [];
/** Ce que le décor habille : les objets, et les enseignes (design/karaoke/) */
export const THINGS: Thing[] = [];
export const BOARDS: Board[] = [];
const north = new Lot(m, panes, false, THINGS, BOARDS);
const south = new Lot(m, panes, true, THINGS, BOARDS);

// ---- le sol, et la chaussée en contrebas
m.fill("stone", [-28, -2, -22], [28, 0, 22]) //
  .carve([-28, D, -3], [28, 0, 3]);

// ---- ce qui ferme le quartier : le même de chaque côté, à un demi-tour près
for (const lot of [north, south]) {
  lot
    .fill("rock", [-29, -2, -23], [29, TALL, -22])
    .fill("rock", [28, -2, -22], [29, TALL, -5])
    .fill("rock", [-29, -2, -22], [-28, TALL, -5])
    // L'immeuble du bout, et celui que perce une galerie couverte vers la cour
    .fill("rock", [-28, 0, -22], [-23, TALL, -5])
    .fill("rock", [14.5, 0, -14], [28, TALL, -5])
    .carve([19.5, 0, -14], [22, 3, -5]); // (au bout de l'avenue : un cordon de police, et son mur invisible, `edge` plus bas)
}

// ---- la salle de jeux, et l'hôtel capsule en face
for (const lot of [north, south]) {
  raise(lot, { x0: -20.5, x1: -4, lane: -1, first: "z-" });
  rear(lot, -16.6);
  open(lot, -17.5, 2);
  open(lot, -10.6, 2);
  pane(lot, -15, 2.4);
  pane(lot, -19.8, 1.8);
  // (du passage au pied de l'escalier, et de la venelle)
  lot
    .carve([-4.4, 0, -9.8], [-4, DOOR, -8.2])
    .carve([-20.5, 0, -9.4], [-20.1, DOOR, -7.8]);
  for (const x of [-18.6, -14.6, -10.6]) {
    pane(lot, x, 2, U);
  }
}

// Les pinces à peluches, puis le comptoir des lots
north
  .thing("pinces", "plank", [-18.4, 0, -10.8], [-15.6, 2, -9.8])
  .thing("pinces", "plank", [-13.4, 0, -10.8], [-10.6, 2, -9.8])
  .thing("pinces", "plank", [-18.4, 0, -14.4], [-15.6, 2, -13.4])
  .thing("pinces", "plank", [-13.4, 0, -14.4], [-10.6, 2, -13.4])
  .thing("pinces", "plank", [-14, 0, -7.4], [-12.8, 2, -6.4])
  .thing("lots", "plank", [-20.1, 0, -17.4], [-19.2, 1.1, -14.8]);
// Les bornes, dos à dos
for (const x of [-18.4, -14.8, -11.4]) {
  north
    .thing("bornes", "plank", [x, U, -16], [x + 1.4, U + 1.7, -12.6])
    .thing("bornes", "plank", [x, U, -10.8], [x + 1.4, U + 1.7, -7.6]);
}
// Le jeu de danse, les tambours, et le balcon
north
  .thing("danse", "plank", [-19.6, V, -12.6], [-17, V + 0.35, -10])
  .thing("ecran-danse", "plank", [-20, V, -9.6], [-19.2, V + 2.1, -7.4])
  .thing("tambour", "plank", [-14.8, V, -13.6], [-13.4, V + 1.2, -12.2])
  .thing("tambour", "plank", [-12, V, -13.6], [-10.6, V + 1.2, -12.2])
  .thing("buvette", "plank", [-9.4, V, -9.8], [-8.4, V + 1.1, -7.4]);
balcony(north, -17.4, -9.4);
open(north, -16.6, 1.6, V);
open(north, -11.6, 1.6, V);
pane(north, -14.4, 2.2, V);

// L'accueil de l'hôtel, les casiers, et les bains derrière
south
  .thing("accueil", "plank", [-15, 0, -9.4], [-12, 1.1, -8.7])
  .thing("consignes", "plank", [-20.1, 0, -7], [-19.5, 2, -5.4])
  .fill("rock", [-20.1, 0, -12.2], [-8.4, 3.1, -11.8])
  .carve([-19.2, 0, -12.2], [-17.6, DOOR, -11.8])
  .carve([-11, 0, -12.2], [-9.4, DOOR, -11.8])
  .carve([-17, -0.5, -16], [-14.6, 0, -13.6])
  .carve([-13.2, -0.5, -16], [-11, 0, -13.6]);
// Les cabines, sur deux étages. Celles du bas traversent : on s'y glisse accroupi.
const bank = (y: number, z: number, k: number): void => {
  south.fill("plank", [-18.3, y, z], [-10.1, y + 2.4, z + 2.1]);
  for (const x of [-17.6, -14.8, -12]) {
    south.carve([x, y, z], [x + 1.2, y + 1.25, z + 2.1]);
  }
  // Les autres sont trop basses pour s'y glisser : un lit, ouvert d'un côté ou de l'autre
  const beds = [
    ...[0, 1, 2, 3, 4].map((i) => [-17.6 + 1.4 * i, 1.42] as const),
    ...([
      [-16.2, 0.3],
      [-13.4, 0.3],
    ] as const),
  ];
  beds.forEach(([x, low], i) => {
    const near = z + ((i + k) % 2 ? 0.42 : 0);
    south.carve([x, y + low, near], [x + 1.2, y + low + 0.85, near + 1.68]);
  });
};
bank(U, -9.8, 0);
bank(U, -14.9, 1);
south
  // Au-dessus des cabines, le bureau du patron, qui a gardé un coin pour ses mangas
  .thing("bureau-patron", "plank", [-15.3, V, -16.7], [-12.3, V + 0.85, -15.7])
  .thing(
    "fauteuil-patron",
    "plank",
    [-14.25, V, -17.95],
    [-13.35, V + 1.4, -17.15],
  )
  .thing("fauteuils", "plank", [-11.4, V, -18], [-9.2, V + 0.8, -17])
  .thing("canape-cuir", "plank", [-15.2, V, -10.4], [-12.4, V + 0.8, -9.6])
  .thing("canape-cuir", "plank", [-15.2, V, -7.9], [-12.4, V + 0.8, -7.1])
  .thing("table-laque", "plank", [-14.8, V, -9.1], [-12.8, V + 0.42, -8.4])
  // (deux paravents coupent la vue d'un escalier à l'autre)
  .thing("paravent-dore", "plank", [-11.2, V, -11], [-10.85, V + 1.9, -8.6])
  .thing("paravent-dore", "plank", [-17.6, V, -11], [-17.25, V + 1.9, -8.6])
  .thing("coffre-fort", "plank", [-20.1, V, -12.4], [-19.2, V + 1.2, -11.4])
  .thing("mangas", "plank", [-20.1, V, -16], [-19.4, V + 1.9, -13.8]);
for (const x of [-18.6, -14.6, -10.6]) {
  pane(south, x, 2, V);
}

/** Des tabourets en rang devant un comptoir */
const stools = (
  x: number,
  step: number,
  y: number,
  z: number,
  { count = 5, lot = north } = {},
): void => {
  for (let i = 0; i < count; i++) {
    const at = x + i * step;
    lot.thing(
      "tabouret",
      "plank",
      [at - 0.17, y, z - 0.17],
      [...([at + 0.17, y + 0.66, z + 0.17] as const)],
    );
  }
};
// ---- les restaurants empilés, et la supérette sous le karaoké en face
for (const lot of [north, south]) {
  raise(lot, { x0: -1, x1: 12, lane: 1, first: "z+" });
  rear(lot, 6.6);
  open(lot, 7.4, 2);
  open(lot, 0.4, 1.8);
  pane(lot, 3, 3.4);
  lot
    .carve([-1, 0, -17.6], [-0.6, DOOR, -16])
    .carve([11.6, 0, -11.6], [12, DOOR, -10])
    // La cuisine, ou la réserve
    .fill("rock", [3.4, 0, -13.4], [11.6, 3.1, -13])
    .carve([4, 0, -13.4], [5.6, DOOR, -13])
    .carve([9.4, 0, -13.4], [11, DOOR, -13]);
}

// Le comptoir à ramen et les fourneaux
north
  .thing("comptoir-ramen", "plank", [5, 0, -10], [9.6, 1.1, -9.3])
  .thing("cuisine", "plank", [5.6, 0, -16.4], [9.4, 0.95, -15.4]);
stools(5.4, 0.95, 0, -8.85);
// Le tapis des sushis, avec le chef au milieu
north
  .fill("plank", [5, U, -14], [9.8, U + 1.05, -8.4])
  .carve([5.7, U, -13.3], [9.1, U + 1.05, -9.1])
  .carve([9.1, U, -12.2], [9.8, U + 1.05, -10.6]);
stools(5.7, 0.85, U, -7.95);
stools(5.7, 0.85, U, -14.45);
pane(north, 1, 2, U);
pane(north, 5, 2.4, U);
pane(north, 8.8, 2, U);
// Le bar de six places, et son balcon
north
  .thing("comptoir-bar", "plank", [4.6, V, -14.8], [9.2, V + 1.1, -14.1])
  .thing("etagere-bar", "plank", [4.6, V, -18.1], [8.6, V + 2.2, -17.5])
  .thing("table-ronde", "plank", [5.4, V, -9.6], [6.6, V + 0.9, -8.4])
  .thing("table-ronde", "plank", [9, V, -9.6], [10.2, V + 0.9, -8.4]);
stools(5, 0.95, V, -13.65);
// (autour de chaque tonneau)
for (const x of [6, 9.6]) {
  stools(x - 0.45, 0.9, V, -10.05, { count: 2 });
  stools(x - 0.45, 0.9, V, -7.95, { count: 2 });
}
balcony(north, 4, 11.4);
open(north, 4.8, 1.6, V);
open(north, 9, 1.6, V);
pane(north, 0.6, 2, V);

// La supérette : rayons bas, frigos au fond, caisse
south
  .thing("rayon", "plank", [5, 0, -11], [5.9, 1.35, -7.4])
  .thing("rayon", "plank", [9.6, 0, -9.4], [10.5, 1.35, -7])
  .thing("frigos", "plank", [6.2, 0, -13], [8.8, 2.1, -12.3])
  .thing("caisse", "plank", [1.2, 0, -9.4], [2.8, 1.1, -8.7])
  .thing("cartons", "crate", [7.6, 0, -16], [8.8, 1.2, -14.8]);
// Les petites salles, en enfilade le long du couloir : une porte chacune
south
  .fill("rock", [5.2, U, -18.1], [5.6, U + 3.1, -5.4])
  .fill("rock", [5.6, U, -14.2], [11.6, U + 3.1, -13.8])
  .fill("rock", [5.6, U, -9.8], [11.6, U + 3.1, -9.4]);
for (const z of ROOMS) {
  south
    // (la porte tombe au milieu d'une case du chemin des bots)
    .carve([5.2, U, z + ROOM_DOOR], [5.6, U + 2.1, z + ROOM_DOOR + 1])
    .thing(
      "table-karaoke",
      "plank",
      [7.4, U, z - 0.1],
      [8.8, U + 0.75, z + 0.9],
    );
}
south
  .carve([9.8, U, -14.2], [11.4, U + DOOR, -13.8])
  .carve([9.8, U, -9.8], [11.4, U + DOOR, -9.4]);
pane(south, 1, 2, U);
pane(south, 7, 2.6, U);
// La grande salle et sa scène
south
  .thing("scene", "plank", [4.2, V, -8.4], [10.4, V + 0.4, -5.4])
  .thing("table-karaoke", "plank", [5.4, V, -12.4], [6.6, V + 0.75, -11.2])
  .thing("table-karaoke", "plank", [8.8, V, -12.4], [10, V + 0.75, -11.2])
  .thing("comptoir-bar", "plank", [5, V, -16.4], [8.4, V + 1.1, -15.7]);
stools(5.45, 0.85, V, -15.25, { count: 4, lot: south });
pane(south, 1, 2, V);
pane(south, 6, 2.6, V);

// ---- les toits : climatiseurs, citernes, panneaux, et le monstre au-dessus de l'avenue
for (const lot of [north, south]) {
  lot
    .thing("clim", "rock", [-18.6, R, -9], [-16.4, R + 1.2, -7.6])
    .thing("citerne", "plank", [-13.4, R, -14.6], [-11.4, R + 2, -12.6])
    .thing("clim", "rock", [-10.4, R, -9.4], [-9.2, R + 1.1, -7.8])
    .thing("clim", "rock", [4.4, R, -15.6], [6.4, R + 1.2, -14.4])
    .thing("cheminee", "rock", [8.6, R, -12.4], [9.8, R + 1.9, -11.2]);
}
// (son fourneau, puis le ventre de la bouilloire)
north
  .thing("fourneau", "sand", [5.6, R, -9.6], [11.6, R + 2.3, -5.4])
  .thing("monstre", "sand", [6.5, R + 2.3, -9.3], [10.7, R + 5.3, -5.7]);
south.thing("panneau", "plank", [4.6, R, -8.6], [8.6, R + 1.9, -8]);
// Les passerelles entre toits, puis celle des enseignes par-dessus l'avenue
for (const lot of [north, south]) {
  lot
    .carve([-4.4, R, -17.6], [-4, R + RAIL, -16])
    .carve([-1, R, -17.6], [-0.6, R + RAIL, -16])
    .fill("plank", [-4, R - 0.2, -17.6], [-1, R, -16])
    .bars([-4, R, -17.7], [-1, R + RAIL, -17.6])
    .bars([-4, R, -16], [-1, R + RAIL, -15.9])
    // (et au premier, d'un palier à l'autre)
    .carve([-4.4, U, -17.6], [-4, U + DOOR, -16])
    .carve([-1, U, -17.6], [-0.6, U + DOOR, -16])
    .fill("plank", [-4, U - 0.2, -17.6], [-1, U, -16])
    .bars([-4, U, -17.7], [-1, U + RAIL, -17.6])
    .bars([-4, U, -16], [-1, U + RAIL, -15.9]);
}
m.carve([-9.2, R, -5.4], [-7.6, R + RAIL, -5])
  .carve([-9.2, R, 5], [-7.6, R + RAIL, 5.4])
  .fill("plank", [-9.2, R - 0.2, -5], [-7.6, R, 5])
  .bars([-9.3, R, -5], [-9.2, R + RAIL, 5])
  .bars([-7.6, R, -5], [-7.5, R + RAIL, 5]);

// ---- les abris de la rue : les voitures. Le capot protège accroupi, la cabine debout
const cars: CarSpot[] = [];
type Slice = readonly [from: number, to: number, high: number];
/** `parts` : chaque morceau, de l'arrière à l'avant, et sa hauteur ; le capot d'abord */
function park(
  model: CarModel,
  x: number,
  z: number,
  wide: number,
  ...parts: readonly Slice[]
): void {
  // (on roule à gauche : au nord, vers l'est)
  const way = z > 0 ? -1 : 1;
  const long = Math.max(...parts.flatMap(([a, b]) => [-a, b]));
  const tall = Math.max(...parts.map(([, , high]) => high));
  const [hood] = parts;
  const nose = way > 0 ? "x+" : "x-";
  cars.push(
    carAt(model, x, D, z, nose, [long, wide, tall], [hood![0], hood![2]]),
  );
  for (const [from, to, high] of parts) {
    const [a, b] = way > 0 ? [from, to] : [-to, -from];
    north.thing(
      "voiture",
      "crate",
      [x + a, D, z - wide],
      [x + b, D + high, z + wide],
    );
  }
}
park("taxi_jp", -16, 1.6, 0.86, [1, 2.18, 1], [-2.18, 1, 1.76]);
park("sport", 15, -1.6, 0.88, [0.7, 2.2, 0.82], [-2.2, 0.7, 1.2]);
park("kei", 3.4, 1.7, 0.75, [0.95, 1.7, 1], [-1.7, 0.95, 1.76]);
for (const lot of [north, south]) {
  lot
    // Distributeurs et bacs à fleurs
    .thing("distributeurs", "plank", [-8.6, 0, -4.9], [-6.4, 1.9, -4.1])
    .thing("distributeurs", "plank", [14.7, 0, -4.95], [16.5, 1.9, -4.15])
    .thing("bac", "crate", [-21.2, 0, -4], [-19.4, 0.9, -3.2])
    .thing("bac", "crate", [-13.4, 0, -3.8], [-11.6, 0.9, -3])
    .thing("bac", "crate", [2.8, 0, -3.8], [4.6, 0.9, -3])
    // La ruelle : caisses, échoppe, casiers à bouteilles
    .thing("casiers", "crate", [-19.2, 0, -22], [-17.6, 1.2, -21])
    // (l'échoppe coupe la vue d'un bout à l'autre, entre les pieds des deux escaliers)
    .thing("echoppe", "plank", [-5.4, 0, -21.95], [-3.2, 2.4, -20.5])
    .thing("casiers", "crate", [9.2, 0, -22], [11, 1.2, -21])
    // Le passage, et la cour avec sa rangée de distributeurs
    .thing("casiers", "crate", [-4, 0, -13], [-2.9, 1.2, -11.4])
    .thing("distributeurs", "plank", [17.2, 0, -21.95], [19, 1.9, -21.15])
    .thing("benne", "crate", [23.4, 0, -20.2], [26, 1.1, -18.8])
    .thing("casiers", "crate", [15.4, 0, -20], [17, 1.2, -18.8]);
}
// Devant les boutiques : de quoi se repérer, et de petits abris (le décor varie : street.py)
for (const lot of [north, south]) {
  lot
    .thing("totem", "plank", [-5, 0, -4.95], [-4.55, 2.2, -4.6])
    .thing("totem", "plank", [11.05, 0, -4.95], [11.5, 2.2, -4.6])
    .thing("chevalet", "plank", [-25.9, 0, -4.6], [-25.25, 1.05, -3.95])
    .thing("nobori", "plank", [-15.2, 0, -4.9], [-14.85, 2.7, -4.1])
    .thing("nobori", "plank", [6.95, 0, -4.9], [7.3, 2.7, -4.1]);
  for (const x of [-22.2, -14.3, -5, 6, 12.9, 19]) {
    lot.thing(
      "lampadaire",
      "rock",
      [x - 0.18, 0, -3.68],
      [x + 0.18, 4.7, -3.32],
    );
  }
}
north
  .thing("nobori", "plank", [-17.95, 0, -4.9], [-17.6, 2.7, -4.1])
  .thing("menu", "plank", [9.75, 0, -4.95], [10.25, 1.95, -4.05])
  .thing("vitrine", "plank", [4.9, 0, -4.95], [6.5, 1, -4.45])
  .thing("chat-bonheur", "plank", [17.2, 0, -4.95], [18.4, 1.95, -4.05]);
south
  .thing("nobori", "plank", [2.5, 0, -4.9], [2.85, 2.7, -4.1])
  .thing("menu", "plank", [-0.35, 0, -4.95], [0.15, 1.95, -4.05])
  .thing("menu", "plank", [-18.2, 0, -4.95], [-17.7, 1.95, -4.05]);
park(
  "keitruck",
  -5.4,
  -1.6,
  0.78,
  [0.55, 1.7, 1.75],
  [-0.6, 0.55, 1.65],
  [-1.7, -0.6, 1.25],
);
// Une livraison en cours, qui coupe la vue (le moteur est sous la cabine) ; le kiosque au bout, et le portique d'entrée
north
  .thing("kiosque", "plank", [22.4, 0, -4.95], [24.8, 2.42, -3.55])
  .thing("pilier", "rock", [-24.4, 0, -4.2], [-23.6, 5.2, -3.4])
  .board("portique", "red", [-24.3, 5.2, -4.2], [-23.7, 7.4, 4.2]);

// (l'autre pied : le côté sud est retourné, donc à l'opposé)
south.thing("pilier", "rock", [23.6, 0, -4.2], [24.4, 5.2, -3.4]);

// ---- les enseignes. À plat, puis en drapeau au-dessus du trottoir
north
  .board("jeux", "pink", [-17, 2.7, -5], [-8, 4.2, -4.85])
  .board("jeux-haut", "pink", [-19, 9.35, -5], [-10, 10.95, -4.85])
  .board("jeux-drapeau", "blue", [-20.1, 3.6, -5], [-19.8, 9.2, -3.9])
  .board("peluches", "gold", [-5.6, 3.6, -5], [-5.3, 9.2, -3.9])
  .board("ramen", "red", [4.6, 2.7, -5], [11.4, 4.2, -4.85])
  .board("sushi", "gold", [3.4, 3.6, -5], [3.7, 9.6, -3.9])
  .board("bar", "cyan", [-0.7, 3.6, -5], [-0.4, 8.2, -4])
  .board("tako", "red", [5.6, 9.35, -5], [11.4, 10.95, -4.85])
  .board("ecran", "pale", [16, 7.8, -5], [26.6, 12.4, -4.8])
  .board("dentiste", "green", [15.2, 3.6, -5], [15.5, 7.4, -4])
  .board("voyante", "pink", [18.6, 3.6, -5], [18.9, 7.4, -3.9])
  .board("voyages", "blue", [23, 3.6, -5], [23.3, 7.4, -4])
  .board("mahjong", "green", [26.4, 3.6, -5], [26.7, 7.4, -3.9])
  .board("pharmacie", "green", [-26.2, 4, -5], [-25.9, 10, -3.9])
  .board("cafe", "gold", [-27.4, 2.7, -5], [-23.6, 3.9, -4.85]);
south
  .board("superette", "pale", [0.4, 2.65, -5], [11.4, 3.7, -4.85])
  .board("karaoke", "pink", [3.5, 4.2, -5], [6.1, 9.4, -4.85])
  .board("karaoke-drapeau", "pink", [11.2, 3.9, -5], [11.5, 9.6, -3.9])
  .board("bains", "cyan", [-0.7, 4, -5], [-0.4, 8.6, -4])
  .board("hotel", "cyan", [-17, 2.7, -5], [-8, 4.2, -4.85])
  .board("hotel-drapeau", "cyan", [-20.1, 3.6, -5], [-19.8, 9.6, -3.9])
  .board("ronfleurs", "gold", [-7, 3.6, -5], [-6.7, 8.4, -4])
  .board("ecran2", "pale", [16, 7.8, -5], [26.6, 12.4, -4.8])
  .board("lunettes", "blue", [15.2, 3.6, -5], [15.5, 7.4, -4])
  .board("clefs", "gold", [18.6, 3.6, -5], [18.9, 7.4, -3.9])
  .board("grillades", "red", [23, 3.6, -5], [23.3, 7.4, -4])
  .board("disques", "pink", [26.4, 3.6, -5], [26.7, 7.4, -3.9])
  .board("parapluies", "blue", [-26.2, 4, -5], [-25.9, 10, -3.9])
  .board("fleurs", "green", [-27.4, 2.7, -5], [-23.6, 3.9, -4.85]);
// (sous la passerelle, d'un bout à l'autre de l'avenue)
north
  .board("passerelle", "red", [-9.2, 8.8, -3.4], [-8.9, 10, 3.4])
  .board("passerelle", "blue", [-7.9, 8.8, -3.4], [-7.6, 10, 3.4]);

/** Sous un escalier de secours, ou contre l'échoppe : personne n'y tient debout */
const BLOCKED: readonly number[] = [6.2, -3.4];
const at = (x: number, y: number, z: number) => ({ x, y, z });
/** Le même endroit des deux côtés de l'avenue, à un demi-tour près */
const both = (...[x, y, z]: Point) => [at(x, y, z), at(-x, y, -z)];

/**
 * Karaoké-chō, de nos jours, une nuit d'après la pluie : une avenue, ses ruelles, et
 * quatre immeubles de trois étages dont les toits se rejoignent. Le nord et le sud se
 * répondent à un demi-tour près. Dessiné par design/karaoke/karaoke.py.
 */
export const KARAOKE: Room = {
  id: "karaoke",
  cars,
  climb: 0.75,
  spawn: facing(-26.4, 0, 4),
  areas: [
    { x: 0.3, y: D, z: -0.3 },
    { x: -13.3, y: V, z: -9 },
    { x: 13.8, y: V, z: 13.05 },
  ],
  bases: [
    { x: -21.25, y: 0, z: 17.25 },
    { x: 21.25, y: 0, z: -17.25 },
  ],
  spawns: [
    facing(-26.4, 0, 4),
    facing(26.4, 0, -4),
    facing(-26.4, 0, 20.6),
    facing(26.4, 0, -20.6),
    facing(-21.8, 0, -20.8),
    facing(21.8, 0, 20.8),
    facing(-19.2, V, -16.6),
    facing(19, V, 17.4),
    facing(10.6, 0, -17.2),
    facing(-10.6, 0, 17.2),
    facing(2.2, V, -16.6),
    facing(-2.2, V, 16.6),
  ],
  pickups: [
    // Au milieu de l'avenue, puis au même endroit des deux côtés
    { x: 0.3, y: D, z: 2, gives: PAIR },
    { x: -14.4, y: 0, z: -12, gives: PAIR },
    { x: 14.4, y: 0, z: 14.8, gives: PAIR },
    { x: 7.4, y: U, z: -11.4, gives: SLING },
    { x: -9.6, y: U, z: 15.4, gives: SLING },
    { x: -15, y: V, z: -16, gives: BOW },
    { x: 17.8, y: V, z: 14.6, gives: BOW },
    { x: 8, y: R, z: -14, gives: PAIR },
    { x: -8, y: R, z: 14, gives: SLING },
  ],
  kits: [
    { x: -2.5, y: 0, z: -8, gives: "health" },
    { x: 2.5, y: 0, z: 8, gives: "health" },
    { x: 21, y: 0, z: -9, gives: "health" },
    { x: -21, y: 0, z: 9, gives: "health" },
    { x: 7.4, y: V, z: -16.2, gives: "health" },
    { x: -7.4, y: V, z: 14, gives: "health" },
    { x: -8.4, y: R, z: 0.3, gives: "armor" },
    { x: -7.2, y: 0, z: -20.9, gives: "armor" },
    { x: 7.2, y: 0, z: 20.9, gives: "armor" },
  ],
  // La horde : de la rue d'abord, puis d'étage en étage jusqu'aux toits
  within: 22,
  hordes: [
    {
      from: 1,
      line: "Ils sortent des ruelles",
      spots: [
        // (et des plaques d'égout)
        ...MANHOLES.filter(([x]) => !BLOCKED.includes(x)).map(([x, y, z]) =>
          at(x, y, z),
        ),
        ...[
          both(-12, 0, -20.6),
          both(3, 0, -20.6),
          both(-2.5, 0, -14.8),
        ].flat(),
      ],
    },
    {
      from: 3,
      line: "L'hôtel se réveille",
      spots: [
        ...[at(15.8, -0.5, 14.8), at(12.1, -0.5, 14.8)],
        ...[at(17, U, 12.2), at(14, U, 12.2), at(11.4, U, 12.2)],
      ],
    },
    {
      from: 5,
      line: "On chante dans les salles vides",
      spots: [
        ...[at(-16.2, U, -11.7), at(-12, U, -11.7), at(-14.4, 0, -12)],
        ...[7.4, 11.8, 16.4].map((z) => at(-10.4, U, z)),
      ],
    },
    {
      from: 8,
      line: "Ils descendent des toits",
      spots: [both(-14, R, -11), both(-8, R, -16), both(7, R, -13.4)].flat(),
    },
  ],
  targets: [],
  // La pieuvre-bouilloire (street.py, `octopus`) : ses yeux, son bec, et la chaussée dessous
  kettle: {
    body: { min: [6.5, R + 2.3, -9.3], max: [10.7, R + 5.3, -5.7] },
    eye: { x: 8.6, y: R + 3.6, z: -5.8 },
    spout: { x: 8.6, y: R + 3.4, z: -4.75 },
    lane: { min: [-5, D, -3], max: [22, D + 2.4, 3] },
  },
  panes,
  doors: DOORS,
  wards: WARDS,
  charms: CHARMS,
  props: PROPS,
  cats: CATS,
  blocks: [
    ...m.blocks,
    edge("fence", [-30, 0, -24], [30, 20, -23]),
    edge("fence", [-30, 0, 23], [30, 20, 24]),
    edge("fence", [-30, 0, -23], [-29, 20, 23]),
    edge("fence", [29, 0, -23], [30, 20, 23]),
    // (au bout de l'avenue)
    edge("fence", [-29, 0, -5], [-28, 20, 5]),
    edge("fence", [28, 0, -5], [29, 20, 5]),
    ...(
      [
        [-90, -90, 90, -24],
        [-90, 24, 90, 90],
        [-90, -24, -30, 24],
        [30, -24, 90, 24],
      ] as const
    ).map(([x0, z0, x1, z1]) => edge("beyond", [x0, -1, z0], [x1, D, z1])),
  ],
};
