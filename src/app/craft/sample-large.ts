import type { Blueprint, Flight, Hall, Place, Sign, Thing } from "./blueprint";

/**
 * Grande carte d'essai, la jauge pleine : une ville minière de 80 × 80 m. Ses bâtiments
 * sortent de trois petits plans (saloon à étage, boutique, grange), posés en rangées ;
 * c'est la carte qui dit jusqu'où la taille peut aller.
 */
interface Lot {
  readonly halls: readonly Hall[];
  readonly flights?: readonly Flight[];
  readonly things: readonly Thing[];
  readonly signs?: readonly Sign[];
}

/** De quel côté passe la rue, et ce qui en découle */
type Street = "n" | "s";
const back = (street: Street) => (street === "s" ? "n" : "s");
/** Un `z` compté depuis le fond du bâtiment, ou depuis sa rue */
const deep = (street: Street, z: number, d: number, from: number) =>
  street === "s" ? z + from : z + d - from;

/** Un saloon de 12 × 12, sa galerie de 3 m sur la rue, et deux chambres */
function inn(x: number, z: number, street: Street, image: string): Lot {
  const at = (from: number) => deep(street, z, 12, from);
  // Seule la chambre du côté de la rue donne sur le balcon
  const rooms = [z, z + 6].map((from, i): Hall => {
    const walls = {
      w: [{ at: 2, kind: "door" as const }],
      e: "window" as const,
    };
    const dress = i ? "parlor" : "suite";
    const balcony = (street === "s") === (i === 1);
    return {
      ...{ x: x + 4, z: from, w: 8, d: 6, level: 1, dress },
      walls: balcony
        ? { ...walls, [street]: [{ at: 3, kind: "door" }] }
        : walls,
    };
  });
  return {
    halls: [
      {
        ...{ x, z, w: 12, d: 12, dress: "saloon" },
        walls: {
          [street]: [
            { at: 1, kind: "glass" },
            { at: 5, kind: "door" },
            { at: 9, kind: "glass" },
          ],
          [back(street)]: [{ at: 7, kind: "door" }],
          w: "wall",
          e: [
            { at: 2, kind: "window" },
            { at: 8, kind: "door" },
          ],
        },
      },
      {
        ...{ x, z, w: 4, d: 12, level: 1, dress: "lobby" },
        walls: { [street]: [{ at: 2, kind: "door" }], w: "window" },
      },
      ...rooms,
      {
        ...{ x, z: street === "s" ? z + 12 : z - 3, w: 12, d: 3 },
        ...{ dress: "porch", rim: "rail", top: "terrace" },
        walls: { w: "none", e: "none", [street]: "none" },
      },
    ],
    flights: [{ x, z: z + 3, to: "n" }],
    things: [
      { piece: "comptoir", x: x + 10, z: z + 5.6, turn: 90 },
      { piece: "table-jeu", x: x + 5.4, z: z + 4.4 },
      { piece: "table-jeu", x: x + 6, z: z + 8.6, turn: 90 },
      { piece: "lustre-roue", x: x + 6, z: z + 6, y: 2.3 },
      { piece: "lanterne", x: x + 2, z: at(7), y: 2.6, level: 1 },
      { piece: "lit", x: x + 9, z: z + 1.4, level: 1, turn: 180 },
      { piece: "lanterne", x: x + 8, z: z + 3, y: 2.6, level: 1 },
      { piece: "commode", x: x + 11.4, z: z + 7.2, level: 1, turn: 180 },
      { piece: "lanterne", x: x + 8, z: z + 9, y: 2.6, level: 1 },
      { piece: "tonneau", x: x + 0.8, z: at(12.8) },
      { piece: "lanterne", x: x + 6, z: at(13.6), y: 2.75, circuit: 1 },
    ],
    signs: [
      {
        ...{ image, x: x + 6, z: at(12.21), y: 6.84, to: street },
        ...{ wide: 3.8, high: 0.6 },
      },
    ],
  };
}

