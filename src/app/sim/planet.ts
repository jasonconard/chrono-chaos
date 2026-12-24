import { Masonry } from "./masonry";
import { Block, Room, facing } from "./room";
import { BOW, PAIR, SLING } from "./weapon";

/** Les sols : le ravin, le désert, le plateau, le toit du bunker, le pont, l'arche (m) */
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
// (ses parois avancent et reculent)
m.fill("rock", [-24.6, R, 15], [-20.4, 0, 15.8])
  .fill("rock", [-17.5, R, 19.2], [-14, 0, 20])
  .fill("rock", [-12, R, 22.2], [-7.5, 0, 23])
  .fill("rock", [9.5, R, 21.9], [12, 0, 23])
  .fill("rock", [21.5, R, 18.2], [26.5, 0, 19])
  .fill("rock", [26, R, 14], [29, 0, 14.7]);

// ---- la falaise qui ferme le sud, et deux rochers dans les angles
m.fill("rock", [-45, 0, 23.5], [45, 6, 27.5])
  .fill("rock", [-42, 0, -21], [-37, 3, -17.5])
  .fill("rock", [36, 0, -21], [40, 3, -17.5]);
// (des contreforts à son pied, des sommets inégaux : on n'y monte pas)
m.fill("rock", [-36, 0, 22.5], [-29, 3.4, 23.5])
  .fill("rock", [-22, 0, 22.7], [-17, 6, 23.5])
  .fill("rock", [16, 0, 22.4], [21, 4, 23.5])
  .fill("rock", [31, 0, 22.6], [38, 6, 23.5])
  .fill("rock", [-40, 6, 24.6], [-30, 8.2, 27.5])
  .fill("rock", [-22, 6, 24.8], [-9, 7.4, 27.5])
  .fill("rock", [2, 6, 24.5], [16, 8.8, 27.5])
  .fill("rock", [24, 6, 24.8], [38, 7.6, 27.5])
  .fill("rock", [-41, 3, -20.4], [-38.4, 4.6, -18])
  .fill("rock", [37, 3, -20.4], [39, 5, -18.2]);

// ---- le plateau, au nord : trois rampes et des rochers
m.fill("rock", [-28, 0, -27.5], [26, P, -16])
  .stairs("x+", "rock", [-34, 0, -24], [-28, P, -19])
  .stairs("x-", "rock", [26, 0, -24], [32, P, -19])
  .stairs("z-", "rock", [-12, 0, -16], [-8.5, P, -10.5])
  .fill("rock", [-21, P, -21], [-18, P + 1.9, -18.5])
  .fill("rock", [-13, P, -25.5], [-10.5, P + 1.2, -22])
  .fill("rock", [9, P, -20], [12, P + 1.9, -17.4])
  .fill("rock", [18, P, -25], [20.5, P + 1.2, -21.5]);
// (son bord n'est pas droit)
m.fill("rock", [-26, 0, -16], [-21.6, 1.6, -15.2])
  .fill("rock", [-18.6, 0, -16], [-15, P, -15])
  .fill("rock", [4.6, 0, -16], [8.4, P, -14.9])
  .fill("rock", [14, 0, -16], [18.5, 1.7, -15])
  .fill("rock", [21.5, 0, -16], [26, P, -15.3]);

// ---- l'arche : on y monte du plateau et du sable, on passe dessous
m.fill("rock", [-3, A - 0.8, -16], [3, A, 5])
  .stairs("z+", "rock", [-3, P, -21], [3, A, -16])
  .fill("rock", [-3, 0, 5], [3, A, 10])
  .stairs("x-", "rock", [3, 0, 7], [10.5, A, 10])
  .fill("rock", [-1.2, A, -4.5], [1.2, A + 2.2, -2])
  .fill("rock", [-3, A, 1.5], [-1.4, A + 1.1, 3.5])
  .fill("rock", [1.4, A, -11.5], [3, A + 1.1, -9.5]);
// (sa voûte s'épaissit vers ses deux pieds)
m.fill("rock", [-3, 3.5, -16], [3, A - 0.8, -14.4])
  .fill("rock", [-3, 2.6, -16], [3, 3.5, -15.3])
  .fill("rock", [-3, 3.5, 3.4], [3, A - 0.8, 5])
  .fill("rock", [-3, 2.6, 4.2], [3, 3.5, 5]);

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

// ---- ce qui meuble : design/planet/planet.py y pose un modèle chacun
// (le vaisseau : pilotage, machines, soute, tuyère du sud, côtes du pont)
m.fill("crate", [-34.4, 0, -11.6], [-29.6, 1.1, -10.6])
  .fill("crate", [-32.6, 0, -9.7], [-31.5, 1.2, -8.7])
  .fill("crate", [-29.1, 0, 1], [-28.4, 1.1, 3])
  .fill("crate", [-35.6, 0, 7], [-34, 3.4, 9.6])
  .fill("crate", [-43.6, 0, 5], [-42.2, 1.5, 9])
  .fill("crate", [-37.2, 0, -3], [-36, 1.2, 2.6])
  .fill("crate", [-41.4, 0, 10], [-40, 1.6, 11.2])
  .fill("crate", [-36, 0, 10], [-34.4, 2.2, 11.6]);
