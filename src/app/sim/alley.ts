import { type CarModel, type CarSpot, carAt } from "./cars";
import type { Perch } from "./cats";
import { Masonry } from "./masonry";
import type { PaneSpot } from "./glass";
import type { PropSpot } from "./props";
import { Block, Room, facing } from "./room";
import { BOW, PAIR, SLING } from "./weapon";

/** Les sols : chaussée, trottoir et intérieurs, étage et toits bas, toits hauts (m) */
export const FLOORS = { road: -0.15, street: 0, high: 3.8, roof: 7.6 } as const;
const { road: D, high: U, roof: T } = FLOORS;
/** Dessous de l'étage, et dessous des toits hauts */
const [CEILING, LOFT] = [3.4, 7.2];
/** Hauteur des portes, en bas et à l'étage */
const [DOOR, DOOR_UP] = [2.6, U + 2.4];
/** Un parapet ou un garde-corps : on s'y accroupit, on peut sauter par-dessus */
const RAIL = 0.85;
/** Fond de la fosse du garage */
const PIT = -1.5;

type Point = [x: number, y: number, z: number];
type Rise = NonNullable<Block["rise"]>;

const edge = (
  kind: NonNullable<Block["edge"]>,
  min: Point,
  max: Point,
): Block => ({ look: "stone", min, max, hidden: true, edge: kind });

const m = new Masonry();
const panes: PaneSpot[] = [];

/** Perce une fenêtre et pose sa vitre au milieu du mur */
function glaze(min: Point, max: Point): void {
  m.carve(min, max);
  const [dx, dy, dz] = [0, 1, 2].map((k) => max[k]! - min[k]!) as Point;
  const [x, y, z] = [0, 1, 2].map((k) => (max[k]! + min[k]!) / 2) as Point;
  const along = dx > dz ? "x" : "z";
  panes.push({ x, y, z, along, wide: Math.max(dx, dz), high: dy });
}

/**
 * Une volée d'escalier de secours, en fer : les balles passent à travers. `side` : le
 * bord de la rampe où court le garde-corps, qui suit la pente par paliers.
 */
function flight(
  rise: Rise,
  min: Point,
  max: Point,
  side: "min" | "max" | "both",
): void {
  m.put({ look: "plank", min, max, rise, hidden: true, open: true });
  const [along, across] = rise[0] === "x" ? [0, 2] : [2, 0];
  const steps = 6;
  for (const edge of side === "both" ? (["min", "max"] as const) : [side]) {
    for (let i = 0; i < steps; i++) {
      const [low, high] = [[...min], [...max]] as [Point, Point];
      const up = rise[1] === "+" ? i : steps - 1 - i;
      const [far, tall] = [max[along]! - min[along]!, max[1] - min[1]];
      low[along] = min[along]! + (far * i) / steps;
      high[along] = min[along]! + (far * (i + 1)) / steps;
      low[1] = min[1] + (tall * up) / steps;
      high[1] = min[1] + (tall * (up + 1)) / steps + RAIL;
      low[across] = edge === "min" ? min[across]! - 0.1 : max[across]!;
      high[across] = edge === "min" ? min[across]! : max[across]! + 0.1;
      m.bars(low, high);
    }
  }
}

const cars: CarSpot[] = [];

/** Une voiture : le capot protège accroupi, la cabine debout. `nose` : l'avant */
function car(
  model: CarModel,
  x: number,
  z: number,
  nose: Rise,
  floor: number = D,
): void {
  const [half, side] = [2.2, 0.9];
  const [hood, top] = [0.75, 0.95 - floor];
  const size = [half, side, 1.65 - floor] as const;
  cars.push(carAt(model, x, floor, z, nose, size, [hood, top]));
  const box = (from: number, to: number, y0: number, y1: number) => {
    const [a, b] = nose[1] === "+" ? [from, to] : [-to, -from];
    return nose[0] === "x"
      ? ([
          [x + a, y0, z - side],
          [x + b, y1, z + side],
        ] as [Point, Point])
      : ([
          [x - side, y0, z + a],
          [x + side, y1, z + b],
        ] as [Point, Point]);
  };
  m.raised(...box(-half, half, D, 0.95), 0.2);
  m.fill("plank", ...box(-1.6, 0.75, 0.95, 1.65));
}

// ---- le sol, la chaussée en contrebas et la fosse du garage
m.fill("stone", [-32, -2, -23], [32, 0, 23])
  .carve([-32, D, -3], [32, 0, 3])
  .carve([1.5, D, -23], [6.5, 0, 23]);

// ---- les immeubles qui ferment le quartier, et les barrières des quatre rues
for (const [x0, x1] of [
  [-33, 0],
  [8, 33],
] as const) {
  m.fill("rock", [x0, -2, -24], [x1, 9, -23]);
  m.fill("rock", [x0, -2, 23], [x1, 9, 24]);
}
for (const [z0, z1] of [
  [-23, -5],
  [5, 23],
] as const) {
  m.fill("rock", [-33, -2, z0], [-32, 9, z1]);
  m.fill("rock", [32, -2, z0], [33, 9, z1]);
}
m.fill("plank", [-32, D, -5], [-31.6, 1, 5])
  .fill("plank", [31.6, D, -5], [32, 1, 5])
  .fill("plank", [0, D, -23], [8, 1, -22.6])
  .fill("plank", [0, D, 22.6], [8, 1, 23]);
// Le cinéma, avec sa marquise, et l'immeuble d'en face : on n'y entre pas
m.fill("rock", [27, 0, -23], [32, 9, -5])
  .fill("rock", [27, 3.2, -5], [32, 3.9, -3.4])
  .fill("rock", [28, 0, 5], [32, 9, 23]);

// ---- la banque
m.fill("stone", [-15, 0, -20], [0, T, -7])
  .carve([-14.6, 0, -19.6], [-0.4, LOFT, -7.4])
  .fill("stone", [-15, 5.2, -7], [0, T, -5])
  .carve([-8.7, 0, -7.4], [-6.3, 3, -7]);
