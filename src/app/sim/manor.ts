import type { PaneSpot } from "./glass";
import { Masonry } from "./masonry";
import type { PropSpot } from "./props";
import { Block, Room, facing } from "./room";
import { BOW, PAIR, SLING } from "./weapon";

/** Le labo, le rez-de-chaussée et la cour, l'étage, le toit */
export const LEVELS = { lab: -3.4, ground: 0, high: 3.8, roof: 7.6 } as const;
const { lab: L, high: U, roof: T } = LEVELS;
const [CEILING, LOFT] = [3.4, 7.2];
const [DOOR, DOOR_UP] = [2.6, U + 2.4];

type Point = readonly [x: number, y: number, z: number];
const m = new Masonry();

/** Les deux ailes se répondent : ce qui est à l'ouest est aussi à l'est */
const flip = ([x0, y0, z0]: Point, [x1, y1, z1]: Point) =>
  [
    [-x1, y0, z0],
    [-x0, y1, z1],
  ] as const;
const carveBoth = (min: Point, max: Point) =>
  m.carve(min, max).carve(...flip(min, max));
const fillBoth = (look: Block["look"], min: Point, max: Point) =>
  m.fill(look, min, max).fill(look, ...flip(min, max));

m.fill("sand", [-30, -4.4, -27], [30, 0, 25]);

// ---- le sous-sol : la cave de la cuisine, le tunnel, le labo et la galerie de la crypte
m.carve([-25.6, L, -13.4], [-14, -0.4, -7.4])
  .carve([-14, L, -11.6], [5.6, -0.4, -9])
  .carve([5.6, L, -17], [25.6, -0.4, -4.8])
  .carve([19.2, L, -4.8], [21.8, -0.4, 13])
  .fill("wall", [15.4, L, -17], [15.8, -0.4, -4.8])
  .carve([15.4, L, -9], [15.8, L + 2.6, -6.6])
  .carve([15.4, L, -16], [15.8, L + 2.6, -13.8]);

// ---- le manoir : on creuse les pièces dans un bloc plein
m.fill("stone", [-26, 0, -22], [26, T, 4]);
// Le hall, haut de deux étages ; la galerie au fond, un escalier de chaque côté
m.carve([-7, 0, -13], [7, LOFT, 3.6])
  .fill("plank", [-7, CEILING, -13], [7, U, -7])
  .carve([-1.6, 0, 3.6], [1.6, 3, 4]);
for (const [a, b] of [
  [-7, -4.6],
  [4.6, 7],
] as const) {
  m.stairs("z-", "plank", [a, 0, -7], [b, U, 1]);
}
m.fill("plank", [-4.6, U, -7.3], [4.6, U + 0.85, -7]);
// La salle du fusil, et le couloir du nord
m.carve([-7, 0, -18.4], [7, CEILING, -13.4])
  .carve([-1.2, 0, -13.4], [1.2, DOOR, -13])
  .carve([-1.2, 0, -18.8], [1.2, DOOR, -18.4])
  .carve([-15.6, 0, -21.6], [15.6, CEILING, -18.8])
  .carve([9, 0, -22], [11.2, DOOR, -21.6]);
