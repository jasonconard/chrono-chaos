import { Masonry } from "./masonry";
import { Block, Room, facing } from "./room";
import { type PropKind, type PropSpot } from "./props";
import { BOW, PAIR, SLING } from "./weapon";

/** Les trois sols : cachots, cour, chemin de ronde (m) */
export const LEVELS = { deep: -3.6, yard: 0, high: 3.8 } as const;
const { deep: D, high: U } = LEVELS;
/** Dessous de la cour, et dessous du plancher de l'étage */
const VAULT = -0.4;
const CEILING = 3.4;
/** Un garde-corps : on s'y accroupit, on peut sauter par-dessus */
const RAIL = 0.85;
/** Hauteur des passages, en bas et à l'étage */
const DOOR = 2.8;
const DOOR_UP = 6.2;
/** Le toit de la chapelle : hauteur du faîte, et pente (assez douce pour y marcher) */
const RIDGE = 7.5;
const PITCH = 1.9 / 3.5;

/** Le contour : voir `Block.edge` */
const edge = (
  kind: NonNullable<Block["edge"]>,
  min: Block["min"],
  max: Block["max"],
): Block => ({ look: "stone", min, max, hidden: true, edge: kind });

const m = new Masonry();

// ---- le rocher, et les cachots creusés dedans
m.fill("stone", [-22, -4.1, -17], [22, 0, 17]);
// Le couloir, la cave sous la grande salle et la salle des supplices ridicules
m.carve([-13, D, -1.2], [8, VAULT, 1.2])
  .carve([-13, D, -2.15], [-10.5, VAULT, 1.2])
  .carve([-6, D, -8.4], [6, VAULT, -1.6])
  .carve([-4.8, D, -1.6], [-3, -1, -1.2])
  .carve([2.6, D, -1.6], [4.4, -1, -1.2])
  .carve([-6, D, 1.6], [4, VAULT, 7.6])
  .carve([-5, D, 1.2], [-3.2, -1, 1.6])
  .carve([1.4, D, 1.2], [3.2, -1, 1.6]);
// Trois escaliers : sous la grande salle, dans la cour et à la cuisine
m.carve([-8.6, D, -8.4], [-6, VAULT, -6.2])
  .stairs("z-", "stone", [-8.6, D, -13.8], [-7, 0, -8.4])
  .stairs("z+", "stone", [6.2, D, 1.2], [8, 0, 6.6])
  .stairs("x-", "stone", [-18, D, -2.15], [-13, 0, -0.35]);
// Tonneaux de la cave, piliers, chevalet et cage
m.fill("plank", [-5.9, D, -8.3], [-2.4, D + 1.1, -7.3])
  .fill("stone", [-0.4, D, -5.4], [0.4, VAULT, -4.6])
  .fill("crate", [4.6, D, -8.3], [5.9, D + 1.2, -7])
  .raised([-2, D, 3.8], [0.2, D + 0.95, 4.8], D + 0.75)
  .fill("crate", [-5.9, D, 6.5], [-4.9, D + 1, 7.5])
  .fill("crate", [2.7, D, 6.3], [3.9, D + 1.2, 7.5])
  // (le squelette assis)
  .bars([1.1, D, -8.4], [2.15, D + 1, -7.75]);
// Deux râteliers de tonnelets, bas, en quinconce : on tire par-dessus, on s'abrite derrière
m.fill("plank", [-4.4, D, -5.3], [-2, D + 1.05, -4.7]).fill(
  "plank",
  [2, D, -3.9],
  [4.4, D + 1.05, -3.3],
);

// ---- les remparts et leur chemin de ronde
m.fill("stone", [-22, 0, -17], [-19.4, U, 17])
  .fill("stone", [19.4, 0, -17], [22, U, 17])
  .fill("stone", [-19.4, 0, 14.4], [19.4, U, 17])
  .fill("stone", [-19.4, 0, -17], [-9, U, -14.4])
  .fill("stone", [9, 0, -17], [19.4, U, -14.4]);