for (const x of [-13.6, -10.6, -4.4, -1.4]) {
  m.fill("stone", [x - 0.4, 0, -6.1], [x + 0.4, 5.2, -5.3]);
}
glaze([-12.6, 1, -7.4], [-10.6, 3, -7]);
glaze([-4.4, 1, -7.4], [-2.4, 3, -7]);
glaze([-0.4, 1.1, -12.8], [0, 2.5, -11]);
// Au fond : la salle des coffres, le service, et la galerie du directeur au-dessus
m.fill("stone", [-14.6, 0, -14.4], [-0.4, CEILING, -14])
  .fill("stone", [-6.4, 0, -19.6], [-6, CEILING, -14.4])
  .fill("plank", [-14.6, CEILING, -19.6], [-0.4, U, -14])
  .carve([-12.3, 0, -14.4], [-10.5, 2.5, -14])
  .carve([-4.4, 0, -14.4], [-2.6, DOOR, -14])
  .carve([-4.2, 0, -20], [-2.4, DOOR, -19.6])
  .carve([-0.4, 0, -18], [0, DOOR, -16.2])
  // (le trou des dynamiteurs)
  .carve([-15, 0, -18.8], [-14.6, 2.2, -17.1])
  .carve([-15, U, -16.2], [-14.6, DOOR_UP, -14.6])
  .fill("stone", [-9.2, U, -19.6], [-8.8, LOFT, -16.2])
  .bars([-13, U, -14.1], [-0.4, U + RAIL, -14])
  .stairs("z-", "stone", [-14.6, 0, -14], [-13, U, -8.8]);
glaze([-0.4, U + 1, -18.6], [0, U + 2.4, -17]);
// Le comptoir et ses grilles, le bureau, les étagères de lingots, le chariot
m.fill("plank", [-13, 0, -11.5], [-2.4, 1.1, -11])
  .bars([-13, 1.1, -11.3], [-9.6, 2.1, -11.2])
  .bars([-5.8, 1.1, -11.3], [-2.4, 2.1, -11.2])
  .fill("plank", [-9.4, 0, -9.4], [-8, 1.1, -8.9])
  .fill("plank", [-6.9, 0, -9.4], [-5.5, 1.1, -8.9])
  .fill("plank", [-14.6, 0, -19.6], [-13.6, 2, -18.95])
  .fill("plank", [-9.6, 0, -18.2], [-8, 1, -17])
  .fill("crate", [-1.6, 0, -15.6], [-0.4, 1.2, -14.4])
  .fill("plank", [-7.6, U, -18.4], [-5.6, U + 0.9, -17.4])
  .fill("crate", [-12.4, U, -19.6], [-11.2, U + 1.2, -18.4]);

// ---- l'épicerie fermée : un porche dessous, un toit-terrasse dessus, une cour derrière
m.fill("rock", [-32, 0, -17], [-19, U, -5])
  .carve([-31.6, 0, -17], [-29.8, 2.8, -5])
  .fill("rock", [-32, U, -5.4], [-19, U + RAIL, -5])
  .fill("rock", [-32, U, -17], [-19, U + RAIL, -16.6])
  .fill("rock", [-19.4, U, -16.6], [-19, U + RAIL, -5.4])
  .fill("rock", [-32, U, -16.6], [-31.6, U + RAIL, -5.4])
  .carve([-19.4, U, -16.2], [-19, U + RAIL, -14.6])
  .carve([-28.3, U, -17], [-26.7, U + RAIL, -16.6])
  // (la planche vers la banque)
  .fill("plank", [-19, U - 0.2, -16.2], [-15, U, -14.6])
  .fill("rock", [-24, U, -9.6], [-22.8, U + 1.8, -8.4])
  .fill("crate", [-29, U, -12], [-27, U + 1.4, -10.8])
  .fill("rock", [-22.4, U, -14.6], [-21, U + 1.1, -12]);
m.fill("rock", [-19.4, 0, -23], [-19, 2.6, -17])
  .carve([-19.4, 0, -21.6], [-19, 2.6, -19.6])
  .bars([-28.3, U - 0.15, -18.6], [-26.7, U, -17])
  .fill("plank", [-28.3, U - 0.15, -18.6], [-26.7, U, -17])
  .bars([-28.4, U, -18.7], [-26.7, U + RAIL, -18.6])
  .bars([-28.4, U, -18.6], [-28.3, U + RAIL, -17]);
flight("x-", [-26.7, 0, -18.6], [-21.5, U, -17], "min");
m.fill("crate", [-31.8, 0, -22.8], [-30.6, 1.2, -21.6])
  .fill("crate", [-25.2, 0, -22.8], [-22.8, 1.1, -21.8])
  .fill("crate", [-20.6, 0, -22.8], [-19.4, 1.2, -21.7]);

// ---- l'hôtel
m.fill("rock", [-14, 0, 5], [0, T, 19])
  .carve([-13.6, 0, 5.4], [-0.4, CEILING, 18.6])
  .carve([-13.6, U, 5.4], [-0.4, LOFT, 18.6])
  .carve([-8, 0, 5], [-6, DOOR, 5.4])
  .carve([-14, 0, 12.6], [-13.6, DOOR, 14.2])
  .carve([-4, 0, 18.6], [-2.2, DOOR, 19])
  .carve([-0.4, 0, 14], [0, DOOR, 15.8]);
glaze([-12.8, 1, 5], [-11.8, 2.4, 5.4]);
glaze([-11.4, 1, 5], [-9.6, 2.4, 5.4]);
glaze([-4.4, 1, 5], [-2.6, 2.4, 5.4]);
glaze([-0.4, 1, 8], [0, 2.4, 9.8]);
// Le rez-de-chaussée : réception, salon et cuisine
m.fill("plank", [-12, 0, 12.1], [-0.4, CEILING, 12.5])
  .fill("plank", [-13.6, 0, 12.1], [-12, CEILING, 12.5])
  .carve([-9.4, 0, 12.1], [-7.6, DOOR, 12.5])
  .carve([-3.4, 0, 12.1], [-1.6, DOOR, 12.5])
  .fill("plank", [-6.2, 0, 12.5], [-5.8, CEILING, 18.6])
  .carve([-6.2, 0, 15.2], [-5.8, DOOR, 16.8])
  .fill("plank", [-4.8, 0, 8.6], [-4.2, 1.1, 11.4])
  .fill("plank", [-11.4, 0, 9.2], [-9.4, 0.85, 10.1])
  .fill("plank", [-12.4, 0, 17.6], [-10.2, 0.85, 18.6])
  .raised([-9.6, 0, 15], [-8.4, 0.85, 16.2], 0.7)
  .fill("plank", [-5.8, 0, 17.7], [-4.6, 1, 18.6])
  .raised([-3.6, 0, 15.2], [-2.2, 0.9, 16.4], 0.75);
