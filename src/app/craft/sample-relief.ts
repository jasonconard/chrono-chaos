import {
  type Blueprint,
  ERAS,
  type Era,
  type House,
  type Mound,
  type Place,
  type Pool,
  type Ramp,
  type Rect,
  type Thing,
} from "./blueprint";
import { housed } from "./house-list";
import { packed } from "./mask";
import { type Shape, isUpper, reliefOf } from "./relief";
import { footing } from "./reshape";

/** Le côté du terrain (cases) */
const SIZE = 64;

const mounds: readonly Mound[] = [
  // Le grand plateau : une salle, un bâtiment, et des falaises
  { x: 36, z: 5, w: 24, d: 18, high: 3.8 },
  // Une marche de 2 m contre lui, au nord-ouest
  { x: 30, z: 5, w: 6, d: 8, high: 2 },
  // Des collines, dont une nette au milieu
  { x: 10, z: 10, w: 7, d: 6, high: 3 },
  { x: 20, z: 14, w: 5, d: 5, high: 1 },
  { x: 7, z: 46, w: 6, d: 7, high: 2 },
  { x: 12, z: 52, w: 5, d: 5, high: 3.8 },
  { x: 50, z: 52, w: 8, d: 7, high: 2 },
  { x: 53, z: 54, w: 4, d: 4, high: 3 },
  // La fosse
  { x: 20, z: 42, w: 11, d: 9, high: -3 },
];
const ramps: readonly Ramp[] = [
  { x: 27, z: 15, w: 9, d: 4, to: "e" },
  { x: 24, z: 35, w: 3, d: 7, to: "s" },
  { x: 24, z: 6, w: 6, d: 3, to: "e" },
  { x: 45, z: 54, w: 5, d: 3, to: "e" },
  { x: 50, z: 55, w: 3, d: 2, to: "e" },
];
const pools: readonly Pool[] = [
  { x: 40, z: 33, w: 13, d: 12, deep: true },
  // Le ruisseau, qui passe au pied de la rampe et tombe dans le lac
  { x: 3, z: 28, w: 40, d: 2 },
  { x: 43, z: 28, w: 2, d: 5 },
];

const every = (value: (i: number, j: number) => number): string =>
  packed(
    Uint8Array.from({ length: SIZE * SIZE }, (_, k) =>
      value(k % SIZE, Math.floor(k / SIZE)),
    ),
  );
/** De combien le milieu de cette case est hors de ce rectangle ; négatif dedans (m) */
const beyond = ({ x, z, w, d }: Rect, i: number, j: number): number => {
  const [a, b] = [
    Math.max(x - i - 0.5, i + 0.5 - x - w),
    Math.max(z - j - 0.5, j + 0.5 - z - d),
  ];
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) || Math.max(a, b);
};
const [plateau, , hill, bump, dune, peak, , , pit] = mounds;
const [lake, stream] = pools;

/** Le pinceau, passé sur le bord des collines, au sud du plateau et sur la rive du lac */
const soft = every((i, j) => {
  const near = (one: Rect, reach: number) =>
    Math.abs(beyond(one, i, j)) < reach;
  const slope = near(plateau!, 4) && j > 20 && i > 47 && i < 57;
  const shore = near(lake!, 2.4) && i > 45;
  const hills = near(hill!, 3.6) || near(bump!, 2.4) || near(dune!, 3);
  const foot = near(peak!, 1) && i > 15;
  const dip = near(pit!, 1.6) && i > 28;
  return slope || shore || hills || foot || dip ? 1 : 0;
});
const shape: Shape = {
  ground: { x: 0, z: 0, w: SIZE, d: SIZE },
  ...{ mounds, ramps, soft, pools },
};
const relief = reliefOf(shape);

const paintOf = (era: Era) => 1 + ERAS.indexOf(era);
/** Un chemin de sable, une plage, une place dallée, un sommet enneigé, le fond rouge de la fosse */
const paint = every((i, j) => {
  if (beyond(hill!, i, j) < 0.4 || beyond(peak!, i, j) < 0) {
    return paintOf("castle");
  }
  if (beyond(pit!, i, j) < 2) {
    return paintOf("planet");
  }
  if (beyond({ x: 27, z: 14, w: 9, d: 6 }, i, j) < 1.2) {
    return paintOf("town");
  }
  if (beyond({ x: 38, z: 8, w: 8, d: 13 }, i, j) < 0) {
    return paintOf("tower");
  }
  if (beyond(lake!, i, j) < 2.6 || beyond(stream!, i, j) < 1.1) {
    return paintOf("town");
  }
  const path = 24.5 + 1.5 * Math.sin(i / 6);
  return Math.abs(j - path) < 1.4 && i > 4
    ? paintOf("town")
    : beyond({ x: 34, z: 52, w: 9, d: 9 }, i, j) < 0
      ? paintOf("alley")
      : 0;
});