m.fill("stone", [-22, U, -16.6], [-21.6, U + RAIL, 16.6])
  .fill("stone", [21.6, U, -16.6], [22, U + RAIL, 16.6])
  .fill("stone", [-22, U, 16.6], [22, U + RAIL, 17])
  .fill("stone", [-22, U, -17], [-9, U + RAIL, -16.6])
  .fill("stone", [9, U, -17], [22, U + RAIL, -16.6]);
// Deux escaliers de pierre, contre les murs
m.fill("stone", [-12.8, 0, 12.8], [-11.2, U, 14.4])
  .stairs("x-", "stone", [-11.2, 0, 12.8], [-5.6, U, 14.4])
  .fill("stone", [17.2, 0, -14.4], [18.8, U, -12.9])
  .stairs("x+", "stone", [11.6, 0, -14.4], [17.2, U, -12.9]);

// ---- la grande salle, haute de deux étages, et sa galerie
m.fill("stone", [-9, 0, -17], [9, 8.4, -5])
  .carve([-8.6, 0, -16.6], [8.6, 8, -5.4])
  .carve([-1.6, 0, -5.4], [1.6, 3.2, -5])
  .carve([-9, 0, -7.9], [-8.6, DOOR, -6])
  .carve([8.6, 0, -7.9], [9, DOOR, -6])
  .carve([-9, U, -16.4], [-8.6, DOOR_UP, -14.6])
  .carve([8.6, U, -16.4], [9, DOOR_UP, -14.6])
  .carve([-1.1, U, -5.4], [1.1, DOOR_UP, -5]);
m.fill("plank", [-8.6, CEILING, -16.6], [8.6, U, -5.4])
  .carve([-5.6, CEILING, -14.2], [5.6, U, -7.4])
  .bars([-5.7, U, -14.2], [-5.6, U + RAIL, -7.4])
  .bars([5.6, U, -14.2], [5.7, U + RAIL, -7.4])
  .bars([-5.7, U, -14.3], [3.9, U + RAIL, -14.2])
  .bars([-5.7, U, -7.4], [5.7, U + RAIL, -7.3])
  .stairs("z-", "stone", [4, 0, -14.2], [5.6, U, -8.4]);
// Le balcon du roi, au-dessus de la porte
m.fill("stone", [-3, CEILING, -5], [3, U, -3.4])
  .fill("stone", [-3, U, -3.5], [3, U + RAIL, -3.4])
  .fill("stone", [-3, U, -5], [-2.9, U + RAIL, -3.5])
  .fill("stone", [2.9, U, -5], [3, U + RAIL, -3.5]);
// Les piliers de la galerie, et deux armures de part et d'autre du trône
for (const z of [-14, -10.8, -7.6]) {
  m.fill("stone", [-5.95, 0, z - 0.18], [-5.6, CEILING, z + 0.18]);
  m.fill("stone", [5.6, 0, z - 0.18], [5.95, CEILING, z + 0.18]);
}
m.fill("stone", [-2.95, 0, -13.7], [-2.4, 1.9, -13.15]).fill(
  "stone",
  [2.4, 0, -13.7],
  [2.95, 1.9, -13.15],
);
// L'estrade et le trône, la table du banquet, et l'escalier de la cave
m.fill("stone", [-2, 0, -14], [2, 0.35, -12.2])
  .fill("plank", [-0.7, 0.35, -14], [0.7, 2.3, -13.3])
  .raised([-4.6, 0, -11.6], [-3.6, 0.95, -8.8], 0.7)
  .fill("stone", [-7, 0, -13.8], [-6.85, RAIL, -8.4])
  .fill("stone", [-8.6, 0, -8.4], [-6.85, RAIL, -8.25]);