// L'étage : le couloir et quatre chambres, reliées deux à deux
m.carve([-13.6, CEILING, 7], [-12, U, 12.1])
  .fill("plank", [-13.6, U, 5.4], [-12, LOFT, 7])
  .fill("plank", [-12, U, 5.4], [-11.6, LOFT, 11.7])
  .fill("plank", [-12, U, 11.7], [-0.4, LOFT, 12.1])
  .fill("plank", [-13.6, U, 13.9], [-0.4, LOFT, 14.3])
  .fill("plank", [-6.2, U, 5.4], [-5.8, LOFT, 11.7])
  .fill("plank", [-7.2, U, 14.3], [-6.8, LOFT, 18.6])
  .carve([-8.4, U, 11.7], [-6.8, DOOR_UP, 12.1])
  .carve([-5.4, U, 11.7], [-3.8, DOOR_UP, 12.1])
  .carve([-9.4, U, 13.9], [-7.8, DOOR_UP, 14.3])
  .carve([-3, U, 13.9], [-1.4, DOOR_UP, 14.3])
  // (le voisin du 12 a fini par passer à travers le mur)
  .carve([-6.2, U, 7.6], [-5.8, U + 2.2, 9.3])
  .carve([-7.2, U, 16.4], [-6.8, DOOR_UP, 18])
  .carve([-14, U, 12.1], [-13.6, DOOR_UP, 13.8])
  .stairs("z+", "plank", [-13.6, 0, 7], [-12, U, 12.1])
  .raised([-11.4, U, 6], [-9.4, U + 0.6, 7.6], U + 0.3)
  .raised([-2.4, U, 5.6], [-0.6, U + 0.6, 7.4], U + 0.3)
  .raised([-13.4, U, 16.6], [-11.4, U + 0.6, 18.4], U + 0.3)
  .raised([-6.6, U, 14.5], [-4.8, U + 0.6, 16.2], U + 0.3)
  .fill("plank", [-11.6, U, 10.6], [-10.4, U + 2, 11.7])
  .fill("plank", [-1.6, U, 10.7], [-0.4, U + 1.1, 11.7])
  .fill("plank", [-9.2, U, 17.8], [-7.8, U + 1.1, 18.6]);
glaze([-9.4, U + 1, 5], [-7.8, U + 2.4, 5.4]);
glaze([-4.6, U + 1, 5], [-3, U + 2.4, 5.4]);
glaze([-0.4, U + 1, 7.8], [0, U + 2.4, 9.4]);
glaze([-0.4, U + 1, 16], [0, U + 2.4, 17.6]);
glaze([-11.4, U + 1, 18.6], [-9.8, U + 2.4, 19]);
// Le toit : parapets, château d'eau sur pieds, cheminées et verrière
m.fill("rock", [-14, T, 5], [0, T + RAIL, 5.4])
  .fill("rock", [-14, T, 18.6], [0, T + RAIL, 19])
  .fill("rock", [-14, T, 5.4], [-13.6, T + RAIL, 18.6])
  .fill("rock", [-0.4, T, 5.4], [0, T + RAIL, 18.6])
  .carve([-14, T, 5.4], [-13.6, T + RAIL, 6.9])
  .carve([-14, T, 12.1], [-13.6, T + RAIL, 13.7])
  .fill("plank", [-6.4, T + 2, 13.8], [-3, 12.8, 17.2])
  .fill("rock", [-10.6, T, 13.4], [-9.2, T + 1.9, 14.4])
  .fill("rock", [-4.6, T, 7.6], [-3.4, T + 1.9, 8.8])
  .fill("rock", [-10.4, T, 7.8], [-8, T + 1.1, 9]);
for (const [x, z] of [
  ...([
    [-6.4, 13.8],
    [-3.35, 13.8],
    [-6.4, 16.85],
    [-3.35, 16.85],
  ] as const),
]) {
  m.fill("plank", [x, T, z], [x + 0.35, T + 2, z + 0.35]);
}
// (ses croisillons, et les lampes des cheminées, à hauteur de tête ; les balles passent)
m.bars([-6.05, T + 1.28, 13.92], [-3.35, T + 2, 14.02])
  .bars([-6.05, T + 1.28, 16.98], [-3.35, T + 2, 17.08])
  .bars([-22.02, T + 1.48, 8.83], [-21.58, T + 1.9, 9.27])
  .bars([-22.77, U + 1.38, -9.22], [-22.33, U + 1.8, -8.78])
  .bars([20.88, U + 1.08, 9.23], [21.32, U + 1.5, 9.67]);
// L'escalier de secours, sur la ruelle : deux volées et trois paliers
m.fill("plank", [-15.6, U - 0.15, 11.6], [-14, U, 14.2])
  .bars([-15.7, U, 11.6], [-15.6, U + RAIL, 14.2])
  .fill("plank", [-15.6, T - 0.15, 5], [-14, T, 6.5])
  .bars([-15.7, T, 4.9], [-15.6, T + RAIL, 6.5])
  .bars([-15.6, T, 4.9], [-14, T + RAIL, 5]);
flight("z-", [-15.6, 0, 14.2], [-14, U, 19.4], "min");
flight("z-", [-15.6, U, 6.5], [-14, T, 11.6], "min");

// ---- la blanchisserie, sous des appartements : son toit touche celui de l'hôtel
m.fill("rock", [-32, 0, 5], [-18, T, 16])
  .carve([-31.6, 0, 5.4], [-18.4, CEILING, 15.6])
  .carve([-21.6, 0, 5], [-19.8, DOOR, 5.4])
  .carve([-18.4, 0, 12.4], [-18, DOOR, 14.2])
  .carve([-27.4, 0, 15.6], [-25.6, DOOR, 16]);
glaze([-30.6, 0.9, 5], [-28.2, 2.5, 5.4]);
glaze([-26.6, 0.9, 5], [-24.2, 2.5, 5.4]);
glaze([-18.4, 1, 7.6], [-18, 2.4, 9.4]);
glaze([-18.4, 1, 10.4], [-18, 2.4, 11.4]);
// (lessiveuses, table à repasser, paniers, comptoir et séchoirs)
m.fill("plank", [-31.6, 0, 7.2], [-30.5, 1.3, 11.6])
  .fill("plank", [-28.4, 0, 9.8], [-24.2, 1.3, 10.9])
  .fill("plank", [-22.6, 0, 7.4], [-21.9, 1.1, 10.6])
  .raised([-31.4, 0, 13.4], [-29.2, 0.9, 14.5], 0.75)
  .fill("crate", [-20.4, 0, 14.4], [-18.4, 1.1, 15.6])
  .fill("crate", [-23.8, 0, 14.6], [-22.6, 1.2, 15.6]);
m.fill("rock", [-32, T, 5], [-18, T + RAIL, 5.4])
  .fill("rock", [-32, T, 15.6], [-18, T + RAIL, 16])
  .fill("rock", [-32, T, 5.4], [-31.6, T + RAIL, 15.6])
  .fill("rock", [-18.4, T, 5.4], [-18, T + RAIL, 15.6])
  .carve([-18.4, T, 12.1], [-18, T + RAIL, 13.7])
  .carve([-31.6, T, 15.6], [-30.2, T + RAIL, 16])
  .fill("plank", [-18, T - 0.2, 12.1], [-14, T, 13.7])
  .fill("rock", [-22.4, T, 7.6], [-21.2, T + 1.9, 8.8])
  .fill("crate", [-29.2, T, 11.8], [-26.8, T + 1.5, 13])
  .fill("rock", [-25.6, T, 8.6], [-23.8, T + 1.1, 9.8]);