for (const z of [-10.5, -6.5, 4.5, 8.5]) {
  m.fill("crate", [-44, S, z - 0.25], [-43.5, S + 2.4, z + 0.25]);
}
// (le bunker : garde, dortoir, sous-sol, toit, abords)
m.fill("crate", [32.6, 0, 8.7], [34.6, 1, 9.6])
  .fill("crate", [28.4, 0, 3], [29.2, 0.5, 5.4])
  .fill("crate", [42.4, 0, -10.6], [43.6, 1.5, -8])
  .bars([38, 0, -5.4], [39.6, 0.7, -4])
  .fill("crate", [38, 0.7, -5.4], [39.6, 0.8, -4])
  .fill("crate", [36.4, 0, 8.9], [38.8, 1.9, 9.6])
  .fill("crate", [39.2, R, 6.4], [40.6, R + 1.4, 8])
  .fill("crate", [33, R, 6.8], [35, R + 1.1, 8])
  .fill("crate", [33, B, 3], [34.2, B + 0.9, 4.2])
  .fill("crate", [25.2, 0, 1.2], [26, 0.95, 3.6])
  .bars([23, 0, -10], [24.2, 1.1, -8.8])
  .bars([19.6, 0, 10.6], [20.8, 1.1, 11.8]);

/** Un meuble à étages : il arrête les corps, et les balles à ces hauteurs seulement */
const tiers = (
  [x0, y0, z0]: Block["min"],
  [x1, y1, z1]: Block["max"],
  full: readonly (readonly [from: number, to: number])[],
) => {
  let at = y0;
  for (const [from, to] of full) {
    if (y0 + from > at) {
      m.bars([x0, at, z0], [x1, y0 + from, z1]);
    }
    at = y0 + to;
    m.fill("crate", [x0, y0 + from, z0], [x1, at, z1]);
  }
  if (y1 > at) {
    m.bars([x0, at, z0], [x1, y1, z1]);
  }
};
// (les lits superposés : deux matelas)
for (const [x, z] of [
  [42.5, -6.6],
  [42.5, -3.6],
  [35.4, -4.2],
] as const) {
  tiers(
    [x, 0, z],
    [x + 1.1, 1.7, z + 2],
    [...[[0.34, 0.6] as const, [1.18, 1.44] as const]],
  );
}
// (les étagères : les planches et ce qui est dessus)
const SHELVES = [
  [0, 0.34],
  [0.66, 0.92],
  [1.23, 1.5],
  [1.8, 1.9],
] as const;
tiers([29.5, 0, -10.6], [33, 1.9, -10], SHELVES);
tiers([33.4, R, -1], [35.2, R + 1.9, -0.4], SHELVES);
tiers(
  [34.4, 0, -1.5],
  [35, 1.9, 1.5],
  [...[[0, 0.72] as const, [0.97, 1.22] as const, [1.84, 1.9] as const]],
);
// (ce qui occupe les gardes : la carte en sable, le distributeur, le vélo ; en bas,
// la citerne, le concours de châteaux et des caisses)
tiers([30.8, 0, 2.6], [32.8, 0.9, 4], [[0.64, 0.9]]);
tiers([35.4, R, 7.2], [38, R + 0.9, 8], [[0.3, 0.9]]);
m.bars([40.7, 0, 5.4], [41.5, 1.1, 7.2])
  .fill("crate", [42.8, 0, 0.2], [43.6, 1.9, 1.4])
  .fill("crate", [29.4, R, -1], [31.2, R + 1.9, 0.8])
  .fill("crate", [34.6, R, 2.6], [36, R + 1.2, 4.2]);
// (les cairns, au pied des rampes ; les poteaux des panneaux)
for (const [x, z] of [
  ...([
    [-34.2, -18.6],
    [-34.2, -24.4],
    [32.2, -18.6],
    [32.2, -24.4],
    [-12.4, -10.3],
    [-8.1, -10.3],
    [10.8, 6.7],
  ] as const),
  ...([
    [10.8, 10.3],
    [-38.3, 14.6],
    [-38.3, 20.4],
    [-2.4, 10.6],
    [1.5, 10.6],
    [21.2, 6.1],
    [21.2, 9.5],
  ] as const),
]) {
  m.fill("crate", [x - 0.25, 0, z - 0.25], [x + 0.25, 0.9, z + 0.25]);
}
for (const [x, z] of [
  [5.91, 11.42],
  [4.89, 11.78],
  [-39.09, 21.25],
  [-39.91, 21.95],
] as const) {
  m.fill("crate", [x - 0.07, 0, z - 0.07], [x + 0.07, 2.5, z + 0.07]);
}
// (le sable monte contre leurs murs)
m.stairs("z+", "sand", [28.6, 0, -13], [35, 1.3, -11])
  .stairs("x+", "sand", [26.4, 0, -11], [28, 1, -8.8])
  .stairs("z+", "sand", [-38, 0, -14.2], [-30.5, 1.5, -12])
  .stairs("z-", "sand", [-33.4, 0, 10], [-28.4, 1.1, 11.8]);