// ---- la cuisine, avec sa terrasse au niveau du chemin de ronde
m.fill("rock", [-19.4, 0, -9], [-11.5, U, 0])
  .carve([-19.05, 0, -8.65], [-11.85, CEILING, -0.35])
  .carve([-11.85, 0, -5.7], [-11.5, DOOR, -3.5])
  .carve([-11.85, 1.15, -8.1], [-11.5, 2.35, -6.7])
  .carve([-15.2, 0, -9], [-13, DOOR, -8.65])
  .fill("stone", [-19.05, 0, -7.2], [-18.1, 1.3, -4.6])
  .raised([-16.4, 0, -6.4], [-14.2, 0.95, -5.3], 0.85)
  .fill("stone", [-18, 0, -2.3], [-12.9, RAIL, -2.15])
  .fill("stone", [-13, 0, -2.15], [-12.9, RAIL, -0.35])
  .fill("rock", [-11.75, U, -9], [-11.5, U + RAIL, 0])
  .fill("rock", [-19.4, U, -9], [-11.75, U + RAIL, -8.75])
  .fill("crate", [-15.4, U, -5.6], [-14.2, U + 1.2, -4.4])
  .fill("stone", [-18.8, U, -7], [-17.6, 6.6, -5.6]);
m.fill("plank", [-19.4, CEILING, 0], [-17.6, U, 1.6]).stairs(
  ...(["x-", "plank"] as const),
  [-17.6, 0, 0],
  [-11.9, U, 1.6],
);

// ---- la chapelle
m.fill("stone", [12.4, 0, -10], [19.4, 5.6, 0])
  .carve([12.75, 0, -9.65], [19.05, 5.2, -0.35])
  .carve([12.4, 0, -6], [12.75, DOOR, -3.8])
  .carve([14.6, 0, -0.35], [16.8, DOOR, 0])
  .carve([13.4, 0, -10], [15.6, DOOR, -9.65])
  .fill("stone", [18, 0, -5.9], [18.8, 1.1, -3.9])
  .raised([16.6, 0, -8.8], [17, 0.95, -6.6], 0.42)
  .raised([16.6, 0, -3.2], [17, 0.95, -1.2], 0.42)
  .raised([14.8, 0, -3.2], [15.2, 0.95, -1.9], 0.42)
  .raised([14.8, 0, -8], [15.2, 0.95, -6.6], 0.42);
// Son toit, où l'on saute depuis les tonneaux du rempart est ; le clocher sert d'abri
m.stairs("x+", "stone", [12.4, 5.6, -8], [15.9, RIDGE, 0])
  .stairs("x-", "stone", [15.9, 5.6, -8], [19.4, RIDGE, 0])
  .stairs("x+", "stone", [12.4, 5.6, -10], [15.2, 5.6 + 2.8 * PITCH, -8])
  .stairs("x-", "stone", [16.6, 5.6, -10], [19.4, 5.6 + 2.8 * PITCH, -8])
  .fill("stone", [15.2, 5.6, -10], [16.6, 10, -8]);

// ---- l'écurie, ouverte sur la cour ; son toit de chaume touche le rempart
m.fill("plank", [-19.4, 0, 5], [-12.4, 3.2, 5.35])
  .fill("plank", [-19.4, 0, 10.65], [-12.4, 3.2, 11])
  .carve([-16.2, 0, 10.65], [-14, DOOR, 11])
  .carve([-16.8, 1.15, 5], [-14.8, 2.35, 5.35])
  // (la petite porte de la stalle du nord : l'arme n'est plus dans un cul-de-sac)
  .carve([-19.05, 0, 5], [-17.45, 2.6, 5.35])
  .fill("hay", [-19.4, 3.2, 5], [-12.2, 3.6, 11])
  .fill("plank", [-19.4, 0, 7.8], [-16.4, 1.3, 8.05])
  .fill("hay", [-19.3, 0, 9.5], [-17.9, 1.1, 10.65])
  .fill("hay", [-14, 0, 5.35], [-12.6, 1.1, 6.5])
  .fill("plank", [-13.3, 0, 9.6], [-12.75, 0.42, 10.5])
  .fill("plank", [-12.7, 0, 7.8], [-12.4, 3.2, 8.1]);