m.fill("plank", [-25.1, U - 0.15, 16], [-23.5, U, 17.6])
  .bars([-25.1, U, 17.6], [-23.5, U + RAIL, 17.7])
  .fill("plank", [-31.8, T - 0.15, 16], [-30.2, T, 17.6])
  .bars([-31.8, T, 17.6], [-30.2, T + RAIL, 17.7])
  .bars([-31.9, T, 16], [-31.8, T + RAIL, 17.7]);
flight("x-", [-23.5, 0, 16], [-18.4, U, 17.6], "max");
flight("x-", [-30.2, U, 16], [-25.1, T, 17.6], "max");

// ---- le garage
m.fill("rock", [8, 0, -20], [23, T, -7])
  .carve([8.4, 0, -19.6], [22.6, LOFT, -7.4])
  .carve([9.5, 0, -7.4], [13, 3.2, -7])
  .carve([15, 0, -7.4], [18.5, 3.2, -7])
  .carve([22.6, 0, -9.7], [23, DOOR, -7.9])
  .carve([8, 0, -18.6], [8.4, DOOR, -16.8])
  .carve([14.6, 0, -20], [16.4, DOOR, -19.6])
  .carve([10.4, PIT, -17.6], [12.1, 0, -9])
  .stairs("z+", "stone", [10.4, PIT, -11], [12.1, 0, -9])
  .stairs("z-", "stone", [10.4, PIT, -17.6], [12.1, 0, -15.6]);
glaze([20, 1.1, -7.4], [21.8, 2.5, -7]);
glaze([8, 1.1, -13.6], [8.4, 2.5, -11.8]);
glaze([8, 1.1, -10.6], [8.4, 2.5, -9.6]);
// La mezzanine, son escalier, et la porte de fer vers la ruelle
m.fill("plank", [13.6, CEILING, -19.6], [22.6, U, -15.4])
  .bars([13.5, U, -19.6], [13.6, U + RAIL, -15.4])
  .bars([13.5, U, -15.4], [21, U + RAIL, -15.3])
  .stairs("z-", "plank", [21, 0, -15.4], [22.6, U, -10.2])
  .carve([22.6, U, -18.6], [23, DOOR_UP, -16.9])
  .fill("rock", [13.6, 0, -15.8], [14, CEILING, -15.4])
  .fill("rock", [18.4, 0, -15.8], [18.8, CEILING, -15.4])
  .fill("crate", [15, U, -19.6], [16.4, U + 1.2, -18.4])
  .fill("plank", [18.6, U, -18.2], [20.4, U + 0.9, -17.3])
  // (le camion sur la fosse, l'établi, les pneus, la voiture en pièces)
  .fill("plank", [10.35, 0.45, -15.6], [12.15, 2.1, -12.1])
  .fill("plank", [10.45, 0.45, -12.1], [12.05, 1.2, -11])
  .fill("plank", [17, 0, -19.6], [20.8, 1.05, -18.8])
  .fill("crate", [21.4, 0, -19.6], [22.6, 1.4, -18.4])
  .fill("crate", [13.4, 0, -8.6], [14.6, 1.2, -7.4]);
car("coupe", 17, -11.4, "z+", 0);
cars.push({
  ...carAt("truck30", 11.25, 0, -13.3, "z+", [2.34, 0.9, 2.1], [1.2, 1.2]),
  scale: 0.9,
});
m.fill("plank", [23, U - 0.15, -19], [24.6, U, -16.6])
  .bars([24.6, U, -19], [24.7, U + RAIL, -16.6])
  .bars([23, U, -19.1], [24.7, U + RAIL, -19]);
flight("z-", [23, 0, -16.6], [24.6, U, -11.4], "max");
// Les pompes à essence
for (const x of [13.7, 14.3]) {
  m.fill("plank", [x - 0.3, 0, -5.9], [x + 0.3, 1.9, -5.3]);
}

// ---- les pompes funèbres, et le bar qui n'existe pas
m.fill("rock", [8, 0, 5], [24, U, 19])
  .carve([8.4, 0, 5.4], [16, CEILING, 10.6])
  .carve([16.4, 0, 5.4], [23.6, CEILING, 10.6])
  .carve([8.4, 0, 11], [23.6, CEILING, 18.6])
  .carve([11, 0, 5], [12.8, DOOR, 5.4])
  .carve([8, 0, 8.4], [8.4, DOOR, 10.2])
  .carve([19, 0, 5], [20.8, DOOR, 5.4])
  // (le cercueil à double fond, la réserve, la sortie dérobée et celle des artistes)
  .carve([13.6, 0, 10.6], [15.2, 2.3, 11])
  .carve([21.4, 0, 10.6], [23.2, DOOR, 11])
  .carve([23.6, 0, 11.7], [24, DOOR, 13.4])
  .carve([12.2, 0, 18.6], [14, DOOR, 19]);
glaze([8.8, 0.9, 5], [10.6, 2.5, 5.4]);
glaze([13.4, 0.9, 5], [15.4, 2.5, 5.4]);
// (cercueils d'exposition, catafalque, caisse ; tonneaux et caisses de « vinaigre »)
m.fill("plank", [9.2, 0, 6.2], [10, 0.85, 8])
  .fill("plank", [13.4, 0, 6.8], [15.2, 0.85, 7.6])
  .fill("plank", [10.4, 0, 9.4], [12.4, 1.1, 9.9])
  .fill("crate", [16.4, 0, 5.4], [18, 1.2, 6.8])
  .fill("crate", [17.6, 0, 8.4], [20, 1.2, 9.6])
  .fill("crate", [22.4, 0, 6.6], [23.6, 1.6, 8.4])
  .fill("crate", [16.4, 0, 9.4], [17.6, 2.2, 10.6]);
// La salle : scène et piano, tables, comptoir et bouteilles
m.fill("plank", [8.4, 0, 11.4], [11.6, 0.35, 17.4])
  .fill("plank", [8.5, 0.35, 15], [9.9, 1.45, 17])
  .raised([13, 0, 12.6], [14.2, 0.85, 13.8], 0.72)
  .raised([13.2, 0, 15.4], [14.4, 0.85, 16.6], 0.72)
  .raised([16.6, 0, 12], [17.8, 0.85, 13.2], 0.72)
  .raised([20, 0, 12.4], [21.2, 0.85, 13.6], 0.72)
  .fill("plank", [16, 0, 15.7], [21.8, 1.1, 16.3])
  .fill("plank", [16.6, 0, 18.1], [21.4, 2.6, 18.6]);