for (const x of [-13, -9, -5, 4]) {
  m.carve([x, 1, -22], [x + 1.8, 2.8, -21.6]);
}
// Au rez-de-chaussée de chaque aile : grande pièce, couloir, et deux pièces au nord
carveBoth([-25.6, 0, -7.4], [-7.4, CEILING, 3.6]);
carveBoth([-25.6, 0, -10.6], [-7.4, CEILING, -7.8]);
carveBoth([-25.6, 0, -21.6], [-16, CEILING, -11]);
carveBoth([-15.6, 0, -18.4], [-7.4, CEILING, -11]);
carveBoth([-7.4, 0, 1.3], [-7, DOOR, 3.3]);
carveBoth([-7.4, 0, -10.4], [-7, DOOR, -8]);
carveBoth([-22, 0, -7.8], [-19.6, DOOR, -7.4]);
carveBoth([-22, 0, -11], [-19.8, DOOR, -10.6]);
carveBoth([-12.6, 0, -11], [-10.4, DOOR, -10.6]);
carveBoth([-14, 0, -18.8], [-11.8, DOOR, -18.4]);
carveBoth([-16, 0, -21.6], [-15.6, DOOR, -20]);
carveBoth([-26, 0, -10.4], [-25.6, DOOR, -8]);
carveBoth([-18, 0, 3.6], [-15.6, DOOR, 4]);
// (à l'est, un peu plus loin du mur du passage secret)
m.carve([-23.4, 1, 3.6], [-21, 2.8, 4]).carve([20.4, 1, 3.6], [22.8, 2.8, 4]);
carveBoth([-12.4, 1, 3.6], [-10, 2.8, 4]);
// L'étage : couloir, deux chambres au sud, deux pièces au nord
carveBoth([-25.6, U, -12.6], [-7.4, LOFT, -9.8]);
carveBoth([-25.6, U, -9.4], [-16.6, LOFT, 3.6]);
carveBoth([-16.2, U, -9.4], [-7.4, LOFT, 3.6]);
carveBoth([-25.6, U, -21.6], [-19, LOFT, -13]);
carveBoth([-15.8, U, -21.6], [-7.4, LOFT, -13]);
carveBoth([-7.4, U, -12.4], [-7, DOOR_UP, -10]);
carveBoth([-22, U, -9.8], [-19.8, DOOR_UP, -9.4]);
carveBoth([-13, U, -9.8], [-10.8, DOOR_UP, -9.4]);
carveBoth([-16.6, U, -3], [-16.2, DOOR_UP, -0.8]);
carveBoth([-23.4, U, -13], [-21.2, DOOR_UP, -12.6]);
carveBoth([-13, U, -13], [-10.8, DOOR_UP, -12.6]);
carveBoth([-7.4, U, -17.6], [-7, DOOR_UP, -15.4]);
carveBoth([-13, U, 3.6], [-10.8, DOOR_UP, 4]);
// La salle aux horloges, au-dessus de celle du fusil
m.carve([-7, U, -21.6], [7, LOFT, -13.4]).carve(
  [-1.2, U, -13.4],
  [1.2, DOOR_UP, -13],
);
// Les escaliers de service, entre la cuisine (ou le bureau) et l'étage
carveBoth([-18.6, U, -20], [-16.2, LOFT, -12.6]);
for (const [a, b] of [
  [-18.6, -16.4],
  [16.4, 18.6],
] as const) {
  m.stairs("z+", "plank", [a, 0, -20], [b, U, -13]);
}
// Les deux balcons sur la cour : on en saute
fillBoth("plank", [-16, U - 0.3, 4], [-8, U, 6.4]);
fillBoth("plank", [-16, U, 6.1], [-8, U + 0.85, 6.4]);
// Les descentes : à la cuisine, et derrière la bibliothèque qui pivote
m.stairs("z-", "stone", [-25.6, L, -19.6], [-23.4, 0, -13.4])
  .fill("plank", [23, 0, -7.4], [23.4, CEILING, 3.6])
  .carve([23, 0, 1.6], [23.4, DOOR, 3.4])
  .stairs("z+", "stone", [23.4, L, -4.8], [25.6, 0, 1.4]);
// La cheminée qui pivote : de la salle du fusil au salon de musique
m.carve([-7.4, 0, -16.8], [-7, DOOR, -15]);
// Les meubles qui comptent : la longue table, le piano, les rayonnages, le bureau
m.fill("plank", [-21.5, 0, -3], [-11, 0.95, -0.8])
  .fill("plank", [-13.4, 0, -15.6], [-11, 1.3, -13.8])
  .fill("plank", [10, 0, -4.6], [14.6, 2.6, -3.8])
  .fill("plank", [10, 0, -0.6], [14.6, 2.6, 0.2])
  .fill("plank", [17.4, 0, -4.6], [21, 2.6, -3.8])
  .fill("plank", [20, 0, -17.6], [23.4, 0.95, -15.8])
  .fill("plank", [-22, 0, -17], [-20.2, 0.95, -13.4])
  .fill("wall", [8.4, L, -12.4], [12.6, L + 1, -10.8])
  .fill("wall", [18, L, -13.6], [20, L + 2.4, -11.6]);

