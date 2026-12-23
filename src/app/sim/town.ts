import { Block, Room, facing } from "./room";
import { BOW, PAIR, SLING } from "./weapon";

type Point = [x: number, y: number, z: number];

const box = (
  look: Block["look"],
  min: Point,
  max: Point,
  more: Pick<Block, "rise" | "hidden"> = {},
): Block => ({ look, min, max, ...more });

/** Porte les collisions d'un modèle du décor (design/town/) : jamais dessiné */
const model = (look: Block["look"], min: Point, max: Point): Block =>
  box(look, min, max, { hidden: true });

/** Ce que montre l'impact d'une balle sur les murs de chaque bâtiment */
const WALL = {
  ...{ saloon: "siding", sheriff: "stone", barn: "siding", bank: "stone" },
  ...{ church: "siding", forge: "plank", hotel: "siding", barber: "siding" },
} as const satisfies Record<string, Block["look"]>;

/** Une porte ou une fenêtre : de `from` à `to`, entre deux hauteurs */
interface Hole {
  readonly from: number;
  readonly to: number;
  readonly sill?: number;
  readonly top: number;
}

/** Épaisseur des murs : le minimum pour ne jamais être traversés */
const THICK = 0.35;

/**
 * Un mur le long de x ou de z, découpé autour de ses ouvertures (de gauche à droite).
 * Son dessin est dans design/town/buildings.py, avec les mêmes mesures.
 */