// L'orchestre : on n'y passe pas, mais on tire autour du manche et entre les fûts. (Des
// morceaux trop bas ou trop étroits pour qu'un bot les prenne pour des abris)
m.hollow(
  ...([
    [8.4, 0.35, 11.97],
    [9.1, 2.3, 12.63],
    [
      [
        [8.48, 0.42, 12],
        [9.08, 0.95, 12.6],
      ],
      [
        [8.54, 0.95, 12.06],
        [9.02, 1.45, 12.54],
      ],
    ],
  ] as const),
)
  .hollow(
    ...([
      [8.4, 0.35, 13.1],
      [9.12, 1.3, 15],
      [
        [
          [8.64, 0.38, 13.5],
          [8.98, 1.09, 14.3],
        ],
        [
          [8.67, 0.98, 13.11],
          [9.01, 1.2, 13.45],
        ],
        [
          [8.67, 0.98, 14.35],
          [9.01, 1.2, 14.69],
        ],
      ],
    ] as const),
  )
  .bars([11.17, 0.35, 13.12], [11.33, 1.76, 13.28]);
// Le toit : parapets, verrière, cheminée et grand panneau d'affichage
m.fill("rock", [8, U, 5], [24, U + RAIL, 5.4])
  .fill("rock", [8, U, 18.6], [24, U + RAIL, 19])
  .fill("rock", [8, U, 5.4], [8.4, U + RAIL, 18.6])
  .fill("rock", [23.6, U, 5.4], [24, U + RAIL, 18.6])
  .carve([23.6, U, 11.9], [24, U + RAIL, 13.5])
  .carve([19.9, U, 18.6], [21.4, U + RAIL, 19])
  .fill("rock", [14.6, U, 13], [18, U + 1.1, 15.4])
  .fill("rock", [10.4, U, 10.4], [11.6, U + 1.9, 11.6])
  .fill("rock", [20.4, U, 8], [21.8, U + 1.4, 9.2])
  .fill("plank", [10.6, U + 0.9, 6.6], [17.4, U + 3.7, 6.95]);
for (const x of [10.7, 13.8, 16.95]) {
  m.fill("plank", [x, U, 6.6], [x + 0.35, U + 0.9, 6.95]);
}
m.fill("plank", [24, U - 0.15, 11.9], [25.6, U, 13.5])
  .bars([25.6, U, 11.8], [25.7, U + RAIL, 13.5])
  .bars([24, U, 11.8], [25.6, U + RAIL, 11.9])
  .fill("plank", [19.8, U - 0.15, 19], [21.4, U, 20.6])
  .bars([19.8, U, 20.6], [21.5, U + RAIL, 20.7])
  .bars([21.4, U, 19], [21.5, U + RAIL, 20.6]);
flight("z-", [24, 0, 13.5], [25.6, U, 18.7], "max");
flight("x+", [14.6, 0, 19], [19.8, U, 20.6], "max");

// ---- dans les rues : l'horloge du carrefour, voitures, camion de lait, kiosque
m.fill("stone", [3, D, -1], [5, 0.95, 1])
  .fill("stone", [3.65, 0.95, -0.35], [4.35, 4.2, 0.35])
  // (le camion de lait : la caisse, puis le capot)
  .raised([-13.1, D, -1.1], [-9.2, 2.27, 0.9], 0.35)
  .raised([-9.2, D, -1.1], [-7.9, 1.15, 0.9], 0.35);
cars.push(carAt("milk", -10.5, D, -0.1, "x+", [2.6, 1, 2.42], [1.3, 1.15 - D]));
car("sedan", -24, 1.9, "x+");
car("cab30", -19.6, -1.9, "x-");
car("coupe", -3.4, 2, "x-");
car("sedan", 13.6, -1.9, "x-");
car("cab30", 19.6, 1.8, "x+");
car("coupe", 26.4, -1.6, "x-");
car("sedan", 2.6, -14, "z-");
car("cab30", 5.4, 12.4, "z+");
car("coupe", 2.7, 18.4, "z+");
car("sedan", 5.4, -8, "z+");
m.fill("plank", [-26, 0, -5], [-23.8, 2.5, -3.7])
  .fill("plank", [27.4, 0, 3.9], [28.4, 2.4, 4.9])
  .fill("stone", [9.6, 0, 3.5], [10, 0.8, 3.9])
  .fill("stone", [-16.4, 0, -3.9], [-16, 0.8, -3.5]);
// Les deux buis des pompes funèbres : le pot arrête les balles, pas le feuillage
for (const x of [8.45, 15.85]) {
  m.hollow(
    ...([
      [x - 0.24, 0, 4.48],
      [x + 0.24, 1.4, 4.96],
      [
        [
          [x - 0.24, 0, 4.48],
          [x + 0.24, 0.45, 4.96],
        ],
      ],
    ] as const),
  );
}
// Les sacs de la salle des coffres : on marche dessus
m.fill("stone", [-7.47, 0, -15.07], [-6.91, 0.36, -14.4]).fill(
  "stone",
  [-7.17, 0, -19.17],
  [-6.61, 0.36, -18.63],
);
/** Les réverbères : le pied arrête les balles, la lanterne éclaire */
export const POSTS: readonly (readonly [x: number, z: number])[] = [
  ...([
    [-28, 3.4],
    [-15.9, 3.4],
    [-0.9, 3.4],
    [11.4, 3.4],
    [23.2, 3.4],
    [-21, -3.4],
    [-7.5, -3.4],
    [8.4, -3.4],
    [20.4, -3.4],
    [1.1, -10],
    [6.9, -17],
    [6.9, 8.4],
    [1.1, 17],
  ] as const),
];
for (const [x, z] of POSTS) {
  m.fill("stone", [x - 0.18, 0, z - 0.18], [x + 0.18, 4, z + 0.18]);
}
// ---- dans les ruelles : poubelles, bennes, caisses et tonneaux
for (const [x, z, w, d, h] of [
  [-19, -9.4, 1, 1.8, 1.1],
  [-16.1, -11.6, 1.1, 1.1, 1.2],
  [-12, -23, 2, 1, 1.1],
  [-7, -21.1, 1.1, 1.1, 1.2],
  // (celle-ci s'arrête avant l'appui de la fenêtre de la blanchisserie)
  [-18, 6.1, 1.1, 1.1, 1.2],
  [-18, 16.2, 1.1, 2, 1.2],
  [-10.4, 21.8, 1.4, 1.2, 1.2],
  [-6.2, 19, 2, 1, 1.1],
  [-27, 20.6, 1.2, 1.2, 1.2],
  [-31.8, 21.4, 1.4, 1.4, 1.2],
  [-21.4, 21.6, 2.2, 1.2, 1.1],
  [12.4, -23, 1.2, 1.5, 1.9],
  [19.2, -21, 2, 1, 1.1],
  [25.9, -13.4, 1.1, 1.2, 1.2],
  [25.8, -20.8, 1.2, 1.2, 1.2],
  [26.8, 7.4, 1.2, 1.2, 1.2],
  [27, 15.6, 1, 2, 1.1],
  [10, 21.8, 2, 1.2, 1.1],
  [23.6, 21.6, 1.2, 1.2, 1.2],
] as const) {
  m.fill("crate", [x, 0, z], [x + w, h, z + d]);
}
// ---- ce que l'audit de Noël a posé, contre les murs et loin des passages (design/alley/things.py)
const solid = (...boxes: readonly (readonly [Point, Point])[]) =>
  boxes.forEach(([min, max]) => m.fill("plank", min, max));
