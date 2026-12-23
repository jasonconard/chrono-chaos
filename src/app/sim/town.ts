import { Block, Room, facing } from "./room";
import { BOW, PAIR, SLING } from "./weapon";

type Point = [x: number, y: number, z: number];

const box = (
  look: Block["look"],
  min: Point,
  max: Point,
  more: Pick<Block, "rise" | "tint"> = {},
): Block => ({ look, min, max, ...more });

/** Une porte ou une fenêtre : de `from` à `to`, entre deux hauteurs */
interface Hole {
  readonly from: number;
  readonly to: number;
  readonly sill?: number;
  readonly top: number;
}

/** Épaisseur des murs : le minimum pour ne jamais être traversés */
const THICK = 0.35;

/** Un mur le long de x ou de z, découpé autour de ses ouvertures (de gauche à droite) */
function wall(
  along: "x" | "z",
  [from, to]: [number, number],
  at: number,
  [low, high]: [number, number],
  tint: string,
  holes: readonly Hole[] = [],
): Block[] {
  const part = (a: number, b: number, y0: number, y1: number): Block =>
    along === "x"
      ? box("siding", [a, y0, at], [b, y1, at + THICK], { tint })
      : box("siding", [at, y0, a], [at + THICK, y1, b], { tint });
  const blocks: Block[] = [];
  let edge = from;
  for (const hole of holes) {
    blocks.push(part(edge, hole.from, low, high));
    blocks.push(part(hole.from, hole.to, hole.top, high));
    if (hole.sill !== undefined) {
      blocks.push(part(hole.from, hole.to, low, hole.sill));
    }
    edge = hole.to;
  }
  return [...blocks, part(edge, to, low, high)];
}

const pane = (from: number, to: number): Hole => ({
  ...{ from, to, sill: 1.15, top: 2.35 },
});

const TINT = {
  saloon: "#c65f4a",
  sheriff: "#7f9db0",
  barn: "#a8523c",
  store: "#8fa56e",
  bank: "#f2dfb8",
  cliff: "#d98a55",
  coach: "#d9a441",
} as const;

const ground: Block[] = [
  box("sand", [-16, -0.5, -12.5], [16, 0, 12.5]),
  // La falaise tout autour
  box("stone", [-17, 0, -13.5], [17, 5, -12.5], { tint: TINT.cliff }),
  box("stone", [-17, 0, 12.5], [17, 5, 13.5], { tint: TINT.cliff }),
  box("stone", [-17, 0, -12.5], [-16, 5, 12.5], { tint: TINT.cliff }),
  box("stone", [16, 0, -12.5], [17, 5, 12.5], { tint: TINT.cliff }),
];

const street: Block[] = [
  // La diligence coupe la rue en deux
  box("siding", [1.5, 0, -0.9], [5, 2.4, 0.9], { tint: TINT.coach }),
  // Le puits, la charrette et l'abreuvoir
  box("stone", [-7.2, 0, -0.2], [-5.8, 1, 1.2]),
  box("plank", [-13.4, 0, 0.2], [-11.4, 1.15, 1.6]),
  box("plank", [-3.2, 0, 2.3], [-1.4, 0.8, 3]),
  box("crate", [8.6, 0, -1.2], [9.6, 1, -0.2]),
  box("crate", [9.6, 0, -1.2], [10.6, 1, -0.2]),
  box("crate", [9.1, 1, -1.2], [10.1, 2, -0.2]),
  box("crate", [13.4, 0, -1], [14.6, 1.2, 0.2]),
];

/** L'épicerie : pleine, avec un toit-terrasse au-dessus de la rue */
const store: Block[] = [
  box("siding", [-16, 0, -12.5], [-10.4, 2.4, -5], { tint: TINT.store }),
  box("plank", [-16, 0, -5], [-14.6, 2.4, -3.7]),
  box("plank", [-14.6, 0, -5], [-9.8, 2.4, -3.7], { rise: "x-" }),
  box("siding", [-14.6, 2.4, -5.4], [-13, 3.35, -5], { tint: TINT.store }),
  box("siding", [-12, 2.4, -5.4], [-10.4, 3.35, -5], { tint: TINT.store }),
];

/** Le saloon : le cœur de la ville, avec quatre entrées et deux fenêtres */
const saloon: Block[] = [
  box("plank", [-8, 0, -10], [2, 0.2, -4]),
  box("plank", [-8, 0, -4], [10.4, 0.2, -2.6]),
  ...wall("x", [-8, 2], -4.35, [0.2, 3.2], TINT.saloon, [
    pane(-7, -5.2),
    { from: -4, to: -2, top: 2.6 },
    pane(-0.9, 0.9),
  ]),
  ...wall("x", [-8, 2], -10, [0.2, 3.2], TINT.saloon, [
    { from: -1, to: 0.7, top: 2.6 },
  ]),
  ...wall("z", [-9.65, -4.35], -8, [0.2, 3.2], TINT.saloon, [
    { from: -7.1, to: -5.4, top: 2.6 },
  ]),
  ...wall("z", [-9.65, -4.35], 1.65, [0.2, 3.2], TINT.saloon, [
    { from: -7.3, to: -5.6, top: 2.6 },
  ]),
  box("plank", [-8, 3.2, -10], [2, 3.6, -4]),
  box("siding", [-8, 3.6, -4.35], [2, 5.2, -4], { tint: TINT.saloon }),
  // L'auvent, le comptoir, deux tables et le piano
  box("plank", [-8, 2.9, -4], [2, 3.1, -2.4]),
  box("plank", [-6.6, 0.2, -8], [-2.6, 1.35, -7.4]),
  box("plank", [-5.4, 0.2, -5.9], [-4.4, 1.15, -5.1]),
  box("plank", [-0.9, 0.2, -7.3], [0.1, 1.15, -6.3]),
  box("crate", [0.95, 0.2, -9.4], [1.65, 1.5, -8]),
];