// ---- la tour du sorcier : la bibliothèque, et le laboratoire à l'étage
m.fill("stone", [12, 0, 5], [19.4, 7.4, 12])
  .carve([12.35, 0, 5.35], [19.05, CEILING, 11.65])
  .carve([12.35, U, 5.35], [19.05, 7, 11.65])
  .carve([12, 0, 7.4], [12.35, DOOR, 9.6])
  .carve([16.4, 0, 5], [18.6, DOOR, 5.35])
  .carve([19.05, U, 6], [19.4, DOOR_UP, 7.9])
  .carve([12, 4.8, 7.6], [12.35, 6, 9.2])
  .carve([14, 4.8, 5], [15.6, 6, 5.35])
  .carve([13.4, CEILING, 10.05], [18.6, U, 11.65])
  .stairs("x-", "plank", [13.4, 0, 10.05], [18.6, U, 11.65])
  .bars([13.4, U, 9.95], [18.7, U + RAIL, 10.05])
  .bars([18.6, U, 10.05], [18.7, U + RAIL, 11.65])
  .fill("plank", [14.6, 0, 6.9], [15, 2.4, 8.5])
  .raised([17, 0, 7.6], [18.2, 0.95, 8.4], 0.85)
  .fill("stone", [15.2, U, 7.3], [16.2, U + 0.9, 8.3])
  .fill("plank", [12.35, U, 5.35], [13.2, U + 2, 6.4])
  // (la longue-vue)
  .bars([12.65, U, 8], [13.4, U + 1.2, 8.8]);

// ---- le châtelet : la herse est baissée, le treuil est au-dessus
m.fill("stone", [-4, 0, 11], [4, 7.2, 17])
  .carve([-2, 0, 11], [2, 3, 16.2])
  .carve([-3.6, U, 11.4], [3.6, 6.8, 16.6])
  .carve([-4, U, 14.7], [-3.6, DOOR_UP, 16.5])
  .carve([3.6, U, 14.7], [4, DOOR_UP, 16.5])
  .carve([-1.2, U + RAIL, 11], [1.2, 6, 11.4])
  .fill("plank", [-0.8, U, 13.4], [0.8, U + 1, 14.4])
  .fill("crate", [-1.9, 0, 14.6], [-0.7, 1.2, 15.8]);

// ---- la cour : garde-corps de l'escalier, fontaine, catapulte, étal et pilori
m.fill("stone", [6.05, 0, 1.05], [6.2, RAIL, 6.6])
  .fill("stone", [8, 0, 1.05], [8.15, RAIL, 6.6])
  .fill("stone", [6.2, 0, 1.05], [8, RAIL, 1.2])
  .fill("stone", [-1.3, 0, 2.2], [1.3, 0.8, 4.8])
  .fill("stone", [-0.45, 0.8, 3.05], [0.45, 3, 3.95])
  .bars([-8.6, 0, 3], [-6.2, 1.5, 6])
  .bars([-8.4, 1.5, 4.7], [-6.4, 2.5, 5.7])
  .raised([2.6, 0, 8.4], [5.2, 1.05, 9.4], 0.5)
  .fill("plank", [9.4, 0, -3.2], [10.8, 0.6, -1.8])
  .fill("plank", [9.7, 0.6, -2.6], [10.5, 2, -2.4])
  .fill("crate", [-6.2, 0, -2.6], [-5, 1.2, -1.4])
  .fill("crate", [-7.4, 0, -2.6], [-6.2, 1.2, -1.4])
  .fill("crate", [-6.8, 1.2, -2.6], [-5.6, 2.4, -1.4])
  .fill("crate", [9.6, 0, 9.6], [10.8, 1.2, 10.8])
  .fill("crate", [-10.4, 0, 9.4], [-9.4, 1, 10.4])
  .fill("crate", [-18.6, 0, -14.3], [-17.4, 1.2, -13.1])
  .fill("crate", [10.4, 0, -11.2], [11.4, 1, -10.2])
  .fill("crate", [7.8, 0, 13.2], [9, 1.2, 14.4])
  .fill("crate", [20, U, -6], [21.2, U + 1.2, -4.8])
  .fill("crate", [-21.2, U, 7], [-20, U + 1.2, 8.2])
  .fill("crate", [9, U, 15.4], [10.2, U + 1.2, 16.6]);