// La banque : banc, buste, classeurs, bureau, archives ; en galerie, globe et livres
solid(
  [
    [-10.4, 0, -7.95],
    [-9, 0.5, -7.4],
  ],
  [
    [-5.7, 0, -7.95],
    [-5.1, 1.9, -7.4],
  ],
  [
    [-6, 0, -16.4],
    [-5.45, 1.35, -14.5],
  ],
  [
    [-6, 0, -19.6],
    [-4.8, 0.8, -18.6],
  ],
  [
    [-1.5, 0, -19.6],
    [-0.4, 1.95, -19],
  ],
  [
    [-1.4, U, -19.5],
    [-0.7, U + 1.05, -18.8],
  ],
  [
    [-14.6, U, -18.9],
    [-14.15, U + 2, -17],
  ],
);
// (les cordons de la file d'attente : les balles passent)
m.bars([-12.5, 0, -9.75], [-10.5, 0.95, -9.65]).bars(
  [-4, 0, -9.75],
  [-1.6, 0.95, -9.65],
);
// L'hôtel : l'horloge, des bagages, des livres, un fauteuil, la glacière ; puis les chambres
solid(
  [
    [-7.3, 0, 11.7],
    [-6.7, 2.2, 12.1],
  ],
  [
    [-13.6, 0, 5.4],
    [-12.8, 0.9, 6.4],
  ],
  [
    [-13.6, 0, 14.7],
    [-13.2, 2, 17.1],
  ],
  [
    [-7.3, 0, 17.6],
    [-6.35, 0.95, 18.5],
  ],
  [
    [-1.3, 0, 12.5],
    [-0.4, 1.85, 13.4],
  ],
  [
    [-6.75, U, 5.4],
    [-6.2, U + 0.85, 6.2],
  ],
  [
    [-11.6, U, 8.6],
    [-11.05, U + 0.9, 9.2],
  ],
  [
    [-5.8, U, 5.4],
    [-5, U + 0.8, 7],
  ],
  [
    [-13.6, U, 14.3],
    [-12.8, U + 0.78, 15.4],
  ],
  [
    [-2.7, U, 17.8],
    [-1.1, U + 0.6, 18.6],
  ],
);
// La blanchisserie, le garage (la barque pend au plafond), la réserve et le bar
solid(
  [
    [-19.3, 0, 9.5],
    [-18.4, 0.75, 10.3],
  ],
  [
    [-31.6, 0, 5.4],
    [-30.8, 1.3, 6.3],
  ],
  [
    [18.6, 0, -8.4],
    [19.6, 1.05, -7.4],
  ],
  [
    [20.7, U, -19.6],
    [22.5, U + 0.85, -18.8],
  ],
  [
    [19.3, 5.65, -13.8],
    [20.7, 6.2, -9.4],
  ],
  [
    [16.4, 0, 7],
    [17.5, 1.25, 8.1],
  ],
  [
    [22.2, 0, 18],
    [23.4, 1.55, 18.6],
  ],
  [
    [8.4, 0, 17.65],
    [10.2, 1, 18.6],
  ],
  ...[17.1, 18.4, 19.7, 21].map((x): [Point, Point] => [
    [x, 0, 15.26],
    [x + 0.34, 0.74, 15.6],
  ]),
);
// Les toits : pigeonnier, échecs, transats, potager, bal des chats et lit du guetteur
// (plus de 0,5 m de haut près d'un parapet : sinon, on monterait dessus d'un pas)
solid(
  [
    [-31.4, U, -16.4],
    [-29.6, U + 1.6, -15.3],
  ],
  [
    [-26.3, U, -6.9],
    [-25.5, U + 0.72, -6.1],
  ],
  [
    [-26.95, U, -6.7],
    [-26.5, U + 0.45, -6.3],
  ],
  [
    [-25.3, U, -6.7],
    [-24.85, U + 0.45, -6.3],
  ],
  [
    [-7.3, T, 10.3],
    [-6.6, T + 0.62, 11.6],
  ],
  [
    [-6.2, T, 10.3],
    [-5.5, T + 0.62, 11.6],
  ],
  [
    [-7.6, T, 5.4],
    [-3.4, T + 0.62, 6.05],
  ],
  [
    [-24.4, T, 14.7],
    [-23.7, T + 0.8, 15.4],
  ],
  [
    [9.2, U, 14],
    [10.1, U + 0.62, 15.9],
  ],
);

export type Tone = "warm" | "red" | "blue" | "green" | "pink" | "pale";
/** Une lumière : sa place, sa force et sa couleur. `neon` : une enseigne */
export interface Light {
  readonly at: Point;
  readonly size: number;
  readonly tone: Tone;
  /** Dehors : elle a un halo, et se reflète sur le sol mouillé */
  readonly out?: true;
}
const out = (tone: Tone, size: number, ...at: Point): Light => ({
  ...{ at, size, tone, out: true },
});
const lit = (tone: Tone, size: number, ...at: Point): Light => ({
  ...{ at, size, tone },
});