// (le désert : rochers, cristaux, troncs, et une bête très morte)
m.fill("rock", [13.2, 0, -12.2], [14.8, 1, -11])
  .fill("rock", [-16.5, 0, 8.6], [-14.9, 1.1, 10])
  .fill("rock", [20.4, 0, -12.6], [22, 1.2, -11.2])
  .fill("crate", [-14, R, 21.6], [-12.6, R + 1.3, 23])
  .fill("crate", [31.4, R, 17.6], [33, R + 1.2, 19])
  .fill("crate", [-18, P, -20.6], [-17.2, P + 1, -19.4])
  .fill("crate", [15.6, 0, -8.6], [16.1, 3.4, -8.1])
  .fill("crate", [-5.6, 0, -12.6], [-5.1, 3.4, -12.1])
  .fill("crate", [-26.8, 0, 12.4], [-26.3, 3, 12.9])
  .fill("crate", [35, 0, -26.35], [36.1, 0.7, -25.45])
  .fill("crate", [36.1, 0, -26.9], [37.2, 1.5, -24.9]);
for (const x of [38.6, 40.2, 41.8]) {
  m.fill("crate", [x - 0.18, 0, -24.5], [x + 0.18, 1.7, -24.1]).fill(
    ...(["crate", [x - 0.18, 0, -27.3], [x + 0.18, 1.7, -26.9]] as const),
  );
}

type Point = Block["min"];
const edge = (
  kind: NonNullable<Block["edge"]>,
  min: Point,
  max: Point,
): Block => ({ look: "sand", min, max, hidden: true, edge: kind });

/** La Planète K : un canyon, un vaisseau tombé à l'ouest, un bunker à l'est */
export const PLANET: Room = {
  id: "planet",
  climb: 0.4,
  // (du pont du vaisseau et de l'arche, on saute au sol)
  leap: 4.2,
  // (on saute à près de deux mètres)
  gravity: 11,
  storms: true,
  // Sur le toit du bunker, face au désert
  turret: { x: 32.1, y: B, z: -1, yaw: Math.PI / 2, gun: [31, B + 1.15, -1] },
  spawn: facing(-41, 0, -9),
  areas: [
    // Sous l'arche, le vaisseau, le bunker
    { x: 0, y: 0, z: 0.5 },
    { x: -32, y: 0, z: -5 },
    { x: 32, y: 0, z: -5 },
  ],
  bases: [
    { x: -13.25, y: 0, z: -9.25 },
    { x: 28.25, y: 0, z: 12.25 },
  ],
  spawns: [
    facing(-41, 0, -9),
    facing(41, 0, -8),
    facing(-31, 0, 7.6),
    facing(31, 0, 7.6),
    facing(-43.4, 0, 12),
    facing(38, R, 6),
    facing(-40.4, S, -1.4),
    facing(41, B, -3),
    facing(-43, 0, -24.6),
    facing(43.6, 0, -14),
    facing(-29.5, R, 16),
    facing(31.2, R, 11.6),
  ],
  pickups: [
    // Le pont du vaisseau, le toit du bunker, le haut de l'arche
    { x: -32.5, y: S, z: 5, gives: BOW },
    { x: 32.6, y: B, z: -8, gives: PAIR },
    { x: 0, y: A, z: -7.5, gives: SLING },
    // Le milieu du ravin, les deux bouts du plateau
    { x: -5, y: R, z: 20, gives: PAIR },
    { x: 15, y: P, z: -23.6, gives: BOW },
    { x: -15, y: P, z: -19.5, gives: PAIR },
    // Le ravin à l'est, la soute, le dortoir
    { x: 24, y: R, z: 16.5, gives: SLING },
    { x: -39.5, y: 0, z: 0, gives: PAIR },
    { x: 38, y: 0, z: 5, gives: BOW },
  ],
  kits: [
    { x: -20, y: 0, z: -1, gives: "health" },
    { x: 20, y: 0, z: -0.5, gives: "health" },
    { x: 0, y: A, z: 7.6, gives: "armor" },
    { x: -26, y: R, z: 17.5, gives: "health" },
    { x: 31, y: R, z: 3, gives: "health" },
    { x: -3, y: P, z: -25, gives: "armor" },
  ],
  targets: [],
  blocks: [
    ...m.blocks,
    edge("fence", [-46, 0, -28.5], [46, 16, -27.5]),
    edge("fence", [-46, 0, 27.5], [46, 16, 28.5]),
    edge("fence", [-46, 0, -27.5], [-45, 16, 27.5]),
    edge("fence", [45, 0, -27.5], [46, 16, 27.5]),
    ...(
      [
        [-110, -90, 110, -27.5],
        [-110, 27.5, 110, 90],
        [-110, -27.5, -45, 27.5],
        [45, -27.5, 110, 27.5],
      ] as const
    ).map(([x0, z0, x1, z1]) => edge("beyond", [x0, -1, z0], [x1, 0, z1])),
  ],
};