// ---- la cour : fontaine à sec, voiture, haies, serre et cimetière
m.fill("stone", [-2.6, 0, 11.4], [2.6, 0.9, 16.6])
  .fill("stone", [-0.7, 0.9, 13.3], [0.7, 3, 14.7])
  .fill("crate", [-10.4, 0, 18.6], [-5.8, 1.4, 20.6])
  .fill("hay", [-13, 0, 9.6], [-7, 1.2, 10.8])
  .fill("hay", [6.4, 0, 9.6], [12.4, 1.2, 10.8])
  .fill("wall", [-28.4, 0, 9.4], [-17, 3, 20.6])
  .carve([-28.1, 0, 9.7], [-17.3, 2.8, 20.3])
  .carve([-17.3, 0, 13.6], [-17, 2.5, 16])
  .carve([-24, 0, 9.4], [-21.6, 2.5, 9.7])
  .fill("plank", [-28.1, 0, 9.7], [-24.6, 0.95, 11])
  .fill("plank", [-28.1, 0, 19], [-19.4, 0.95, 20.3]);
m.fill("stone", [18.8, 0, 12.6], [26.4, 3.2, 23.4])
  .carve([19.2, 0, 13], [26, 2.9, 23])
  .carve([18.8, 0, 20.4], [19.2, 2.5, 22.6])
  .stairs("z+", "stone", [19.2, L, 13], [21.8, 0, 19.6])
  .fill("stone", [21.8, 0, 13], [22.1, 1, 19.6])
  .fill("stone", [23.4, 0, 14.6], [25, 0.95, 18]);
for (const [x, z] of [
  ...([
    [14, 13],
    [16.4, 15.4],
    [13.6, 18],
    [16.2, 21],
    [28, 10],
  ] as const),
]) {
  m.fill("stone", [x - 0.6, 0, z - 0.2], [x + 0.6, 1.2, z + 0.2]);
}

const edge = (
  kind: NonNullable<Block["edge"]>,
  min: Point,
  max: Point,
): Block => ({ look: "sand", min, max, hidden: true, edge: kind });

// ---- les fenêtres : quatre au nord, le long du couloir, quatre sur la cour
const north = [-13, -9, -5, 4].map((x): PaneSpot => ({
  ...{ x: x + 0.9, y: 1.9, z: -21.8 },
  ...{ along: "x", wide: 1.8, high: 1.8, haunt: 1 },
}));
const south = [-22.2, -11.2, 11.2, 21.6].map((x): PaneSpot => ({
  ...{ x, y: 1.9, z: 3.8, along: "x", wide: 2.4, high: 1.8 },
}));