/** Tout ce qui éclaire : la lumière du décor en est calculée d'avance */
export const LIGHTS: readonly Light[] = [
  ...POSTS.map(([x, z]) => out("warm", 1.5, x, 4.25, z)),
  // Les enseignes
  out("red", 1.5, -1.6, 6.4, 4.2),
  out("red", 1.1, -7, 3.3, 4.3),
  out("blue", 1.2, 14.2, 3.5, 4.5),
  out("blue", 1.5, 14.2, 4.4, -6.3),
  out("pink", 1.6, 29.4, 5.2, -3.8),
  out("pale", 1.3, 29.4, 3, -4.2),
  out("green", 1.1, -25.6, 3.2, 4.5),
  out("pale", 1.2, -7.5, 4.6, -6.2),
  out("warm", 0.9, -24.6, 3.1, -4.4),
  out("pink", 1.2, 25, 2.9, 10.9),
  // Les lampes des ruelles, des cours et des toits
  out("warm", 1.1, -15.5, 3, -9),
  out("warm", 1.1, -3.3, 3.1, -20.6),
  out("warm", 1.1, -21, 2.9, -17.6),
  out("warm", 0.9, -30.7, 2.4, -11),
  out("blue", 0.9, -14.3, 2.9, -20.6),
  out("warm", 1.1, -14.6, 3.2, 10.6),
  out("red", 1, -14.6, 6, 14.5),
  out("warm", 1.1, -3.1, 3.1, 19.6),
  out("warm", 1.1, -26.5, 3.1, 16.6),
  out("warm", 1.1, 15.5, 3.1, -20.6),
  out("warm", 1.1, 23.6, 3.1, -8.8),
  out("red", 0.9, 23.6, 6.4, -17.8),
  out("warm", 1.1, 14.35, 3.1, 19.6),
  out("blue", 0.8, 27.4, 3.4, 20),
  out("warm", 1, -9.9, 9.3, 13.15),
  out("warm", 1, -21.8, 9.2, 9.05),
  out("pale", 1.4, 14, 7.2, 8.2),
  out("warm", 1, 21.1, 5, 9.45),
  out("warm", 1, -22.55, 5.3, -9),
  // La banque
  lit("warm", 1.7, -10.8, 5.4, -10.4),
  lit("warm", 1.7, -4.4, 5.4, -10.4),
  lit("warm", 1.1, -11.6, 2.9, -17),
  lit("warm", 1.1, -3.2, 2.9, -17),
  lit("warm", 1.1, -11.4, 6.2, -16.6),
  lit("green", 0.8, -6.4, 5, -17.8),
  // L'hôtel
  lit("warm", 1.2, -8, 2.9, 9),
  lit("warm", 0.9, -2.4, 2.9, 9.4),
  lit("warm", 0.8, -12.7, 2.7, 6.2),
  lit("warm", 1, -9.8, 2.9, 15.4),
  lit("pale", 1, -3, 2.9, 15.4),
  lit("warm", 1, -10.4, 6.7, 13),
  lit("warm", 1, -3.6, 6.7, 13),
  lit("warm", 0.9, -8.8, 6.6, 8.6),
  lit("warm", 0.9, -3, 6.6, 9),
  lit("red", 0.9, -10.4, 6.6, 16.2),
  lit("warm", 0.9, -3.6, 6.6, 16.6),
  // La blanchisserie
  lit("pale", 1.3, -27.8, 3, 8.2),
  lit("pale", 1.2, -21.4, 3, 12.6),
  lit("pale", 1, -28.6, 3, 13.4),
  // Le garage
  lit("warm", 1.6, 11.6, 5.6, -10),
  lit("warm", 1.6, 18, 5.6, -11.4),
  lit("pale", 1.1, 16.4, 3, -17.6),
  lit("warm", 1, 18, 6.6, -17.6),
  lit("warm", 0.7, 11.25, -0.5, -15.7),
  // Les pompes funèbres et la réserve
  lit("green", 0.9, 12, 2.9, 8),
  lit("warm", 0.9, 9.4, 1.6, 9.6),
  lit("warm", 1, 20, 2.9, 7.4),
  // Le bar
  lit("pink", 1.4, 10.4, 3, 14.2),
  lit("warm", 0.9, 13.7, 2.6, 13.2),
  lit("warm", 0.9, 17.2, 2.6, 12.8),
  lit("warm", 0.9, 20.8, 2.6, 13),
  lit("warm", 1.2, 19, 2.7, 17.2),
  lit("blue", 0.8, 14.2, 2.8, 17),
];

/** D'où sort la vapeur : plaques d'égout, puis bouches d'aération */
export const VENTS: readonly Point[] = [
  [4.4, D, -5.2],
  [-17.6, D, 0.3],
  [9.4, D, 0.4],
  [23.6, D, -0.4],
  [3.4, D, 8.4],
  [-16.8, 0, -13.2],
  [-16.6, 0, 20.4],
  [25.2, 0, 9.4],
  [-29.8, 0, 18.6],
];

const row = (
  kind: PropSpot["kind"],
  size: PropSpot["size"],
  from: Point,
  step: number,
  count: number,
): PropSpot[] =>
  Array.from({ length: count }, (_, i) => ({
    ...{ kind, size, x: from[0] + i * step, y: from[1], z: from[2] },
  }));
const one = (
  kind: PropSpot["kind"],
  size: PropSpot["size"],
  ...rest: [...Point, turn?: number]
): PropSpot => {
  const [x, y, z, turn] = rest;
  return { kind, x, y, z, size, turn };
};