/** Une boutique de 10 × 8, et son auvent */
function shop(
  ...[x, z, street, dress, image]: [number, number, Street, string, string]
): Lot {
  const at = (from: number) => deep(street, z, 8, from);
  return {
    halls: [
      {
        ...{ x, z, w: 10, d: 8, dress, front: street },
        walls: {
          [street]: [
            { at: 1, kind: "glass" },
            { at: 4, kind: "door" },
            { at: 7, kind: "glass" },
          ],
          [back(street)]: [{ at: 6, kind: "door" }],
          ...{ w: "window", e: "window" },
        },
      },
      {
        ...{ x, z: street === "s" ? z + 8 : z - 2, w: 10, d: 2 },
        ...{ dress: "porch", top: "flat" },
        walls: { w: "none", e: "none", [street]: "none" },
      },
    ],
    things: [
      { piece: "comptoir", x: x + 3, z: at(2.2) },
      { piece: "armoire", x: x + 9.4, z: z + 4, turn: 180 },
      { piece: "table-tonneau", x: x + 7.6, z: at(5.4) },
      { piece: "sac", x: x + 0.8, z: at(7), turn: 30 },
      { piece: "lanterne", x: x + 5, z: z + 4, y: 2.6 },
    ],
    signs: [
      {
        ...{ image, x: x + 5, z: at(8.21), y: 5, to: street },
        ...{ wide: 3.4, high: 0.75 },
      },
    ],
  };
}

/** Une grange de 10 × 12, ouverte des deux côtés */
function barn(x: number, z: number, street: Street): Lot {
  return {
    halls: [
      {
        ...{ x, z, w: 10, d: 12, dress: "barn" },
        walls: { n: "arch", s: "arch", w: "window", e: "door" },
      },
    ],
    things: [
      { piece: "charrette-foin", x: x + 2.6, z: z + 3 },
      { piece: "fagot", x: x + 8.4, z: z + 11.2 },
      { piece: "tonneau", x: x + 9.2, z: z + 1 },
      { piece: "outils", x: x + 0.2, z: z + 9, y: 0.5, turn: 90 },
      { piece: "lanterne", x: x + 5, z: z + 6, y: 2.6, circuit: 2 },
    ],
    signs: [
      {
        ...{ image: "ecurie", x: x + 5, y: 3.4, to: street },
        ...{ z: street === "s" ? z + 12.2 : z - 0.2, wide: 2.6, high: 0.68 },
      },
    ],
  };
}

/** Un enclos de 14 × 10, ouvert sur la rue */
function corral(x: number, z: number, street: Street): Lot {
  return {
    halls: [
      {
        ...{ x, z, w: 14, d: 10, dress: "yard", top: "open" },
        walls: {
          ...{ w: "rail", e: "rail", [back(street)]: "rail" },
          [street]: [
            { at: 0, kind: "rail", long: 5 },
            { at: 5, kind: "none", long: 4 },
            { at: 9, kind: "rail", long: 5 },
          ],
        },
      },
    ],
    things: [
      { piece: "cheval", x: x + 3.6, z: z + 3.4, turn: 120 },
      { piece: "cheval", x: x + 10.4, z: z + 4.6, turn: 300 },
      { piece: "abreuvoir", x: x + 7, z: deep(street, z, 10, 1.4) },
      { piece: "fagot", x: x + 12.6, z: z + 8.4 },
      { piece: "touffe-seche", x: x + 2, z: z + 7.6, turn: 40 },
    ],
  };
}

const LOTS: readonly Lot[] = [
  // Tout au nord, dos au désert
  barn(19, 2, "s"),
  corral(47, 3, "s"),
  barn(65, 2, "s"),
  // Au nord de la grand-rue
  shop(3, 26, "s", "office", "telegraphe"),
  inn(18, 21, "s", "soif"),
  shop(48, 26, "s", "store", "store"),
  shop(65, 26, "s", "store", "barber"),
  // Au sud de la grand-rue
  inn(3, 45, "n", "hotel"),
  shop(20, 44, "n", "store", "bank"),
  shop(47, 44, "n", "office", "sheriff"),
  inn(63, 45, "n", "relais"),
  // Tout au sud
  barn(4, 66, "n"),
  corral(19, 67, "n"),
  barn(65, 66, "n"),
];

