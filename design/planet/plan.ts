import { Masonry } from "../../src/app/sim/masonry";
import type { Block } from "../../src/app/sim/room";

/** Ébauche de la planète : les volumes du plan, avant de bâtir la vraie carte */

/** Le ravin, le désert, le plateau, le toit du bunker, le pont du vaisseau, l'arche */
export const LEVELS = {
  ...{ ravine: -3, ground: 0, mesa: 2.6, roof: 3.6, deck: 3.8, arch: 5.2 },
} as const;
const { ravine: R, mesa: P, roof: B, deck: S, arch: A } = LEVELS;

const m = new Masonry();
m.fill("sand", [-45, -4, -27.5], [45, 0, 27.5]);

// ---- le ravin, en trois coudes ; il monte vers le moteur, l'arche et le bunker
m.carve([-32, R, 15], [-10, 0, 20])
  .carve([-14, R, 17], [12, 0, 23])
  .carve([8, R, 14], [33, 0, 19])
  .stairs("x-", "sand", [-38, R, 15], [-32, 0, 20])
  .stairs("z-", "rock", [-2, R, 11], [1, 0, 17])
  .fill("rock", [-22, R, 17.4], [-19.5, R + 1.4, 20])
  .fill("rock", [-8.4, R, 17], [-5.4, 0, 19.8])
  .fill("rock", [4.4, R, 19.6], [7.4, 0, 23])
  .fill("rock", [17, R, 14], [19.5, R + 1.4, 16.4]);

// ---- la falaise qui ferme le sud, et deux rochers dans les angles
m.fill("rock", [-45, 0, 23.5], [45, 6, 27.5])
  .fill("rock", [-42, 0, -21], [-37, 3, -17.5])
  .fill("rock", [36, 0, -21], [40, 3, -17.5]);

// ---- le plateau, au nord : trois rampes et des rochers
m.fill("rock", [-28, 0, -27.5], [26, P, -16])
  .stairs("x+", "rock", [-34, 0, -24], [-28, P, -19])
  .stairs("x-", "rock", [26, 0, -24], [32, P, -19])
  .stairs("z-", "rock", [-12, 0, -16], [-8.5, P, -10.5])
  .fill("rock", [-21, P, -21], [-18, P + 1.9, -18.5])
  .fill("rock", [-13, P, -25.5], [-10.5, P + 1.2, -22])
  .fill("rock", [9, P, -20], [12, P + 1.9, -17.4])
  .fill("rock", [18, P, -25], [20.5, P + 1.2, -21.5]);

// ---- l'arche : on y monte du plateau et du sable, on passe dessous
m.fill("rock", [-3, A - 0.8, -16], [3, A, 5])
  .stairs("z+", "rock", [-3, P, -21], [3, A, -16])
  .fill("rock", [-3, 0, 5], [3, A, 10])
  .stairs("x-", "rock", [3, 0, 7], [10.5, A, 10])
  .fill("rock", [-1.2, A, -4.5], [1.2, A + 2.2, -2])
  .fill("rock", [-3, A, 1.5], [-1.4, A + 1.1, 3.5])
  .fill("rock", [1.4, A, -11.5], [3, A + 1.1, -9.5]);

// ---- le vaisseau : deux salles, un pont dessus, un moteur vers le ravin
m.fill("siding", [-44, 0, -12], [-28, S, 10])
  .carve([-43.6, 0, -11.6], [-28.4, 3.4, 9.6])
  .fill("siding", [-36, 0, -11.6], [-35.6, 3.4, 9.6])
  .carve([-36, 0, -6.5], [-35.6, 2.6, -4.3])
  .carve([-36, 0, 4], [-35.6, 2.6, 6.2])
  .fill("siding", [-35.6, 0, -0.6], [-28.4, 3.4, -0.2])
  .carve([-33, 0, -0.6], [-30.8, 2.6, -0.2])
  .carve([-28.4, 0, -6], [-28, 2.9, -2])
  .carve([-28.4, 0, 4], [-28, 2.6, 6.4])
  .carve([-41, 0, -12], [-38.8, 2.6, -11.6])
  .carve([-40, 0, 9.6], [-36, 3, 10])
  .stairs("z+", "siding", [-43.6, 0, -3], [-41.6, S, 3])
  .stairs("x-", "siding", [-28, 0, -11.8], [-21.5, S, -9.4])
  .fill("siding", [-28.4, S, -9.4], [-28, S + 0.85, 10])
  .fill("siding", [-39, S, -4], [-35.4, S + 2.5, 1.5]);