// ---- ce qui se casse
type Size = PropSpot["size"];
const one = (
  kind: PropSpot["kind"],
  size: Size,
  ...rest: [x: number, y: number, z: number, turn?: number]
): PropSpot => {
  const [x, y, z, turn] = rest;
  return { kind, x, y, z, size, turn };
};
const LAMP: Size = [0.26, 0.4, 0.26];
const BOTTLE: Size = [0.1, 0.34, 0.1];
const VASE: Size = [0.24, 0.42, 0.24];
const PLANT: Size = [0.6, 1.1, 0.6];
const [TALL, WIDE]: [Size, Size] = [
  [0.7, 0.9, 0.06],
  [0.9, 0.7, 0.06],
];
const props: readonly PropSpot[] = [
  // La salle à manger : deux chandeliers, des vases et du vin
  one("lamp", LAMP, -19.5, 1.15, -1.9),
  one("lamp", LAMP, -13, 1.15, -1.9),
  one("vase", VASE, -16.2, 1.16, -1.9),
  one("bottle", BOTTLE, -17.6, 1.12, -1.5),
  one("bottle", BOTTLE, -14.6, 1.12, -2.3),
  one("frame", WIDE, -16, 1.9, -7.35, Math.PI),
  // La cuisine, le salon de musique
  one("bottle", BOTTLE, -21.8, 1.12, -14),
  one("bottle", BOTTLE, -21.5, 1.12, -14.3),
  one("vase", VASE, -21, 1.16, -16.4),
  one("lamp", LAMP, -12.2, 1.5, -14.7),
  one("frame", TALL, -10, 1.9, -18.35, Math.PI),
  // La bibliothèque et le bureau
  one("lamp", LAMP, 12.3, 2.8, -4.2),
  one("vase", VASE, 13.6, 2.81, -0.2),
  one("vase", VASE, 18.4, 2.81, -4.2),
  one("lamp", LAMP, 20.6, 1.15, -16.8),
  one("bottle", BOTTLE, 22.6, 1.12, -16.3),
  one("frame", TALL, 21.8, 1.9, -21.55, Math.PI),
  // Le hall et la salle du fusil : les portraits de famille
  one("frame", TALL, -4, 1.9, -12.95, Math.PI),
  one("frame", TALL, 4, 1.9, -12.95, Math.PI),
  one("frame", WIDE, -3.4, U + 1.8, -12.95, Math.PI),
  one("frame", WIDE, 3.4, U + 1.8, -12.95, Math.PI),
  one("frame", TALL, 4, 1.9, -18.35, Math.PI),
  one("frame", TALL, -4, 1.9, -18.35, Math.PI),
  one("plant", PLANT, -3.9, 0.55, 3),
  one("plant", PLANT, 3.9, 0.55, 3),
  // Les couloirs et l'étage
  one("frame", WIDE, 7, 1.9, -18.85, 0),
  one("frame", WIDE, -7, 1.9, -18.85, 0),
  one("frame", TALL, -17, U + 1.8, -9.85, 0),
  one("frame", TALL, 17, U + 1.8, -9.85, 0),
  one("frame", TALL, -5, U + 1.8, -21.55, Math.PI),
  one("frame", TALL, 5, U + 1.8, -21.55, Math.PI),
  one("plant", PLANT, -25, U + 0.55, 3),
  one("plant", PLANT, 25, U + 0.55, 3),
  // Le labo : des flacons partout
  ...[8.8, 9.3, 9.8, 11.2, 12.1].map((x) =>
    one("bottle", BOTTLE, x, L + 1.17, -11.6),
  ),
  one("lamp", LAMP, 10.5, L + 1.2, -11.4),
  one("screen", [0.6, 0.55, 0.55], 19, L + 2.68, -12.6),
  // La serre
  one("plant", PLANT, -27.6, 1.5, 10.4),
  one("plant", PLANT, -26.2, 1.5, 10.4),
  one("plant", PLANT, -26.8, 1.5, 19.6),
  one("plant", PLANT, -24.4, 1.5, 19.6),
  one("vase", VASE, -22.4, 1.16, 19.5),
  one("plant", PLANT, -20.4, 1.5, 19.6),
  // La crypte
  one("lamp", LAMP, 24.2, 1.15, 15.4),
  one("vase", VASE, 24.2, 1.16, 17.4),
];

const at = (x: number, y: number, z: number) => ({ x, y, z });