const bank: Block[] = [
  box("stone", [4.4, 0, -10], [10.4, 4.4, -4], { tint: TINT.bank }),
  box("stone", [4.4, 4.4, -4.4], [10.4, 5.2, -4], { tint: TINT.bank }),
];

/** Le cimetière, au bout de la banque, et la ruelle du nord */
const graves: Block[] = [
  ...([-9.4, -7] as const).flatMap((z) => [
    box("stone", [11.6, 0, z], [12.5, 0.95, z + 0.4]),
    box("stone", [14, 0, z], [14.9, 0.95, z + 0.4]),
  ]),
  box("stone", [14, 0, -12.5], [16, 2.6, -11.2]),
  box("plank", [10.4, 0, -4.4], [12, 0.95, -4]),
  box("plank", [14, 0, -4.4], [16, 0.95, -4]),
  box("crate", [-5, 0, -12.5], [-4.2, 1, -11.7]),
  box("crate", [5.6, 0, -12.5], [6.4, 1, -11.7]),
];

const sheriff: Block[] = [
  box("plank", [-1.6, 0, 3.6], [5.4, 0.2, 5]),
  box("plank", [-1.6, 0, 5], [5.4, 0.2, 10.4]),
  ...wall("x", [-1.6, 5.4], 5, [0.2, 3], TINT.sheriff, [
    pane(-1, 0.3),
    { from: 1, to: 2.7, top: 2.5 },
    pane(3.4, 4.8),
  ]),
  ...wall("x", [-1.6, 5.4], 10.05, [0.2, 3], TINT.sheriff, [
    { from: 3, to: 4.7, top: 2.5 },
  ]),
  ...wall("z", [5.35, 10.05], -1.6, [0.2, 3], TINT.sheriff, [pane(7, 8.6)]),
  ...wall("z", [5.35, 10.05], 5.05, [0.2, 3], TINT.sheriff),
  box("plank", [-1.6, 3, 5], [5.4, 3.4, 10.4]),
  box("siding", [-1.6, 3.4, 5], [5.4, 4.5, 5.35], { tint: TINT.sheriff }),
  // Le bureau, et le mur de la cellule
  box("plank", [0, 0.2, 7.2], [1, 1.15, 8.8]),
  box("stone", [2, 0.2, 8.2], [2.4, 3, 10.05]),
];

/** La grange : on la traverse, avec du foin pour se cacher */
const barn: Block[] = [
  ...wall("x", [-13, -4], 4.6, [0, 4], TINT.barn, [
    { from: -10, to: -7, top: 3 },
  ]),
  ...wall("x", [-13, -4], 10.05, [0, 4], TINT.barn, [
    { from: -12, to: -10, top: 2.6 },
  ]),
  ...wall("z", [4.95, 10.05], -13, [0, 4], TINT.barn, [pane(6.6, 8.2)]),
  ...wall("z", [4.95, 10.05], -4.35, [0, 4], TINT.barn, [
    { from: 5.8, to: 7.8, top: 2.6 },
  ]),
  box("plank", [-13, 4, 4.6], [-4, 4.4, 10.4]),
  box("hay", [-6.4, 0, 8.6], [-4.35, 1.1, 10.05]),
  box("hay", [-5.4, 1.1, 8.9], [-4.35, 2.2, 10.05]),
  box("hay", [-12.65, 0, 4.95], [-11.4, 1.1, 6.2]),
  box("plank", [-8.8, 0, 7.4], [-8.4, 1.2, 10.05]),
  // Derrière, et sur le côté
  box("crate", [-16, 0, 6], [-15, 1, 7]),
  box("crate", [-7, 0, 11.7], [-6.2, 1, 12.5]),
];

/** Le château d'eau sur sa plateforme, et l'enclos */
const tower: Block[] = [
  box("plank", [12, 0, 7], [16, 1.8, 11]),
  box("plank", [7.6, 0, 8], [12, 1.8, 10], { rise: "x+" }),
  box("siding", [14.2, 1.8, 9.2], [16, 4.6, 11], { tint: TINT.coach }),
  box("plank", [7, 0, 4.6], [10, 0.95, 5]),
  box("plank", [12, 0, 4.6], [15, 0.95, 5]),
];

/**
 * L'arène des parties : une rue de western coupée par une diligence, des bâtiments
 * qu'on traverse et des ruelles pour contourner.
 */
export const TOWN: Room = {
  id: "town",
  spawn: facing(-14.5, 0, -1.8),
  spawns: [
    facing(-14.5, 0, -1.8),
    facing(14.8, 0, 11.8),
    facing(12.8, 0, -11.3),
    facing(-10.4, 0, 8.8),
    facing(0.3, 0, 11.5),
    facing(-9, 0, -11.3),
    facing(14.5, 0, 2.2),
    facing(-14.5, 0, 11.2),
  ],
  pickups: [
    // Derrière le comptoir, et sur la plateforme du château d'eau
    { x: -4.6, y: 0.2, z: -8.8, gives: PAIR },
    { x: 13.2, y: 1.8, z: 8.3, gives: PAIR },
    // Sur le toit de l'épicerie, d'où l'on voit toute la rue
    { x: -12.6, y: 2.4, z: -8, gives: BOW },
    { x: 3.7, y: 0.2, z: 8.2, gives: SLING },
  ],
  targets: [],
  blocks: [
    ...[ground, street, store, saloon, bank].flat(),
    ...[graves, sheriff, barn, tower].flat(),
  ],
};