/** Un objet posé dans un coin, dessiné par design/castle/things.py */
const stand = (min: Block["min"], max: Block["max"]) =>
  m.fill("plank", min, max);
// Les buffets de la grande salle ; dans la cour, le garde de neige, les bûches, le
// fumier et un tonneau ; le cheval dans sa stalle ; le globe sous l'escalier
stand([-7.85, 0, -16.6], [-6.15, 1.9, -16.09]);
stand([6.15, 0, -16.6], [7.85, 1.9, -16.09]);
stand([-19.15, 0, -10.25], [-18.35, 1.5, -9.45]);
stand([-16.8, 0, -14.4], [-14.8, 0.82, -13.87]);
stand([-19.1, 0, 12.95], [-17.85, 0.42, 14.05]);
stand([18.63, 0, -10.97], [19.27, 0.86, -10.33]);
stand([-18.55, 0, 8.42], [-17.1, 1.32, 8.98]);
stand([12.55, 0, 10.6], [13.15, 1.05, 11.2]);
// Aux coins des remparts : marmite d'huile, sentinelle de paille, tonneau de lances
stand([-21.5, U, 15.8], [-20.8, U + 0.75, 16.5]);
stand([20.9, U, -16.35], [21.4, U + 1.75, -15.85]);
stand([20.9, U, 15.9], [21.5, U + 0.72, 16.5]);

const BOTTLE = [0.1, 0.34, 0.1] as const;
const JUG = [0.24, 0.32, 0.24] as const;
const MELON = [0.3, 0.28, 0.3] as const;
const VASE = [0.2, 0.42, 0.2] as const;

/** Des objets posés : la hauteur de ce qui les porte, puis leurs places (x, z) */
const set = (
  kind: PropKind,
  size: PropSpot["size"],
  top: number,
  at: readonly (readonly [x: number, z: number])[],
): PropSpot[] =>
  at.map(([x, z], i) => ({
    ...{ kind, size, x, y: top + size[1] / 2, z, turn: i * 0.9 },
  }));

/** Ce qui se casse à Froidecuisse : cruches, bouteilles, courges et vases */
const props: PropSpot[] = [
  // La grande salle : le banquet, les buffets, les coins de la galerie
  ...set("jug", JUG, 0.95, [
    [-4.1, -11.35],
    [-4.1, -9.05],
  ]),
  ...set("bottle", BOTTLE, 0.95, [
    [-4.35, -10.75],
    [-3.85, -9.65],
  ]),
  ...set("vase", VASE, 1.9, [
    [-7.45, -16.36],
    [6.55, -16.36],
  ]),
  ...set("jug", JUG, 1.9, [
    [-6.6, -16.36],
    [7.4, -16.36],
  ]),
  ...set("vase", VASE, U, [
    [-8.35, -16.35],
    [8.35, -16.35],
    [8.35, -5.65],
  ]),
  // La cuisine et sa terrasse
  ...set("melon", MELON, 0.95, [[-15.9, -6.1]]),
  ...set("bottle", BOTTLE, 0.95, [
    [-14.45, -5.55],
    [-14.45, -6.1],
  ]),
  ...set("bottle", BOTTLE, 0.85, [
    [-17, -2.22],
    [-16.6, -2.22],
    [-16.2, -2.22],
  ]),
  ...set("jug", JUG, U + 1.2, [
    [-15.1, -5.3],
    [-14.5, -4.7],
  ]),
  // La chapelle et la tour
  ...set("vase", VASE, 1.1, [
    [18.2, -5.72],
    [18.2, -4.08],
  ]),
  ...set("vase", VASE, 0, [[18.85, -9.45]]),
  ...set("bottle", BOTTLE, 0.95, [
    [17.2, 8.2],
    [18, 7.75],
  ]),
  ...set("jug", JUG, U, [[18.75, 11.4]]),
  // La cour : l'étal, les caisses et le bois de l'écurie
  ...set("melon", MELON, 1.05, [
    [2.9, 8.7],
    [3.25, 9.1],
  ]),
  ...set("bottle", BOTTLE, 1.2, [
    [8.1, 13.5],
    [8.4, 13.8],
    [8.7, 14.1],
  ]),
  ...set("bottle", BOTTLE, 1, [
    [-10.15, 9.65],
    [-9.9, 9.9],
    [-9.65, 10.15],
  ]),
  ...set("jug", JUG, 0.82, [
    [-16.3, -14.14],
    [-15.3, -14.14],
  ]),
  // Sur le chemin de ronde
  ...set("bottle", BOTTLE, U + 1.2, [
    [9.3, 15.7],
    [9.6, 16],
    [9.9, 16.3],
  ]),
  // Les cachots
  ...set("bottle", BOTTLE, D + 1.2, [
    [4.9, -7.95],
    [5.25, -7.65],
    [5.6, -7.35],
  ]),
  ...set("jug", JUG, D, [
    [3.75, 2],
    [-5.75, 1.85],
    [5.75, -4.7],
  ]),
];