const STREETS: readonly Thing[] = [
  { piece: "puits", x: 40, z: 40 },
  { piece: "poteau-directions", x: 35.4, z: 37.6 },
  { piece: "diligence", x: 27, z: 40 },
  { piece: "cheval", x: 30.4, z: 39.5, turn: 90 },
  { piece: "cheval", x: 30.4, z: 40.5, turn: 90 },
  { piece: "charrette-foin", x: 57, z: 40.4 },
  { piece: "abreuvoir", x: 63, z: 38.4 },
  { piece: "cheval", x: 65, z: 39.4, turn: 160 },
  { piece: "abreuvoir", x: 13, z: 41.4 },
  { piece: "cactus", x: 38, z: 14 },
  { piece: "cactus", x: 42.6, z: 66 },
  { piece: "cactus", x: 77.4, z: 20 },
  { piece: "cactus", x: 2.4, z: 62.6 },
  { piece: "cactus", x: 40, z: 3 },
  { piece: "cactus", x: 9, z: 5 },
  { piece: "pierre", x: 5, z: 9.6, scale: 4 },
  { piece: "cactus", x: 50, z: 70 },
  { piece: "pierre", x: 54, z: 67.4, scale: 4 },
  { piece: "crane", x: 52.6, z: 68, turn: 40 },
  { piece: "touffe-seche", x: 57, z: 72 },
  { piece: "fagot", x: 39, z: 26 },
  { piece: "fagot", x: 41, z: 54 },
  { piece: "tonneau", x: 34, z: 20 },
  { piece: "tonneau", x: 45, z: 60 },
  { piece: "latrines", x: 34.6, z: 9 },
  { piece: "latrines", x: 44.4, z: 74 },
  { piece: "abreuvoir", x: 37, z: 70, turn: 90 },
  { piece: "charrette-foin", x: 40, z: 61 },
  { piece: "touffe-seche", x: 60, z: 18 },
  { piece: "touffe-seche", x: 15, z: 19, turn: 60 },
  { piece: "touffe-seche", x: 34, z: 62, turn: 20 },
  { piece: "pierre", x: 61, z: 62, scale: 3 },
  { piece: "pierre", x: 16, z: 38, scale: 2 },
];

const at = (...[x, z, level = 0]: number[]): Place => ({
  ...{ x: x!, z: z!, level },
});

export const CONCESSION: Blueprint = {
  ...{ version: 1, name: "Concession 13" },
  ground: { x: 0, z: 0, w: 80, d: 80 },
  halls: LOTS.flatMap(({ halls }) => halls),
  flights: LOTS.flatMap(({ flights = [] }) => flights),
  things: [...LOTS.flatMap(({ things }) => things), ...STREETS],
  signs: LOTS.flatMap(({ signs = [] }) => signs),
  spawns: [
    ...[at(22, 42), at(58, 38), at(40, 9), at(40, 74), at(5, 18)],
    ...[at(76, 17), at(5, 63), at(75, 62), at(2, 40), at(77.6, 40)],
    ...[at(30, 18), at(50, 62)],
  ],
  arms: [
    ...[at(54, 8), at(24.5, 70.5), at(24, 31), at(53, 31)].map((spot, i) => ({
      ...spot,
      slot: i % 2 ? (3 as const) : (2 as const),
    })),
    // (une salle sans rien à prendre ne voit presque jamais de bot)
    ...[at(24, 8), at(70, 8), at(9, 72), at(52, 72)].map((spot, i) => ({
      ...spot,
      slot: i % 2 ? (5 as const) : (4 as const),
    })),
    ...[at(8, 31), at(69, 31), at(25, 47), at(52, 47)].map((spot, i) => ({
      ...spot,
      slot: i % 2 ? (4 as const) : (3 as const),
    })),
  ],
  kits: [
    { ...at(40, 21), gives: "health" },
    { ...at(40, 58), gives: "health" },
    { ...at(8, 8), gives: "health" },
    { ...at(70, 72), gives: "health" },
    { ...at(24, 30, 1), gives: "armor" },
    { ...at(9, 54, 1), gives: "armor" },
    // (les bots ne montent que s'il y a quelque chose à prendre)
    { ...at(69, 54, 1), gives: "armor" },
    { ...at(17, 60), gives: "health" },
    { ...at(61, 19), gives: "health" },
  ],
};