const BOTTLE = [0.1, 0.34, 0.1] as const;
const LAMP = [0.26, 0.4, 0.26] as const;
const VASE = [0.24, 0.42, 0.24] as const;
const EAST = -Math.PI / 2;
/** Les chats du quartier, assis là d'où l'on voit tout (cats.ts) */
export const CATS: readonly Perch[] = [
  [-18.5, 1.1, -8.1, 1.4],
  [-20.5, 1.1, 22.1, 2.6],
  [-26.9, 4.65, -5.2, 0.2],
  [-2.7, 1.68, 2, 0.6],
  [-9.2, 8.45, 5.2, 3.1],
  [20.4, 1.1, -20.5, 0.4],
  [27.5, 1.1, 16.6, -1.6],
  [16.4, 4.65, 5.2, 3.1],
  [-24.7, 1.3, 10.3, 0.8],
  [-12, 4.39, 17.5, 2.2],
];
const props: PropSpot[] = [
  // Le bar : trois rangées au mur, et celles qui traînent sur le comptoir
  ...row("bottle", BOTTLE, [16.9, 1.37, 18], 0.34, 13),
  ...row("bottle", BOTTLE, [17.05, 1.87, 18], 0.34, 12),
  ...row("bottle", BOTTLE, [16.9, 2.37, 18], 0.34, 13),
  one("bottle", BOTTLE, 17, 1.27, 15.9),
  one("bottle", BOTTLE, 18.7, 1.27, 16.1),
  one("bottle", BOTTLE, 21.2, 1.27, 15.95),
  one("lamp", LAMP, 16.3, 1.3, 16),
  ...[
    [13.6, 13.2],
    [13.8, 16],
    [17.2, 12.6],
    [20.6, 13],
  ].flatMap(([x, z]) => [
    one("lamp", LAMP, x!, 1.05, z!),
    one("bottle", BOTTLE, x! + 0.35, 1.02, z! - 0.25),
  ]),
  one("vase", VASE, 9.2, 1.66, 15.4),
  // Les pompes funèbres : des fleurs, toujours des fleurs
  one("vase", VASE, 10.7, 1.31, 9.65),
  one("vase", VASE, 9.6, 1.06, 6.5),
  one("vase", VASE, 15, 1.06, 7.2),
  one("plant", [0.6, 1.1, 0.6], 15.6, 0.55, 9.9),
  one("plant", [0.6, 1.1, 0.6], 8.8, 0.55, 5.8),
  one("frame", [0.7, 0.9, 0.06], 12, 1.9, 10.55, 0),
  // La banque
  one("lamp", LAMP, -12.4, 1.3, -11.4),
  one("lamp", LAMP, -8.6, 1.3, -11.4),
  one("lamp", LAMP, -3, 1.3, -11.4),
  one("lamp", LAMP, -6.1, U + 1.1, -17.9),
  one("frame", [1.1, 1.4, 0.06], -4.4, U + 1.8, -19.55, Math.PI),
  one("frame", [0.9, 0.7, 0.06], -2.6, U + 1.8, -19.55, Math.PI),
  one("plant", [0.6, 1.1, 0.6], -13.1, 0.55, -7.9),
  one("plant", [0.6, 1.1, 0.6], -1, 0.55, -7.9),
  // L'hôtel
  one("lamp", LAMP, -4.5, 1.3, 8.9),
  one("vase", VASE, -10.4, 1.06, 9.6),
  one("bottle", BOTTLE, -9.2, 1.02, 15.5),
  one("bottle", BOTTLE, -8.8, 1.02, 15.8),
  one("frame", [0.06, 0.7, 0.9], -0.45, 1.9, 11.1, -EAST),
  one("lamp", LAMP, -1, U + 1.3, 11.2),
  one("lamp", LAMP, -8.5, U + 1.3, 18.2),
  one("frame", [0.9, 0.7, 0.06], -9.8, U + 1.7, 12.15, Math.PI),
  one("frame", [0.7, 0.9, 0.06], -11, U + 1.7, 13.85, 0),
  one("frame", [0.7, 0.9, 0.06], -5, U + 1.7, 13.85, 0),
  one("bottle", BOTTLE, -2.9, 1.07, 15.6),
  // La blanchisserie, le garage
  one("bottle", BOTTLE, -26, 1.47, 10.3),
  one("lamp", LAMP, -22.2, 1.3, 7.8),
  one("bottle", BOTTLE, 17.4, 1.22, -19.2),
  one("bottle", BOTTLE, 20.4, 1.22, -19.2),
  one("lamp", LAMP, 19.9, U + 1.1, -17.7),
  // Sur les meubles de l'audit de Noël : bureaux, étal de brosses, partie d'échecs
  one("lamp", LAMP, -5, 1, -19.4),
  one("lamp", LAMP, -13.3, U + 0.98, 14.5),
  one("bottle", BOTTLE, -5.2, U + 0.97, 6.85),
  one("bottle", BOTTLE, -25.62, U + 0.89, -6.78),
  one("plant", [0.6, 1.1, 0.6], -9, 0.55, 5.8),
  one("plant", [0.6, 1.1, 0.6], -5.2, U + 0.55, -19.2),
];

/**
 * Bourbon Alley, une nuit d'après la pluie dans les années trente : un carrefour,
 * quatre pâtés d'immeubles percés de ruelles, et des toits reliés par des planches.
 * Tout est dessiné par design/alley/alley.py.
 */
export const ALLEY: Room = {
  id: "alley",
  climb: 0.5,
  spawn: facing(-29.6, 0, -4),
  areas: [
    { x: -2.3, y: -0.16, z: -2.3 },
    { x: 16.8, y: 3.8, z: 9.3 },
    { x: 3.3, y: -0.16, z: -19.8 },
  ],
  bases: [
    { x: -21.75, y: 0, z: -20.75 },
    { x: 24.75, y: 0, z: -9.75 },
  ],
  cars,
  cats: CATS,
  spawns: [
    facing(-29.6, 0, -4),
    facing(22.4, 0, 22),
    facing(24.4, 0, -22.2),
    facing(-30.8, 0, 17.4),
    facing(-2.4, U, 9.6),
    facing(-17, 0, -22),
    facing(15.4, U, 17),
    facing(-11, U, -17.4),
    facing(19.4, 0, -13.6),
    facing(-20.4, 0, 6.6),
    facing(30, 0, -4),
    facing(0.8, 0, 18),
  ],
  pickups: [
    // Derrière le comptoir du bar, dans le coffre et sur la mezzanine
    { x: 19, y: 0, z: 17.2, gives: PAIR },
    { x: -12.4, y: 0, z: -17, gives: PAIR },
    { x: 17.4, y: U, z: -17.6, gives: BOW },
    // Sur le toit de l'hôtel, dans la fosse, à la blanchisserie
    { x: -7.6, y: T, z: 17.6, gives: SLING },
    { x: 11.25, y: PIT, z: -13.4, gives: PAIR },
    { x: -28.2, y: 0, z: 12.6, gives: SLING },
    // Chambre 14, au fond de la cour et entre les cercueils
    { x: -4.2, y: U, z: 17.4, gives: BOW },
    { x: -28, y: 0, z: -21, gives: PAIR },
    { x: 12, y: 0, z: 7, gives: SLING },
  ],
  kits: [
    { x: 4, y: D, z: 2.4, gives: "health" },
    { x: -7.4, y: 0, z: -12.8, gives: "health" },
    { x: -10.6, y: 0, z: 13.8, gives: "health" },
    { x: 15.4, y: 0, z: 14.4, gives: "health" },
    { x: 15.4, y: 0, z: -13.4, gives: "health" },
    { x: 26, y: 0, z: 5.6, gives: "health" },
    { x: -26, y: U, z: -12.6, gives: "armor" },
    { x: 12.6, y: U, z: 13.4, gives: "armor" },
    { x: -26.6, y: T, z: 7, gives: "armor" },
  ],
  targets: [],
  panes,
  props,
  bar: {
    name: "au bar qui n’existe pas",
    min: [8.4, -0.1, 11],
    max: [23.6, 3.4, 18.6],
  },
  blocks: [
    ...m.blocks,
    edge("fence", [-34, 0, -25], [34, 16, -24]),
    edge("fence", [-34, 0, 24], [34, 16, 25]),
    edge("fence", [-34, 0, -24], [-33, 16, 24]),
    edge("fence", [33, 0, -24], [34, 16, 24]),
    // (au bout des rues, et au-dessus des toits d'en face)
    edge("fence", [-33, 0, -5], [-32, 16, 5]),
    edge("fence", [32, 0, -5], [33, 16, 5]),
    edge("fence", [0, 0, -24], [8, 16, -23]),
    edge("fence", [0, 0, 23], [8, 16, 24]),
    ...(
      [
        [-90, -90, 90, -25],
        [-90, 25, 90, 90],
        [-90, -25, -34, 25],
        [34, -25, 90, 25],
      ] as const
    ).map(([x0, z0, x1, z1]) => edge("beyond", [x0, -1, z0], [x1, D, z1])),
  ],
};