/** La Villa Sépulcre : un manoir et sa cour, un labo dessous, une nuit d'orage */
export const MANOR: Room = {
  id: "manor",
  climb: 0.4,
  // (des balcons et de la galerie, on saute)
  leap: 4.2,
  spawn: facing(-29, 0, 23.4),
  areas: [
    // Le hall, la serre, le labo
    { x: 0, y: 0, z: -2.4 },
    { x: -22.7, y: 0, z: 15.1 },
    { x: 20.4, y: L, z: -8.8 },
  ],
  spawns: [
    facing(-29, 0, 23.4),
    facing(24, 0, 6.6),
    facing(-24, U, 1.5),
    facing(24, U, 1.5),
    facing(-22, U, -20),
    facing(22, U, -20),
    facing(-4, U, -19),
    facing(-16, L, -9),
    facing(8, L, -15.6),
    facing(-12, 0, -24.6),
    facing(24.4, 0, -12.4),
    facing(28.2, 0, 20),
  ],
  pickups: [
    // Le fusil au mur, à l'écart du passage : on ne le décroche pas par mégarde
    { x: 6.2, y: 0, z: -16, gives: PAIR },
    // La salle à manger, la bibliothèque, deux chambres
    { x: -16, y: 0, z: 1.4, gives: BOW },
    { x: 12, y: 0, z: -2.2, gives: SLING },
    { x: -23.6, y: U, z: -4, gives: PAIR },
    { x: 13.6, y: U, z: -19.6, gives: PAIR },
    // Le labo, la crypte, la serre, la cour
    { x: 13.6, y: L, z: -7, gives: BOW },
    { x: 24.6, y: 0, z: 21.4, gives: SLING },
    { x: -26, y: 0, z: 12.2, gives: PAIR },
    { x: 0, y: 0, z: 21, gives: BOW },
  ],
  kits: [
    { x: -19.4, y: 0, z: -12.4, gives: "health" },
    { x: 12, y: U, z: 1.6, gives: "health" },
    { x: -12, y: U, z: -20, gives: "armor" },
    { x: 24, y: L, z: -15.6, gives: "armor" },
    { x: 0, y: 0, z: 8.4, gives: "health" },
    { x: -24, y: 0, z: -25, gives: "health" },
    { x: 14, y: 0, z: -20.2, gives: "health" },
  ],
  thunder: true,
  hordes: [
    {
      from: 1,
      line: "Ils sortent des tombes",
      spots: [
        ...[at(14, 0, 14.2), at(16.4, 0, 16.6), at(13.6, 0, 19.2)],
        ...[at(16.2, 0, 22.2), at(28, 0, 11.2)],
      ],
    },
    {
      from: 3,
      line: "Ils arrivent par le jardin",
      spots: [-12.1, -8.1, -4.1, 4.9].map((x) => at(x, 0, -24.6)),
    },
    {
      from: 5,
      line: "Le labo s'est ouvert",
      spots: [at(8, L, -15.6), at(24, L, -14), at(20.4, L, -8.8)],
    },
  ],
  trap: {
    pickup: 0,
    ...{ min: [-7, 0, -18.4], max: [7, CEILING, -13.4] },
    gates: [-13.2, -18.6].map((z) => ({
      ...{ x: 0, y: 0, z, along: "x", wide: 2.4, high: DOOR },
      ...{ hinge: 1, into: 1 },
    })),
    // Au mur du fond, à côté de la porte du couloir : on la voit du hall
    pulley: { x: 1.9, y: 1.5, z: -18.35 },
    out: { x: -9.2, y: 0, z: -15.9 },
  },
  doors: [
    // La cheminée, entre la salle du fusil et le salon de musique
    {
      ...{ x: -7.2, y: 0, z: -15.9, along: "z", wide: 1.8, high: DOOR },
      ...{ hinge: -1, into: -1, secret: "hearth" },
    },
    // La bibliothèque, devant l'escalier du labo
    {
      ...{ x: 23.2, y: 0, z: 2.5, along: "z", wide: 1.8, high: DOOR },
      ...{ hinge: 1, into: -1, secret: "shelf" },
    },
  ],
  panes: [...north, ...south],
  props,
  targets: [],
  blocks: [
    ...m.blocks,
    edge("fence", [-31, -4.4, -28], [31, 16, -27]),
    edge("fence", [-31, -4.4, 25], [31, 16, 26]),
    edge("fence", [-31, -4.4, -27], [-30, 16, 25]),
    edge("fence", [30, -4.4, -27], [31, 16, 25]),
    ...(
      [
        [-110, -90, 110, -28],
        [-110, 26, 110, 90],
        [-110, -28, -31, 26],
        [31, -28, 110, 26],
      ] as const
    ).map(([x0, z0, x1, z1]) => edge("beyond", [x0, -5.4, z0], [x1, 0, z1])),
  ],
};