/** Le lustre de la grande salle : on tire dessus, il tombe */
export const CHANDELIER = {
  ...{ x: 0, z: -10.6, floor: 0 },
  /** Bas du lustre quand il est accroché */
  hung: 4.6,
  radius: 1.7,
} as const;

type Wall = "N" | "S" | "E" | "W" | "";
/** Une flamme : sa place, sa taille, et le mur qui porte la torche (vide : posée) */
export type Flame = readonly [
  ...[x: number, y: number, z: number],
  size: number,
  wall: Wall,
];

const twin = ([x, y, z, size, wall]: Flame): Flame[] => [
  [x, y, z, size, wall],
  [-x, y, z, size, wall === "E" ? "W" : wall === "W" ? "E" : wall],
];

/** Tout ce qui brûle : la lumière du décor en est calculée, et le jeu les anime */
export const FLAMES: readonly Flame[] = [
  // La cour
  ...twin([2.3, 2.7, -4.7, 1, "N"]),
  ...twin([6.6, 2.7, -4.7, 1, "N"]),
  ...twin([9.3, 2.7, -11, 1, "W"]),
  ...twin([2.8, 2.7, 10.7, 1, "S"]),
  ...twin([1.7, 2.3, 13.2, 0.9, "E"]),
  [-19.1, 2.6, 3.3, 1, "W"],
  [-19.1, 2.6, 12.6, 1, "W"],
  [-19.1, 2.6, -11.4, 1, "W"],
  [19.1, 2.6, 2.4, 1, "E"],
  [19.1, 2.6, -11.4, 1, "E"],
  [11.7, 2.7, 6.5, 1, "E"],
  [11.7, 2.7, 10.6, 1, "E"],
  [15.4, 2.6, 14.1, 1, "S"],
  [12.1, 2.7, -7.6, 1, "E"],
  [-11.2, 2.7, -2.2, 1, "W"],
  // Les braseros des quatre coins du rempart
  ...twin([21.8, 5.1, 16.8, 1.5, ""]),
  ...twin([21.8, 5.1, -16.8, 1.5, ""]),
  // La grande salle, en bas puis sur la galerie
  ...twin([8.3, 2.4, -11.4, 1, "E"]),
  ...twin([3.4, 2.4, -16.3, 1, "N"]),
  ...twin([8.3, 6, -8.4, 1, "E"]),
  ...twin([8.3, 6, -12.6, 1, "E"]),
  // La cuisine : le fourneau, et une torche
  [-18.55, 1.42, -6.6, 1, ""],
  [-18.55, 1.42, -5.2, 0.9, ""],
  [-15.4, 2.5, -0.65, 1, "S"],
  // La chapelle : cierges et torche
  ...([
    [18.5, 1.62, -5.6, 0.45, ""],
    [18.5, 1.62, -4.2, 0.45, ""],
    [13.05, 2.6, -7, 1, "W"],
    [13.05, 2.6, -2.9, 1, "W"],
  ] as const),
  [-15.4, 2.5, 7.9, 0.6, ""],
  // La tour du sorcier
  [18.75, 2.5, 6.6, 1, "E"],
  [12.65, 2.5, 6.6, 1, "W"],
  [18.75, 5.9, 9.4, 1, "E"],
  [13.3, 6, 11.35, 1, "S"],
  // La salle du treuil
  ...twin([3.3, 5.9, 12.6, 1, "E"]),
  // Les cachots
  [-9.4, -1.7, 0.95, 1, "S"],
  [-1, -1.7, -0.95, 1, "N"],
  [5.4, -1.7, -0.95, 1, "N"],
  [-5.7, -1.7, -4.2, 1, "W"],
  [5.7, -1.7, -3.6, 1, "E"],
  [-5.7, -1.7, 3, 1, "W"],
  [3.7, -1.7, 4.2, 1, "E"],
  [-7.4, -1.6, -6.45, 0.9, "S"],
];