// ---- le bunker : salle de garde, dortoir, sous-sol vers le ravin, toit et tourelle
m.fill("wall", [28, 0, -11], [44, B, 10])
  .carve([28.4, 0, -10.6], [43.6, 3.2, 9.6])
  .fill("wall", [35, 0, -10.6], [35.4, 3.2, 9.6])
  .carve([35, 0, -7], [35.4, 2.6, -4.8])
  .carve([35, 0, 5], [35.4, 2.6, 7.2])
  .carve([28, 0, -2], [28.4, 2.6, 0.4])
  .carve([28, 1.1, -8.5], [28.4, 1.9, -4.5])
  .carve([28, 1.1, 2.6], [28.4, 1.9, 5.8])
  .carve([38, 0, -11], [40.2, 2.6, -10.6])
  .carve([29.4, R, -1], [40.6, -0.4, 8])
  .carve([29.8, R, 8], [32.6, -0.4, 14])
  .stairs("x+", "wall", [35.6, R, -0.8], [40.6, 0, 1.2])
  .stairs("z-", "wall", [41.6, 0, 3.4], [43.6, B, 9])
  .stairs("x+", "sand", [21.5, 0, 6.4], [28, B, 9.2])
  .fill("wall", [28, B, -11], [28.4, B + 0.85, 6.4])
  .fill("wall", [30.4, B, -1.6], [31.6, B + 0.9, -0.4])
  .fill("wall", [37, B, -5], [39.6, B + 2.2, -1]);

// ---- les débris du vaisseau, puis les rochers et les caisses du bunker
m.fill("siding", [-22.5, 0, -7], [-17.5, 2.6, -4.4])
  .fill("siding", [-18, 0, 3], [-12, 1.2, 5])
  .fill("siding", [-24, 0, 9], [-20, 1.8, 11.6])
  .fill("siding", [-10, 0, -4.4], [-7.6, 2.4, -0.6])
  .fill("rock", [8, 0, -9], [12, 3, -6])
  .fill("rock", [7, 0, 0], [9.4, 1.2, 3])
  .fill("crate", [15, 0, 1.6], [18.4, 1.2, 4])
  .fill("rock", [18, 0, -6.6], [21, 2.4, -3.4])
  .fill("crate", [13, 0, 9.4], [16, 1.8, 11.6]);

const fence = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "rock", min, max, hidden: true, edge: "fence" },
});
export const BLOCKS: readonly Block[] = [
  ...m.blocks,
  fence([-46, -4, -28.5], [46, 14, -27.5]),
  fence([-46, -4, 27.5], [46, 14, 28.5]),
  fence([-46, -4, -27.5], [-45, 14, 27.5]),
  fence([45, -4, -27.5], [46, 14, 27.5]),
];

/** A : sous l'arche, où attend le sablier ; B : le vaisseau ; C : le bunker */
export const AREAS = [
  { x: 0, y: 0, z: 0.5 },
  { x: -32, y: 0, z: -5 },
  { x: 32, y: 0, z: -5 },
] as const;

type Place = readonly [x: number, y: number, z: number];
export const SPAWNS: readonly Place[] = [
  ...([
    [-41, 0, -9],
    [-31, 0, 7.6],
    [-42, 0, 18],
    [-30, S, -7],
    [-43, 0, -24.6],
    [-29.5, R, 16],
  ] as const),
  ...([
    [41, 0, -8],
    [31, 0, 7.6],
    [38, R, 6],
    [41, B, -9],
    [42.6, 0, -24.6],
    [31.2, R, 11.6],
  ] as const),
];
export const WEAPONS: readonly (Place & { length: 3 })[] = [
  [-32.5, S, 5],
  [32.6, B, -8],
  [0, A, -7.5],
  [-5, R, 20],
  [15, P, -23.6],
  [-15, P, -19.5],
  [38, 0, 5],
  [-39.5, 0, 0],
  [24, R, 16.5],
];
export const KITS: readonly Place[] = [
  [-20, 0, -1],
  [20, 0, -0.5],
  [0, A, 7.6],
  [-26, R, 17.5],
  [31, R, 3],
  [-3, P, -25],
];
