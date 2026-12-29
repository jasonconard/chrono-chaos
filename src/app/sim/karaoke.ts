import type { PaneSpot } from "./glass";
import {
  FLOORS,
  Lot,
  type Point,
  RAIL,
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
const north = new Lot(m, panes);
const south = new Lot(m, panes, true);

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
    .carve([19.5, 0, -14], [22, 3, -5])
    // Au bout de l'avenue
    .fill("plank", [27.6, D, -5], [28, 1, 5]);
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
  .fill("plank", [-18.4, 0, -10.8], [-15.6, 2, -9.8])
  .fill("plank", [-13.4, 0, -10.8], [-10.6, 2, -9.8])
  .fill("plank", [-18.4, 0, -14.4], [-15.6, 2, -13.4])
  .fill("plank", [-13.4, 0, -14.4], [-10.6, 2, -13.4])
  .fill("plank", [-14, 0, -7.4], [-12.8, 2, -6.4])
  .fill("plank", [-20.1, 0, -17.4], [-19.2, 1.1, -14.8]);
// Les bornes, dos à dos
for (const x of [-18.4, -14.8, -11.4]) {
  north
    .fill("plank", [x, U, -16], [x + 1.4, U + 1.7, -12.6])
    .fill("plank", [x, U, -10.8], [x + 1.4, U + 1.7, -7.6]);
}
// Le jeu de danse, les tambours, et le balcon
north
  .fill("plank", [-19.6, V, -12.6], [-17, V + 0.35, -10])
  .fill("plank", [-20, V, -9.6], [-19.2, V + 2.1, -7.4])
  .fill("plank", [-14.8, V, -13.6], [-13.4, V + 1.2, -12.2])
  .fill("plank", [-12, V, -13.6], [-10.6, V + 1.2, -12.2])
  .fill("plank", [-9.4, V, -9.8], [-8.4, V + 1.1, -7.4]);
balcony(north, -17.4, -9.4);
open(north, -16.6, 1.6, V);
open(north, -11.6, 1.6, V);
pane(north, -14.4, 2.2, V);

// L'accueil de l'hôtel, les casiers, et les bains derrière
south
  .fill("plank", [-15, 0, -9.4], [-12, 1.1, -8.7])
  .fill("plank", [-20.1, 0, -7], [-19.5, 2, -5.4])
  .fill("rock", [-20.1, 0, -12.2], [-8.4, 3.1, -11.8])
  .carve([-19.2, 0, -12.2], [-17.6, DOOR, -11.8])
  .carve([-11, 0, -12.2], [-9.4, DOOR, -11.8])
  .carve([-17, -0.5, -16], [-14.6, 0, -13.6])
  .carve([-13.2, -0.5, -16], [-11, 0, -13.6]);
// Les cabines, sur deux étages. Celles du bas traversent : on s'y glisse accroupi.
const bank = (y: number, z: number): void => {
  south.fill("plank", [-18.3, y, z], [-10.1, y + 2.4, z + 2.1]);
  for (const x of [-17.6, -14.8, -12]) {
    south.carve([x, y, z], [x + 1.2, y + 1.25, z + 2.1]);
  }
};
bank(U, -9.8);
bank(U, -14.9);
bank(V, -9.8);
south
  .fill("plank", [-17.4, V, -17], [-15.2, V + 0.8, -16])
  .fill("plank", [-12.4, V, -17], [-10.2, V + 0.8, -16])
  .fill("plank", [-20.1, V, -16], [-19.4, V + 1.9, -13.8]);
for (const x of [-18.6, -14.6, -10.6]) {
  pane(south, x, 2, V);
}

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
  .fill("plank", [5, 0, -10], [9.6, 1.1, -9.3])
  .fill("plank", [5.6, 0, -16.4], [9.4, 0.95, -15.4]);
// Le tapis des sushis, avec le chef au milieu
north
  .fill("plank", [5, U, -14], [9.8, U + 1.05, -8.4])
  .carve([5.7, U, -13.3], [9.1, U + 1.05, -9.1])
  .carve([9.1, U, -12.2], [9.8, U + 1.05, -10.6]);
pane(north, 1, 2, U);
pane(north, 5, 2.4, U);
pane(north, 8.8, 2, U);
// Le bar de six places, et son balcon
north
  .fill("plank", [4.6, V, -14.8], [9.2, V + 1.1, -14.1])
  .fill("plank", [4.6, V, -18.1], [8.6, V + 2.2, -17.5])
  .fill("plank", [5.4, V, -9.6], [6.6, V + 0.9, -8.4])
  .fill("plank", [9, V, -9.6], [10.2, V + 0.9, -8.4]);
balcony(north, 4, 11.4);
open(north, 4.8, 1.6, V);
open(north, 9, 1.6, V);
pane(north, 0.6, 2, V);

// La supérette : rayons bas, frigos au fond, caisse
south
  .fill("plank", [5, 0, -11], [5.9, 1.35, -7.4])
  .fill("plank", [9.6, 0, -9.4], [10.5, 1.35, -7])
  .fill("plank", [6.2, 0, -13], [8.8, 2.1, -12.3])
  .fill("plank", [1.2, 0, -9.4], [2.8, 1.1, -8.7])
  .fill("crate", [7.6, 0, -16], [8.8, 1.2, -14.8]);
// Les petites salles, en enfilade le long du couloir
south
  .fill("rock", [5.2, U, -18.1], [5.6, U + 3.1, -5.4])
  .fill("rock", [5.6, U, -14.2], [11.6, U + 3.1, -13.8])
  .fill("rock", [5.6, U, -9.8], [11.6, U + 3.1, -9.4]);
for (const z of [-16.9, -12.6, -8.2]) {
  south
    .carve([5.2, U, z], [5.6, U + DOOR, z + 1.6])
    .fill("plank", [7.4, U, z - 0.1], [8.8, U + 0.75, z + 0.9]);
}
south
  .carve([9.8, U, -14.2], [11.4, U + DOOR, -13.8])
  .carve([9.8, U, -9.8], [11.4, U + DOOR, -9.4]);
pane(south, 1, 2, U);
pane(south, 7, 2.6, U);
// La grande salle et sa scène
south
  .fill("plank", [4.2, V, -8.4], [10.4, V + 0.4, -5.4])
  .fill("plank", [5.4, V, -12.4], [6.6, V + 0.75, -11.2])
  .fill("plank", [8.8, V, -12.4], [10, V + 0.75, -11.2])
  .fill("plank", [5, V, -16.4], [8.4, V + 1.1, -15.7]);
pane(south, 1, 2, V);
pane(south, 6, 2.6, V);

// ---- les toits : climatiseurs, citernes, panneaux, et le monstre au-dessus de l'avenue
for (const lot of [north, south]) {
  lot
    .fill("rock", [-18.6, R, -9], [-16.4, R + 1.2, -7.6])
    .fill("plank", [-13.4, R, -14.6], [-11.4, R + 2, -12.6])
    .fill("rock", [-10.4, R, -9.4], [-9.2, R + 1.1, -7.8])
    .fill("rock", [4.4, R, -15.6], [6.4, R + 1.2, -14.4])
    .fill("rock", [8.6, R, -12.4], [9.8, R + 1.9, -11.2]);
}
north.fill("sand", [5.6, R, -9.6], [11.6, R + 4, -5.4]);
south.fill("plank", [4.6, R, -8.6], [8.6, R + 1.9, -8]);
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

// ---- les abris de la rue. Un taxi : le capot protège accroupi, la cabine debout
const taxi = (x: number, z: number): void => {
  m.fill("crate", [x - 2.2, D, z - 0.9], [x + 2.2, 0.85, z + 0.9]) //
    .fill("crate", [x - 1.2, 0.85, z - 0.85], [x + 1, 1.45, z + 0.85]);
};
taxi(-16, 1.6);
taxi(15, -1.6);
taxi(3.4, 1.7);
for (const lot of [north, south]) {
  lot
    // Distributeurs, bacs à fleurs, et les piliers du portique
    .fill("plank", [-8.6, 0, -4.9], [-6.4, 1.9, -4.1])
    .fill("plank", [12.4, 0, -4.4], [14.2, 1.9, -3.6])
    .fill("crate", [-21.2, 0, -4], [-19.4, 0.9, -3.2])
    .fill("crate", [-13.4, 0, -3.8], [-11.6, 0.9, -3])
    .fill("crate", [2.8, 0, -3.8], [4.6, 0.9, -3])
    .fill("rock", [-24.4, 0, -4.2], [-23.6, 5.2, -3.4])
    // La ruelle : caisses, vélos, casiers à bouteilles
    .fill("crate", [-19.2, 0, -22], [-17.6, 1.2, -21])
    // (l'échoppe coupe la vue d'un bout à l'autre)
    .fill("plank", [-6.4, 0, -22], [-4.2, 2.4, -20.2])
    .fill("crate", [9.2, 0, -22], [11, 1.2, -21])
    // Le passage, et la cour avec sa rangée de distributeurs
    .fill("crate", [-4, 0, -13], [-2.9, 1.2, -11.4])
    .fill("plank", [17, 0, -15.6], [19, 1.9, -14.8])
    .fill("crate", [23.4, 0, -20.2], [26, 1.1, -18.8])
    .fill("crate", [15.4, 0, -20], [17, 1.2, -18.8]);
}
// Le kiosque, au milieu, et la poutre du portique
m.fill("plank", [-5.4, D, -1.2], [-3, 2.3, 0.8]) //
  .fill("plank", [-24.4, 5.2, -4.2], [-23.6, 6, 4.2]);

/**
 * Karaoké-chō, de nos jours, une nuit d'après la pluie : une avenue, ses ruelles, et
 * quatre immeubles de trois étages dont les toits se rejoignent. Le nord et le sud se
 * répondent à un demi-tour près. Pour l'instant en volumes gris (render/draft-view.ts).
 */
export const KARAOKE: Room = {
  id: "karaoke",
  climb: 0.75,
  spawn: facing(-26.4, 0, 4),
  areas: [
    { x: 0.3, y: D, z: -0.3 },
    { x: -13.3, y: V, z: -9 },
    { x: 13.8, y: V, z: 12.8 },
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
  targets: [],
  panes,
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