function wall(
  along: "x" | "z",
  [from, to]: [number, number],
  at: number,
  [low, high]: [number, number],
  look: Block["look"],
  holes: readonly Hole[] = [],
): Block[] {
  const part = (a: number, b: number, y0: number, y1: number): Block =>
    along === "x"
      ? model(look, [a, y0, at], [b, y1, at + THICK])
      : model(look, [at, y0, a], [at + THICK, y1, b]);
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

const door = (from: number, to: number): Hole => ({ from, to, top: 2.8 });

const ground: Block[] = [
  box("sand", [-24, -0.5, -18], [32, 0, 18]),
  // La falaise tout autour
  box("rock", [-25, 0, -19], [33, 6, -18]),
  box("rock", [-25, 0, 18], [33, 6, 19]),
  box("rock", [-25, 0, -18], [-24, 6, 18]),
  box("rock", [32, 0, -18], [33, 6, 18]),
];

const street: Block[] = [
  // La diligence, au milieu de la rue
  model("plank", [-1.4, 0, -1.2], [2.4, 2.4, 0.8]),
  // À l'ouest : le puits et l'abreuvoir
  model("stone", [-10.4, 0, 0], [-8.8, 1, 1.6]),
  model("plank", [-15.6, 0, -2.8], [-13.6, 0.8, -2]),
  box("crate", [-16.4, 0, 2.6], [-15.4, 1, 3.6]),
  // À l'est : un kiosque où l'on monte, la charrette et des caisses
  box("plank", [7, 0, -1.4], [12, 0.35, 2.6]),
  box("plank", [7.8, 0.35, -0.6], [11.2, 0.7, 1.8]),
  box("crate", [9, 0.7, 0.1], [10, 1.7, 1.1]),
  model("plank", [16.6, 0, 1.4], [18.8, 1.15, 2.8]),
  box("crate", [20.6, 0, -2.4], [21.6, 1, -1.4]),
  box("crate", [21.6, 0, -2.4], [22.6, 1, -1.4]),
  box("crate", [21.1, 1, -2.4], [22.1, 2, -1.4]),
];

/** Le wagon de marchandises, au bout de la voie : on y grimpe par le sud */
const wagon: Block[] = [
  model("plank", [-23.6, 0, -2.4], [-20.8, 1, 4]),
  box("plank", [-23.6, 0, 4], [-20.8, 1, 6.4], { rise: "z-" }),
  box("crate", [-23.6, 1, -2.4], [-22.6, 2, -1.4]),
  box("crate", [-21.8, 1, 0.8], [-20.8, 2, 1.8]),
];

/** L'épicerie : pleine, avec un toit-terrasse au-dessus de la rue */
const store: Block[] = [
  model("rock", [-24, 0, -15], [-17, 2.4, -7]),
  box("plank", [-24, 0, -7], [-22, 2.4, -5.2]),
  box("plank", [-22, 0, -7], [-16.6, 2.4, -5.2], { rise: "x-" }),
  model("rock", [-22, 2.4, -7.4], [-20.2, 3.35, -7]),
  model("rock", [-18.8, 2.4, -7.4], [-17, 3.35, -7]),
  box("crate", [-20, 2.4, -14], [-19, 3.4, -13]),
];

/** Le saloon : le cœur de la ville, avec quatre entrées et deux fenêtres */
const saloon: Block[] = [
  box("plank", [-13.6, 0, -14], [-1.6, 0.2, -6]),
  box("plank", [-13.6, 0, -6], [9.8, 0.2, -4.2]),
  ...wall("x", [-13.6, -1.6], -6.35, [0.2, 3.6], WALL.saloon, [
    pane(-12.4, -10.2),
    door(-8.8, -6.4),
    pane(-5, -2.8),
  ]),
  ...wall("x", [-13.6, -1.6], -14, [0.2, 3.6], WALL.saloon, [door(-5.4, -3)]),
  ...wall("z", [-13.65, -6.35], -13.6, [0.2, 3.6], WALL.saloon, [
    door(-10, -7.8),
  ]),
  ...wall("z", [-13.65, -6.35], -1.95, [0.2, 3.6], WALL.saloon, [
    door(-10.6, -8.4),
  ]),
  model("plank", [-13.6, 3.6, -14], [-1.6, 4, -6]),
  model("siding", [-13.6, 4, -14], [-1.6, 7.2, -6]),
  // L'auvent, le comptoir, trois tables et le piano
  box("plank", [-13.6, 3.1, -6], [-1.6, 3.3, -4]),
  model("plank", [-11.8, 0.2, -11.7], [-7, 1.35, -11.1]),
  model("plank", [-11, 0.2, -8.9], [-9.9, 1.15, -7.8]),
  model("plank", [-6.4, 0.2, -10.4], [-5.3, 1.15, -9.3]),
  model("plank", [-4.4, 0.2, -8.2], [-3.3, 1.15, -7.1]),
  model("plank", [-2.75, 0.2, -13.4], [-1.95, 1.5, -11.6]),
];

/** La banque : un guichet, et la chambre forte au fond */
const bank: Block[] = [
  box("plank", [1.8, 0, -14], [9.8, 0.2, -6]),
  ...wall("x", [1.8, 9.8], -6.35, [0.2, 4], WALL.bank, [
    pane(2.6, 3.8),
    door(4.8, 7),
    pane(7.8, 9),
  ]),
  ...wall("x", [1.8, 9.8], -14, [0.2, 4], WALL.bank, [door(2.8, 5)]),
  ...wall("z", [-13.65, -6.35], 1.8, [0.2, 4], WALL.bank, []),
  ...wall("z", [-13.65, -6.35], 9.45, [0.2, 4], WALL.bank, [door(-9.4, -7.2)]),
  model("stone", [1.8, 4, -14], [9.8, 4.4, -6]),
  model("stone", [1.8, 4.4, -6.35], [9.8, 5.4, -6]),
  // Le dôme
  model("stone", [3.9, 4.4, -11.9], [7.7, 6.8, -8.1]),
  box("plank", [2.15, 0.2, -10], [6.4, 1.35, -9.4]),
  box("stone", [6.8, 0.2, -13.65], [7.2, 4, -11]),
];

/** L'église, traversée par une allée entre les bancs, et le cimetière */
const church: Block[] = [
  box("plank", [13.2, 0, -14], [19.4, 0.2, -5.6]),
  ...wall("x", [13.2, 19.4], -5.95, [0.2, 4.6], WALL.church, [
    door(15.2, 17.4),
  ]),
  ...wall("x", [13.2, 19.4], -14, [0.2, 4.6], WALL.church),
  ...wall("z", [-13.65, -5.95], 13.2, [0.2, 4.6], WALL.church, [
    door(-13, -10.9),
    pane(-8.6, -7.2),
  ]),
  ...wall("z", [-13.65, -5.95], 19.05, [0.2, 4.6], WALL.church, [
    door(-13, -10.9),
    pane(-8.6, -7.2),
  ]),
  model("plank", [13.2, 4.6, -14], [19.4, 5, -5.6]),
  model("siding", [15, 5, -7.8], [17.6, 8.4, -5.6]),
  model("plank", [14.8, 5, -14], [17.8, 6.4, -7.8]),
  ...([-10, -8] as const).flatMap((z) => [
    model("plank", [13.55, 0.2, z], [15.2, 1.05, z + 0.4]),
    model("plank", [17.4, 0.2, z], [19.05, 1.05, z + 0.4]),
  ]),
  // Les tombes et le caveau
  ...([-13, -10, -7] as const).map((z) =>
    model("stone", [22, 0, z], [23, 0.95, z + 0.4]),
  ),
  model("stone", [20.6, 0, -8.6], [21.4, 0.95, -8.2]),
  box("stone", [21.4, 0, -18], [24, 2.8, -16]),
  model("stone", [16, 0, -16.4], [17, 0.95, -16]),
  model("plank", [22, 0, -5], [24, 0.95, -4.6]),
];

const sheriff: Block[] = [
  box("plank", [-7.4, 0, 5], [0.6, 0.2, 6.6]),
  box("plank", [-7.4, 0, 6.6], [0.6, 0.2, 13.6]),
  ...wall("x", [-7.4, 0.6], 6.6, [0.2, 3.4], WALL.sheriff, [
    pane(-6.4, -4.8),
    door(-4, -1.8),
    pane(-1, 0),
  ]),
  ...wall("x", [-7.4, 0.6], 13.25, [0.2, 3.4], WALL.sheriff, [
    door(-2.4, -0.2),
  ]),
  ...wall("z", [6.95, 13.25], -7.4, [0.2, 3.4], WALL.sheriff, [door(9, 11.2)]),
  ...wall("z", [6.95, 13.25], 0.25, [0.2, 3.4], WALL.sheriff, [pane(8.4, 10)]),
  model("stone", [-7.4, 3.4, 6.6], [0.6, 3.8, 13.6]),
  model("stone", [-7.4, 3.8, 6.6], [0.6, 5, 6.95]),
  // Le porche
  model("plank", [-7.4, 3.1, 4.9], [0.6, 3.3, 6.6]),
  // Le bureau, et le mur de la cellule
  model("plank", [-1.6, 0.2, 9], [-0.6, 1.15, 10.8]),
  box("stone", [-4, 0.2, 10.8], [-3.6, 3.4, 13.25]),
];

/** La grange : on la traverse, avec du foin pour se cacher */
const barn: Block[] = [
  ...wall("x", [-20.6, -10.8], 7, [0, 4.4], WALL.barn, [
    { from: -17.4, to: -13.8, top: 3.2 },
  ]),
  ...wall("x", [-20.6, -10.8], 14, [0, 4.4], WALL.barn, [door(-19.4, -16.8)]),
  ...wall("z", [7.35, 14], -20.6, [0, 4.4], WALL.barn, [pane(9.4, 11.4)]),
  ...wall("z", [7.35, 14], -11.15, [0, 4.4], WALL.barn, [door(8.6, 11)]),
  model("plank", [-20.6, 4.4, 7], [-10.8, 4.8, 14.35]),
  model("siding", [-19.4, 4.8, 7], [-12, 7, 14.35]),
  box("hay", [-13.6, 0, 12.2], [-11.15, 1.1, 14]),
  box("hay", [-12.4, 1.1, 12.6], [-11.15, 2.2, 14]),
  box("hay", [-20.25, 0, 7.35], [-18.8, 1.1, 8.8]),
  box("plank", [-16, 0, 10.6], [-15.6, 1.2, 14]),
];

/** La forge : ouverte sur la rue, avec son foyer et son enclume */
const forge: Block[] = [
  ...wall("x", [4.2, 11.4], 12.6, [0, 3.2], WALL.forge, [door(8.6, 10.8)]),
  ...wall("z", [7.6, 12.6], 4.2, [0, 3.2], WALL.forge, [pane(9, 11)]),
  ...wall("z", [7.6, 12.6], 11.05, [0, 3.2], WALL.forge),
  model("plank", [4.2, 3.2, 7], [11.4, 3.6, 12.95]),
  box("stone", [5, 0, 10.9], [7, 1.3, 12.6]),
  model("stone", [7.2, 0, 8.6], [8.1, 0.9, 9.2]),
];

/** L'hôtel : la réception, et une chambre derrière la cloison */
const hotel: Block[] = [
  box("plank", [14.6, 0, 5], [22.8, 0.2, 6.6]),
  box("plank", [14.6, 0, 6.6], [22.8, 0.2, 13.6]),
  ...wall("x", [14.6, 22.8], 6.6, [0.2, 4.4], WALL.hotel, [
    pane(15.6, 17.2),
    door(17.8, 20),
    pane(20.6, 22),
  ]),
  ...wall("x", [14.6, 22.8], 13.25, [0.2, 4.4], WALL.hotel, [door(15.4, 17.6)]),
  ...wall("z", [6.95, 13.25], 14.6, [0.2, 4.4], WALL.hotel, [pane(8.6, 10.2)]),
  ...wall("z", [6.95, 13.25], 22.45, [0.2, 4.4], WALL.hotel, [door(9.6, 11.8)]),
  model("plank", [14.6, 4.4, 6.6], [22.8, 4.8, 13.6]),
  model("siding", [14.6, 4.8, 6.6], [22.8, 7.6, 13.6]),
  // La tourelle, au-dessus de la rue
  model("siding", [21.4, 3.3, 5.4], [23.8, 8, 6.6]),
  box("plank", [14.6, 3.1, 4.8], [22.8, 3.3, 6.6]),
  box("plank", [16.6, 0.2, 9.4], [18.4, 1.3, 10]),
  model("siding", [19.4, 0.2, 10.8], [19.75, 4.4, 13.25]),
];

/** Le barbier, à côté du cimetière */
const barber: Block[] = [
  box("plank", [25, 0, -13], [32, 0.2, -4.4]),
  ...wall("x", [25, 32], -6.35, [0.2, 3.2], WALL.barber, [
    pane(25.8, 27.2),
    door(28, 30.2),
  ]),
  ...wall("x", [25, 32], -13, [0.2, 3.2], WALL.barber, [door(28.6, 30.8)]),
  ...wall("z", [-12.65, -6.35], 25, [0.2, 3.2], WALL.barber, [
    door(-10.4, -8.2),
  ]),
  model("plank", [25, 3.2, -13], [32, 3.6, -6]),
  model("siding", [25, 3.6, -6.35], [32, 4.8, -6]),
  model("plank", [28.4, 0.2, -10], [29.4, 1.2, -9]),
];

/** Le château d'eau sur sa plateforme, tout au bout */
const tower: Block[] = [
  box("plank", [26.2, 0, 9.4], [32, 2, 15]),
  box("plank", [27.6, 0, 4.2], [30.2, 2, 9.4], { rise: "z+" }),
  model("plank", [29.4, 2, 12.4], [32, 5.6, 15]),
  box("crate", [26.2, 2, 9.4], [27.2, 3, 10.4]),
  box("crate", [25, 0, 1], [26.2, 1.2, 2.2]),
];

/** De quoi se cacher dans les ruelles */
const alleys: Block[] = [
  box("crate", [-9.6, 0, -18], [-8.4, 1.2, -16.8]),
  box("crate", [5.6, 0, -18], [6.6, 1, -17]),
  box("crate", [6.6, 0, -18], [7.6, 1, -17]),
  box("crate", [-24, 0, 9], [-22.8, 1.2, 10.2]),
  box("crate", [-9.4, 0, 16.8], [-8.2, 1.2, 18]),
  box("crate", [1.8, 0, 14.6], [2.8, 1, 15.6]),
  box("crate", [12, 0, 17], [13, 1, 18]),
  box("crate", [22.6, 0, 16.8], [23.8, 1.2, 18]),
];

/** Des tonneaux par trois, et des cactus : on s'y cache, on n'y monte pas tous */
const clutter: Block[] = [
  ...(
    [
      [-6.2, 2.9],
      [13.2, -2.6],
      [24.6, 7.2],
      [-11.8, 16.6],
    ] as const
  ).map(([x, z]) =>
    model("plank", [x - 0.7, 0, z - 0.65], [x + 0.7, 0.95, z + 0.7]),
  ),
  ...(
    [
      [-17.6, 5.2, 2.3],
      [5.2, 4.6, 2],
      [22.4, -1, 2.5],
      [12.6, 14.8, 2.2],
      [-18.8, 16.4, 2.1],
      [2.6, -16.6, 2],
      [29.8, 0.6, 2.6],
    ] as const
  ).map(([x, z, h]) =>
    model("hay", [x - 0.25, 0, z - 0.25], [x + 0.25, h, z + 0.25]),
  ),
];

/**
 * L'arène des parties : une large rue de western, huit bâtiments qu'on traverse et
 * des ruelles pour contourner.
 */
export const TOWN: Room = {
  id: "town",
  spawn: facing(-18.6, 0, 0),
  spawns: [
    facing(-18.6, 0, 0),
    facing(30.6, 0, 16.6),
    facing(24, 0, -14.6),
    facing(-18, 0, 12),
    facing(5.6, 0, 8.6),
    facing(-14.6, 0, -16.4),
    facing(23.8, 0, 3.6),
    facing(-0.4, 0, 16.4),
    facing(3.6, 0, -16),
    facing(-22.4, 0, 16),
  ],
  pickups: [
    // Derrière le comptoir du saloon, sur la plateforme du château d'eau et
    // chez le barbier
    { x: -9.4, y: 0.2, z: -12.7, gives: PAIR },
    { x: 28.2, y: 2, z: 11.8, gives: PAIR },
    { x: 30.6, y: 0.2, z: -8, gives: PAIR },
    // Sur le toit de l'épicerie, d'où l'on voit toute la rue ; et dans la banque
    { x: -19.6, y: 2.4, z: -10.6, gives: BOW },
    { x: 8.4, y: 0.2, z: -12.6, gives: SLING },
    { x: -5.6, y: 0.2, z: 12.2, gives: SLING },
  ],
  targets: [],
  blocks: [
    ...[ground, street, wagon, store, saloon, bank, church].flat(),
    ...[sheriff, barn, forge, hotel, barber, tower, alleys, clutter].flat(),
  ],
};