/**
 * Le château de nuit : une cour entre des remparts, des cachots dessous et un chemin
 * de ronde au-dessus. Tout est dessiné par design/castle/castle.py.
 */
export const CASTLE: Room = {
  id: "castle",
  climb: 0.45,
  spawn: facing(-14.5, 0, 2.2),
  areas: [
    { x: -2.3, y: 0, z: 7.3 },
    { x: -0.3, y: 0, z: -9.8 },
    { x: -17.3, y: 3.6, z: 7.8 },
  ],
  bases: [
    { x: 10.75, y: 0, z: -8.75 },
    { x: -5.75, y: 0, z: 10.25 },
  ],
  spawns: [
    facing(-14.5, 0, 2.2),
    facing(16.6, 0, -11.4),
    facing(15.4, 0, 13.2),
    facing(3, D, -5),
    facing(-15, 0, -11.6),
    facing(-3, D, 6),
    facing(2.4, U, 12.6),
    facing(14, 0, 2.4),
    facing(-14, 0, 9.4),
    facing(7.2, U, -10),
  ],
  pickups: [
    // Derrière le trône, dans la cave et sur la terrasse de la cuisine
    { x: 0, y: 0, z: -15.4, gives: PAIR },
    { x: 2, y: D, z: -7.2, gives: PAIR },
    { x: -13, y: U, z: -2.6, gives: BOW },
    // La chapelle, l'écurie, le laboratoire et la salle du treuil
    { x: 18.4, y: 0, z: -8.4, gives: SLING },
    { x: -18.4, y: 0, z: 6.6, gives: PAIR },
    { x: 17.4, y: U, z: 8.8, gives: SLING },
    { x: -2.4, y: U, z: 12.6, gives: BOW },
  ],
  kits: [
    { x: 0, y: 0, z: 0.4, gives: "health" },
    { x: -12.8, y: 0, z: -7.4, gives: "health" },
    { x: 13.6, y: 0, z: 6.4, gives: "health" },
    { x: 1.4, y: D, z: 5.6, gives: "health" },
    { x: 7.2, y: U, z: -14, gives: "health" },
    // Au bout du couloir du sud-est, devant le passage muré
    { x: 18.2, y: 0, z: 13.2, gives: "health" },
    { x: -11.8, y: D, z: 0.4, gives: "armor" },
    { x: 0, y: 0, z: 12.8, gives: "armor" },
    { x: 15.9, y: RIDGE - 0.08, z: -3, gives: "armor" },
  ],
  targets: [],
  props,
  chandelier: CHANDELIER,
  bar: { name: "à la cuisine", min: [-19.4, -0.1, -9], max: [-11.5, 3.4, 0] },
  blocks: [
    ...m.blocks,
    edge("fence", [-23, 0, -18], [23, 12, -17]),
    edge("fence", [-23, 0, 17], [23, 12, 18]),
    edge("fence", [-23, 0, -17], [-22, 12, 17]),
    edge("fence", [22, 0, -17], [23, 12, 17]),
    edge("beyond", [-90, -8.5, -90], [90, -8, 90]),
  ],
};