/** Des herbes en grandes taches, un peu trouées */
const grass = every((i, j) => {
  const patch = Math.sin(i / 5 + 1) + Math.sin(j / 4.3) + Math.sin((i + j) / 7);
  return patch > 0.35 || beyond(dune!, i, j) < 3.5 ? 1 : 0;
});

/** Les pieds sur le terrain, un peu enfoncés en pente */
const stand = (piece: string, x: number, z: number, turn = 0): Thing => {
  const level = isUpper(relief, Math.floor(x), Math.floor(z)) ? 1 : undefined;
  const thing = { piece, x, z, ...(turn && { turn }), ...(level && { level }) };
  const y =
    Math.round(100 * (footing(relief, thing) - (level ? 3.8 : 0))) / 100;
  return y === 0 ? thing : { ...thing, y };
};
/** Un point de jeu, à l'étage du terrain */
const at = (x: number, z: number): Place =>
  isUpper(relief, Math.floor(x), Math.floor(z)) ? { x, z, level: 1 } : { x, z };

const barber: House = { id: "barber", x: 38, z: 8, level: 1 };
const crate = stand("tonneau", 56, 19);

/**
 * Carte d'essai du terrain sculpté : collines au pinceau, plateau à falaises avec une salle
 * et un bâtiment, fosse, lac et ruisseau, sols peints, herbes et clôtures.
 */
export const VALLONS: Blueprint = {
  ...{ version: 1, name: "Les Vallons", ...shape },
  ...{ paint, grass },
  fences: [
    // Le long de la falaise, à travers la colline, et autour du pré
    { x: 44, z: 23, along: "x", long: 3 },
    { x: 4, z: 13, along: "x", long: 11 },
    { x: 18, z: 4, along: "z", long: 9 },
    { x: 32, z: 47, along: "z", long: 11 },
    { x: 32, z: 58, along: "x", long: 13 },
  ],
  halls: [
    // Au ras de la falaise, à l'est
    {
      ...{ x: 51, z: 8, w: 9, d: 7, level: 1, dress: "saloon", front: "s" },
      walls: {
        s: [
          { at: 1, kind: "window" },
          { at: 4, kind: "swing" },
        ],
        w: [{ at: 3, kind: "door" }],
        n: [{ at: 3, kind: "window" }],
      },
    },
    // Adossée à elle, au sud
    {
      ...{ x: 38, z: 23, w: 6, d: 4, dress: "saloon", front: "s" },
      walls: { s: [{ at: 2, kind: "door" }], w: [{ at: 2, kind: "window" }] },
    },
  ],
  houses: [barber],
  things: [
    ...housed(barber).things,
    { piece: "comptoir", x: 56, z: 9.6, level: 1 },
    { piece: "table-jeu", x: 53, z: 12.4, level: 1 },
    { piece: "lustre-roue", x: 55, z: 11.5, y: 2.35, level: 1 },
    { ...crate },
    { piece: "bouteille", x: 56, z: 19, y: 0.96, level: 1 },
    ...[stand("tonneau", 57, 19.6), stand("charrette-foin", 47.5, 19)],
    ...[stand("puits", 34.5, 26), stand("abreuvoir", 12, 32, 90)],
    ...[stand("tonneau", 28, 44), stand("tonneau", 27.1, 43.4)],
    ...[stand("croix-pierre", 13.5, 13), stand("pierre", 21.5, 46, 30)],
    ...[stand("cactus", 25.5, 48.2), stand("diligence", 38.5, 56)],
    ...[stand("tronc", 9, 49), stand("pierre", 55, 56), stand("ane", 7, 36)],
    ...[stand("fagot", 32, 7.5), stand("touffe-seche", 30, 24)],
    // Des lampes : au fond de la fosse, et sur le plateau
    { piece: "bougie", x: 28, z: 44, y: -2.04, scale: 2 },
    { piece: "bougie", x: 57, z: 19.6, y: 0.96, level: 1, scale: 2 },
  ],
  spawns: [
    ...[at(33, 25), at(60, 30), at(58, 7), at(4, 4), at(5, 41), at(40, 48)],
    ...[at(25, 47), at(61, 61), at(14, 61), at(44, 11)],
  ],
  arms: [
    { ...at(56, 12.5), slot: 2 },
    { ...at(25.5, 49), slot: 3 },
    { ...at(13, 11.5), slot: 4 },
    { ...at(55, 57), slot: 5 },
    { ...at(9, 48.5), slot: 2 },
    { ...at(41, 20), slot: 3 },
    { ...at(58, 40), slot: 4 },
    { ...at(21, 8), slot: 5 },
  ],
  kits: [
    { ...at(32, 9), gives: "armor" },
    { ...at(22, 44), gives: "health" },
    { ...at(36, 40), gives: "health" },
    { ...at(58, 21), gives: "armor" },
    { ...at(6, 58), gives: "health" },
    { ...at(46, 60), gives: "armor" },
  ],
  mood: { hour: "day", horizon: "manor" },
};
