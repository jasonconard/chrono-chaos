import { Masonry } from "../../src/app/sim/masonry";
import type { Block } from "../../src/app/sim/room";

/** Ébauche du manoir : les volumes du plan, avant de bâtir la vraie carte */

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
carveBoth([-23.4, 1, 3.6], [-21, 2.8, 4]);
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

const fence = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "rock", min, max, hidden: true, edge: "fence" },
});
export const BLOCKS: readonly Block[] = [
  ...m.blocks,
  fence([-31, -4.4, -28], [31, 16, -27]),
  fence([-31, -4.4, 25], [31, 16, 26]),
  fence([-31, -4.4, -27], [-30, 16, 25]),
  fence([30, -4.4, -27], [31, 16, 25]),
];

/** A : le hall, où attend le sablier ; B : la serre ; C : le labo */
export const AREAS = [
  { x: 0, y: 0, z: -2.4 },
  { x: -22.7, y: 0, z: 15.1 },
  { x: 20.4, y: L, z: -8.8 },
] as const;

type Place = Point;
export const SPAWNS: readonly Place[] = [
  ...([
    [-29, 0, 23.4],
    [28, 0, 6.6],
    [-24, U, 1.5],
    [24, U, 1.5],
    [-22, U, -20],
    [22, U, -20],
    [0, U, -19],
    [-16, L, -9],
    [8, L, -15.6],
    [-12, 0, -24.6],
    [24.4, 0, -12.4],
    [13.4, 0, 23.8],
  ] as const),
];
export const WEAPONS: readonly Place[] = [
  ...([
    [0, 0, -17.2],
    [-16, 0, 1.4],
    [12, 0, -2.2],
    [-23.6, U, -4],
    [13.6, U, -19.6],
    [13.6, L, -7],
    [24.6, 0, 21.4],
    [-26, 0, 12.2],
    [0, 0, 21],
  ] as const),
];
export const KITS: readonly Place[] = [
  ...([
    [-19.4, 0, -12.4],
    [12, U, 1.6],
    [-12, U, -20],
    [24, L, -15.6],
    [0, 0, 8.4],
    [-24, 0, -25],
    [14, 0, -20.2],
  ] as const),
];
