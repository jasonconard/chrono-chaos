import type { PaneSpot } from "./glass";
import type { Block } from "./room";
import {
  FLOOR,
  type Hole,
  banister,
  barrels,
  bars,
  box,
  door,
  doorUp,
  glaze,
  model,
  pane,
  paneUp,
  pieces,
  posts,
  rail,
  raised,
  slab,
  split,
  stairs,
  wall,
} from "./town-parts";

/** Ce qui est posé dans un bâtiment, et non bâti : l'éditeur de cartes le déplace */
const FURNITURE = new Set<Block>();
function loose(...blocks: Block[]): Block[] {
  blocks.forEach((block) => FURNITURE.add(block));
  return blocks;
}

/** Une table du saloon : un plateau rond sur un tonneau */
const barrelTable = (x: number, z: number): Block[] =>
  pieces(
    [x - 0.55, 0.2, z - 0.55],
    [x + 0.55, 1.15, z + 0.55],
    [
      [
        [x - 0.32, 0.2, z - 0.32],
        [x + 0.32, 1.05, z + 0.32],
      ],
      [
        [x - 0.5, 1.05, z - 0.5],
        [x + 0.5, 1.15, z + 0.5],
      ],
    ],
  );

/** Ce que montre l'impact d'une balle sur les murs de chaque bâtiment */
const WALL = {
  ...{ saloon: "siding", sheriff: "stone", barn: "siding", bank: "stone" },
  ...{ church: "siding", forge: "plank", hotel: "siding", barber: "siding" },
} as const satisfies Record<string, Block["look"]>;

/**
 * Les fenêtres vitrées, par mur. Mêmes mesures dans design/town/buildings.py (GLASS).
 */
const GLASS = {
  saloonSides: [
    { from: -12.6, to: -11.6, sill: 4.85, top: 6.3 },
    { from: -8.3, to: -7.3, sill: 4.85, top: 6.3 },
  ],
  /** (l'autre fenêtre de l'est est devenue la porte de la planche) */
  saloonEast: [{ from: -8.3, to: -7.3, sill: 4.85, top: 6.3 }],
  saloonBack: [
    { from: -12.4, to: -11.4, sill: 4.85, top: 6.2 },
    { from: -9.5, to: -8.5, sill: 4.85, top: 6.2 },
    { from: -3.8, to: -2.8, sill: 4.85, top: 6.2 },
  ],
  saloonFront: [
    { from: -13.18, to: -12.38, sill: 4.8, top: 6 },
    { from: -2.82, to: -2.02, sill: 4.8, top: 6 },
  ],
  bankSide: [
    { from: -12.5, to: -11.6, sill: 1.4, top: 3 },
    { from: -10.45, to: -9.55, sill: 1.4, top: 3 },
    { from: -8.4, to: -7.5, sill: 1.4, top: 3 },
  ],
  bankBack: [{ from: 7.6, to: 8.5, sill: 1.4, top: 2.9 }],
  hotelSides: [
    { from: 7.93, to: 8.87, sill: 5, top: 6.5 },
    { from: 11.73, to: 12.67, sill: 5, top: 6.5 },
  ],
  hotelBack: [
    { from: 18.2, to: 19.15, sill: 5, top: 6.5 },
    { from: 20.9, to: 21.85, sill: 5, top: 6.5 },
  ],
  hotelLow: [{ from: 7.75, to: 8.65, sill: 1.4, top: 2.8 }],
} as const satisfies Record<string, readonly Hole[]>;

/** (la grange et la forge restent ouvertes au vent, le shérif a des barreaux) */
export const PANES: readonly PaneSpot[] = [
  ...glaze("x", -6.35, [pane(-12.4, -10.2), pane(-5, -2.8)]),
  ...glaze("x", -6.35, [paneUp(-11.7, -10.3), paneUp(-4.9, -3.5)]),
  ...glaze("x", -6.35, [pane(2.6, 3.8), pane(7.8, 9)]),
  ...glaze("x", -6.35, [pane(25.8, 27.2)]),
  ...glaze("z", 13.2, [pane(-8.6, -7.2)]),
  ...glaze("z", 19.05, [pane(-8.6, -7.2)]),
  ...glaze("x", 6.6, [pane(-6.4, -4.8), pane(-1, 0)]),
  ...glaze("x", 6.6, [pane(15.6, 17.2), pane(20.6, 22)]),
  ...glaze("x", 6.6, [paneUp(15.3, 16.5), paneUp(19.8, 21)]),
  ...glaze("z", -13.6, GLASS.saloonSides),
  ...glaze("z", -1.95, GLASS.saloonEast),
  ...glaze("x", -14, GLASS.saloonBack),
  ...glaze("x", -6.35, GLASS.saloonFront),
  ...glaze("z", 1.8, GLASS.bankSide),
  ...glaze("x", -14, GLASS.bankBack),
  ...glaze("z", 14.6, GLASS.hotelSides),
  ...glaze("z", 22.45, GLASS.hotelSides),
  ...glaze("x", 13.25, GLASS.hotelBack),
  ...glaze("z", 14.6, GLASS.hotelLow),
  ...glaze("z", 22.45, GLASS.hotelLow),
];

/** Les quatre escaliers : dans la salle et dans la ruelle, au saloon et à l'hôtel */
const HALL_STAIRS = stairs([-6.2, -11], [-13.65, -12.15], 0.2);
const SALOON_ALLEY = stairs([-11.8, -7], [-15.5, -14], 0);
const HOTEL_STAIRS = stairs([16.2, 21], [11.75, 13.25], 0.2);
const HOTEL_ALLEY = stairs([22, 17.2], [13.6, 15.1], 0);

/** Le saloon en entier, étage compris */
export const SALOON = { min: [-13.6, 0, -14], max: [-1.6, 7, -6] } as const;

/** Le mur est de l'étage, percé de sa fenêtre et d'une autre ouverture */
const eastUp = (hole: Hole): Block[] =>
  wall("z", [-13.65, -6.35], -1.95, [FLOOR[1], 6.8], WALL.saloon, [
    hole,
    ...GLASS.saloonEast,
  ]);
/** La porte de la planche des voleurs ; sans la planche, c'est une fenêtre */
const PLANK_DOOR = eastUp(doorUp(-13, -11.2));
const PLANK_WINDOW: Hole = { from: -12.6, to: -11.6, sill: 4.85, top: 6.3 };

/**
 * Le saloon : le cœur de la ville, avec quatre entrées et deux fenêtres. À l'étage,
 * une salle de jeu, une chambre et le balcon ; on y monte par la salle ou par la
 * ruelle.
 */
export const saloon: Block[] = [
  box("plank", [-13.6, 0, -14], [-1.6, 0.2, -6]),
  box("plank", [-13.6, 0, -6], [9.8, 0.2, -4.2]),
  ...wall("x", [-13.6, -1.6], -6.35, [0.2, FLOOR[0]], WALL.saloon, [
    pane(-12.4, -10.2),
    door(-8.8, -6.4),
    pane(-5, -2.8),
  ]),
  ...wall("x", [-13.6, -1.6], -14, [0.2, FLOOR[0]], WALL.saloon, [
    door(-5.4, -3),
  ]),
  ...wall("z", [-13.65, -6.35], -13.6, [0.2, FLOOR[0]], WALL.saloon, [
    door(-10, -7.8),
  ]),
  ...wall("z", [-13.65, -6.35], -1.95, [0.2, FLOOR[0]], WALL.saloon, [
    door(-10.6, -8.4),
  ]),
  // Le comptoir et le meuble derrière lui, trois tables et le piano
  ...loose(model("plank", [-11.4, 0.2, -10.3], [-7, 1.35, -9.7])),
  // (creux au-dessus de son étagère : ses bouteilles se visent)
  ...loose(
    model("plank", [-11.8, 0.2, -12.15], [-8, 1.7, -11.8]),
    model("plank", [-11.8, 1.7, -12.15], [-8, 2.48, -12.05]),
    model("plank", [-11.8, 2.48, -12.15], [-8, 2.66, -11.8]),
  ),
  ...loose(
    ...barrelTable(-10.45, -7.65),
    ...barrelTable(-5.35, -9.85),
    ...barrelTable(-3.85, -7.65),
  ),
  ...loose(model("plank", [-2.75, 0.2, -13.4], [-1.95, 1.5, -11.6])),
  // L'escalier de la salle, en deux morceaux autour du plancher
  ...split(HALL_STAIRS, -7.6),
  ...banister(HALL_STAIRS, "z+"),
  slab([-13.25, -11], [-13.65, -12.15]),
  slab([-7.6, -1.95], [-13.65, -12.15]),
  slab([-13.25, -1.95], [-12.15, -6.35]),
  slab([-13.6, -1.6], [-14, -13.65], false),
  slab([-13.6, -1.6], [-6.35, -6], false),
  slab([-13.6, -13.25], [-13.65, -6.35], false),
  slab([-1.95, -1.6], [-13.65, -6.35], false),
  rail(-11, -12.15, -7.5, -12.05),
  rail(-7.6, -13.65, -7.5, -12.15),
  // L'étage
  ...wall("x", [-13.6, -1.6], -6.35, [FLOOR[1], 6.8], WALL.saloon, [
    GLASS.saloonFront[0],
    paneUp(-11.7, -10.3),
    doorUp(-8.6, -6.6),
    paneUp(-4.9, -3.5),
    GLASS.saloonFront[1],
  ]),
  ...wall("x", [-13.6, -1.6], -14, [FLOOR[1], 6.8], WALL.saloon, [
    ...GLASS.saloonBack.slice(0, 2),
    doorUp(-6.9, -5.1),
    GLASS.saloonBack[2],
  ]),
  ...wall(
    "z",
    [-13.65, -6.35],
    -13.6,
    [FLOOR[1], 6.8],
    WALL.saloon,
    GLASS.saloonSides,
  ),
  ...PLANK_DOOR,
  model("siding", [-13.6, 6.8, -14], [-1.6, 7.2, -6]),
  // La cloison de la chambre, le lit, la commode et la table de jeu
  model("siding", [-5.9, 3.8, -9.2], [-5.55, 6.8, -6.35]),
  ...loose(model("plank", [-3.1, 3.8, -9.6], [-1.95, 4.5, -7.5])),
  ...loose(model("plank", [-13.25, 3.8, -9.6], [-12.65, 4.9, -8.2])),
  ...loose(...raised([-10.8, 3.8, -10], [-9.6, 4.7, -8.8], 4.6)),
  // Le porche
  ...posts([-13.44, -10.6, -9.05, -6.15, -4.6, -1.76], -4.16, [0.2, 3.5]),
  ...loose(...barrels([-13.15, -9.3, -2.1], -5.65)),
  // Le balcon
  box("plank", [-13.6, 3.5, -6], [-1.6, 3.8, -4]),
  rail(-13.6, -4.1, -1.6, -4),
  rail(-13.6, -6, -13.5, -4.1),
  rail(-1.7, -6, -1.6, -4.1),
  // L'escalier de la ruelle et son palier
  SALOON_ALLEY,
  ...banister(SALOON_ALLEY, "z-"),
  ...posts([-6.9, -5.07], -15.43, [0, FLOOR[0]], "plank", 0.07),
  model("plank", [-7, 3.4, -15.5], [-5, 3.8, -14]),
  rail(-7, -15.5, -5, -15.4),
  rail(-5.1, -15.4, -5, -14),
];

/** Le toit de la banque (m) */
export const ROOF = 4.5;

/** Le parapet du toit de la banque : on le saute, pour redescendre */
const parapet = (x0: number, z0: number, x1: number, z1: number): Block =>
  model("stone", [x0, ROOF, z0], [x1, 5.17, z1]);

/**
 * La banque : un guichet, et la chambre forte au fond. Sur le toit, on tourne autour
 * du dôme ; le fronton cache la rue juste devant.
 */
export const bank: Block[] = [
  box("plank", [1.8, 0, -14], [9.8, 0.2, -6]),
  ...wall("x", [1.8, 9.8], -6.35, [0.2, 4], WALL.bank, [
    pane(2.6, 3.8),
    door(4.8, 7),
    pane(7.8, 9),
  ]),
  ...wall("x", [1.8, 9.8], -14, [0.2, 4], WALL.bank, [
    door(2.8, 5),
    GLASS.bankBack[0],
  ]),
  ...wall("z", [-13.65, -6.35], 1.8, [0.2, 4], WALL.bank, GLASS.bankSide),
  ...wall("z", [-13.65, -6.35], 9.45, [0.2, 4], WALL.bank, [door(-9.4, -7.2)]),
  model("stone", [1.8, 4, -14], [9.8, ROOF, -6]),
  // Le fronton : trop haut pour qu'on y grimpe, même depuis les parapets
  model("stone", [1.8, ROOF, -6.35], [9.8, 5.9, -6]),
  { ...model("stone", [1.8, 5.9, -6.35], [5.8, 7.2, -6]), rise: "x+" },
  { ...model("stone", [5.8, 5.9, -6.35], [9.8, 7.2, -6]), rise: "x-" },
  bars([1.8, 5.9, -6.35], [9.8, 9, -6]),
  // Les autres parapets, avec la brèche où arrive la planche
  parapet(1.8, -14, 9.8, -13.65),
  parapet(1.8, -13.65, 2.15, -13),
  parapet(1.8, -11.2, 2.15, -6.35),
  parapet(9.45, -13.65, 9.8, -6.35),
  // Les colonnes de la façade
  ...posts([2.22, 4.42, 7.18, 9.38], -5.84, [0.2, 4.06], "stone", 0.16),
  // Le dôme
  model("stone", [3.9, ROOF, -10.8], [7.7, 6.8, -9.2]),
  model("stone", [4.6, ROOF, -11.8], [7, 6.8, -10.8]),
  model("stone", [4.6, ROOF, -9.2], [7, 6.8, -8.2]),
  box("plank", [2.15, 0.2, -10], [6.4, 1.35, -9.4]),
  box("stone", [6.8, 0.2, -13.65], [7.2, 4, -11]),
];

/** L'église, traversée par une allée entre les bancs, et le cimetière */
export const church: Block[] = [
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
  ...loose(
    ...([-10, -8] as const).flatMap((z) => [
      ...raised([13.55, 0.2, z], [15.2, 1.05, z + 0.4], 0.55),
      ...raised([17.4, 0.2, z], [19.05, 1.05, z + 0.4], 0.55),
    ]),
  ),
  // L'autel, l'harmonium et le pupitre
  ...loose(model("plank", [15.6, 0.2, -13.65], [17, 1.15, -13.17])),
  ...loose(model("plank", [13.6, 0.2, -6.51], [14.9, 1.3, -5.95])),
  ...loose(model("plank", [18.35, 0.2, -6.8], [18.75, 1.25, -6.4])),
  // Les tombes et le caveau
  ...([-13, -10, -7] as const).map((z) =>
    model("stone", [22, 0, z], [23, 0.95, z + 0.4]),
  ),
  model("stone", [20.6, 0, -8.6], [21.4, 0.95, -8.2]),
  box("stone", [21.4, 0, -18], [24, 2.8, -16]),
  ...posts([21.77, 23.77], -15.87, [0, 2.6], "stone", 0.13),
  model("stone", [16, 0, -16.4], [17, 0.95, -16]),
  bars([22, 0, -5], [24, 0.95, -4.6]),
];

export const sheriff: Block[] = [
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
  // La grille de cette fenêtre : une prison, tout de même
  bars([0.35, 1.15, 8.4], [0.5, 2.35, 10]),
  model("stone", [-7.4, 3.4, 6.6], [0.6, 3.8, 13.6]),
  model("stone", [-7.4, 3.8, 6.6], [0.6, 5, 6.95]),
  // Le porche
  ...posts([-7.26, -4.8, -2, 0.44], 5.1, [0.2, 3.1]),
  ...loose(...barrels([-7.05, 0.2], 6.2)),
  bars([-7.16, 0.2, 5.05], [-4.9, 1.05, 5.15]),
  bars([-1.9, 0.2, 5.05], [0.34, 1.05, 5.15]),
  model("plank", [-7.4, 3.1, 4.9], [0.6, 3.3, 6.6]),
  // Le bureau, et le mur de la cellule
  ...loose(model("plank", [-1.6, 0.2, 9], [-0.6, 1.15, 10.8])),
  box("stone", [-4, 0.2, 10.8], [-3.6, 3.4, 13.25]),
];

/** La grange : on la traverse, avec du foin pour se cacher */
export const barn: Block[] = [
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
  // Rosalie, l'âne, dans sa stalle
  ...loose(...raised([-15.35, 0, 12.35], [-14.75, 1.25, 13.65], 0.6)),
];

/** La forge : ouverte sur la rue, avec son foyer et son enclume */
export const forge: Block[] = [
  ...wall("x", [4.2, 11.4], 12.6, [0, 3.2], WALL.forge, [door(8.6, 10.8)]),
  ...wall("z", [7.6, 12.6], 4.2, [0, 3.2], WALL.forge, [pane(9, 11)]),
  ...wall("z", [7.6, 12.6], 11.05, [0, 3.2], WALL.forge),
  model("plank", [4.2, 3.2, 7], [11.4, 3.6, 12.95]),
  box("stone", [5, 0, 10.9], [7, 1.3, 12.6]),
  ...loose(model("stone", [7.2, 0, 8.6], [8.1, 0.9, 9.2])),
  // Le soufflet, et le tas de bûches derrière
  ...loose(model("plank", [7, 0, 11.5], [7.65, 0.85, 11.9])),
  ...loose(model("plank", [4.45, 0, 12.95], [6.45, 0.9, 13.45])),
];

/**
 * L'hôtel : la réception, et deux chambres à l'étage avec leur balcon ; on y monte
 * par l'escalier du fond ou par la ruelle.
 */
export const hotel: Block[] = [
  box("plank", [14.6, 0, 5], [22.8, 0.2, 6.6]),
  box("plank", [14.6, 0, 6.6], [22.8, 0.2, 13.6]),
  ...wall("x", [14.6, 22.8], 6.6, [0.2, FLOOR[0]], WALL.hotel, [
    pane(15.6, 17.2),
    door(17.8, 20),
    pane(20.6, 22),
  ]),
  ...wall("x", [14.6, 22.8], 13.25, [0.2, FLOOR[0]], WALL.hotel),
  ...wall("z", [6.95, 13.25], 14.6, [0.2, FLOOR[0]], WALL.hotel, [
    GLASS.hotelLow[0],
    door(10.2, 12.4),
  ]),
  ...wall("z", [6.95, 13.25], 22.45, [0.2, FLOOR[0]], WALL.hotel, [
    GLASS.hotelLow[0],
    door(9.6, 11.8),
  ]),
  // La réception et le canapé
  box("plank", [16.6, 0.2, 9.4], [18.4, 1.3, 10]),
  ...loose(model("hay", [20.5, 0.2, 7], [22.2, 1.1, 7.8])),
  // L'escalier du fond, en deux morceaux autour du plancher
  ...split(HOTEL_STAIRS, 17.6),
  ...banister(HOTEL_STAIRS, "z-"),
  slab([14.95, 22.45], [6.95, 11.75]),
  slab([14.95, 17.6], [11.75, 13.25]),
  slab([21, 22.45], [11.75, 13.25]),
  slab([14.6, 22.8], [6.6, 6.95], false),
  slab([14.6, 22.8], [13.25, 13.6], false),
  slab([14.6, 14.95], [6.95, 13.25], false),
  slab([22.45, 22.8], [6.95, 13.25], false),
  rail(17.5, 11.65, 21, 11.75),
  rail(17.5, 11.75, 17.6, 13.25),
  // L'étage
  ...wall("x", [14.6, 22.8], 6.6, [FLOOR[1], 6.9], WALL.hotel, [
    paneUp(15.3, 16.5),
    doorUp(17.1, 18.9),
    paneUp(19.8, 21),
  ]),
  ...wall("x", [14.6, 22.8], 13.25, [FLOOR[1], 6.9], WALL.hotel, [
    doorUp(15.2, 17),
    ...GLASS.hotelBack,
  ]),
  ...wall(
    "z",
    [6.95, 13.25],
    14.6,
    [FLOOR[1], 6.9],
    WALL.hotel,
    GLASS.hotelSides,
  ),
  ...wall(
    "z",
    [6.95, 13.25],
    22.45,
    [FLOOR[1], 6.9],
    WALL.hotel,
    GLASS.hotelSides,
  ),
  model("siding", [14.6, 6.9, 6.6], [22.8, 7.6, 13.6]),
  // La cloison des chambres, deux lits et une armoire
  model("siding", [19.1, 3.8, 6.95], [19.45, 6.9, 9.4]),
  ...loose(model("plank", [14.95, 3.8, 7.9], [16, 4.5, 9.9])),
  ...loose(model("plank", [21.4, 3.8, 7.6], [22.45, 4.5, 9.6])),
  ...loose(model("plank", [14.95, 3.8, 10.3], [15.5, 5.8, 11.4])),
  ...loose(model("plank", [18.67, 3.8, 8.6], [19.1, 4.6, 9.3])),
  // Le porche, et sa balustrade de part et d'autre de l'entrée
  ...posts([14.8, 15.9, 17.8, 20.3, 22.6], 4.94, [0.2, 3.5]),
  bars([14.9, 0.2, 4.89], [15.8, 0.98, 4.99]),
  bars([20.4, 0.2, 4.89], [22.5, 0.98, 4.99]),
  ...loose(...barrels([15], 6.2)),
  // La tourelle et le balcon, au-dessus de la rue
  model("siding", [21.4, 3.8, 5.4], [23.8, 8, 6.6]),
  box("plank", [14.6, 3.5, 4.8], [22.8, 3.8, 6.6]),
  rail(14.6, 4.8, 21.4, 4.9),
  rail(14.6, 4.9, 14.7, 6.6),
  rail(21.3, 4.9, 21.4, 6.6),
  // L'escalier de la ruelle et son palier
  HOTEL_ALLEY,
  ...banister(HOTEL_ALLEY, "z+"),
  ...posts([15.08, 17.1], 15.03, [0, FLOOR[0]], "plank", 0.07),
  model("plank", [15, 3.4, 13.6], [17.2, 3.8, 15.1]),
  rail(15, 15, 17.2, 15.1),
  rail(15, 13.6, 15.1, 15),
];

/** Le barbier, à côté du cimetière */
export const barber: Block[] = [
  box("plank", [25, 0, -13], [32, 0.2, -4.4]),
  ...wall("x", [25, 32], -6.35, [0.2, 3.2], WALL.barber, [
    pane(25.8, 27.2),
    door(28, 30.2),
  ]),
  ...wall("x", [25, 32], -13, [0.2, 3.2], WALL.barber, [door(28.6, 30.8)]),
  ...wall("z", [-12.65, -6.35], 25, [0.2, 3.2], WALL.barber, [
    door(-10.4, -8.2),
  ]),
  ...wall("z", [-12.65, -6.35], 31.65, [0.2, 3.2], WALL.barber),
  model("plank", [25, 3.2, -13], [32, 3.6, -6]),
  model("siding", [25, 3.6, -6.35], [32, 4.8, -6]),
  // Le fauteuil : l'assise et le dossier
  ...loose(
    ...pieces(
      [28.4, 0.2, -10],
      [29.4, 1.2, -9],
      [
        [
          [28.5, 0.68, -9.74],
          [29.3, 0.86, -9.2],
        ],
        [
          [28.6, 0.68, -9.88],
          [29.2, 1.75, -9.74],
        ],
      ],
    ),
  ),
];

/** Une porte du rez-de-chaussée : son milieu, sur la façade, et vers où l'on sort */
interface Exit {
  readonly x: number;
  readonly z: number;
  readonly to: "n" | "s" | "w" | "e";
}

/** Un bâtiment détaché de la ville, à ses coordonnées d'origine */
export interface TownHouse {
  /** L'emprise, porche et escalier de ruelle compris (m) */
  readonly min: readonly [x: number, z: number];
  readonly max: readonly [x: number, z: number];
  readonly front: "n" | "s";
  readonly levels: 1 | 2;
  readonly shell: readonly Block[];
  readonly furniture: readonly Block[];
  readonly panes: readonly PaneSpot[];
  readonly exits: readonly Exit[];
}

/** Ce qui est dans l'emprise, moins `without`, plus ce qu'il faut pour tenir seul */
function apart(
  blocks: readonly Block[],
  house: Pick<TownHouse, "min" | "max" | "front" | "levels" | "exits">,
  more: readonly Block[] = [],
  without: readonly Block[] = [],
): TownHouse {
  const [[x0, z0], [x1, z1]] = [house.min, house.max];
  // (19,05 + 0,35 dépasse 19,4 d'un cheveu : le mur est de l'église manquait)
  const near = 1e-6;
  const mine = blocks.filter(
    ({ min, max }) =>
      min[0] >= x0 - near &&
      min[2] >= z0 - near &&
      max[0] <= x1 + near &&
      max[2] <= z1 + near,
  );
  return {
    ...house,
    shell: [
      ...mine.filter((one) => !FURNITURE.has(one) && !without.includes(one)),
      ...more,
    ],
    furniture: mine.filter((one) => FURNITURE.has(one)),
    panes: PANES.filter(({ x, z }) => x >= x0 && x <= x1 && z >= z0 && z <= z1),
  };
}

const plankWindow = apart(
  saloon,
  {
    ...{ min: [-13.6, -15.5], max: [-1.6, -4], front: "s", levels: 2 },
    exits: [
      { x: -7.6, z: -6, to: "s" },
      { x: -4.2, z: -14, to: "n" },
      { x: -13.6, z: -8.9, to: "w" },
      { x: -1.6, z: -9.5, to: "e" },
    ],
  },
  // (le trottoir est commun avec la banque)
  [box("plank", [-13.6, 0, -6], [-1.6, 0.2, -4.2]), ...eastUp(PLANK_WINDOW)],
  PLANK_DOOR,
);

/**
 * Les bâtiments où l'on entre ; l'éditeur de cartes les pose ailleurs. L'épicerie, adossée
 * à la clôture et à sa rampe, reste à la ville (town.ts).
 */
export const TOWN_HOUSES = {
  saloon: {
    ...plankWindow,
    panes: [...plankWindow.panes, ...glaze("z", -1.95, [PLANK_WINDOW])],
  },
  hotel: apart(hotel, {
    ...{ min: [14.6, 4.8], max: [23.8, 15.1], front: "n", levels: 2 },
    exits: [
      { x: 18.9, z: 6.6, to: "n" },
      { x: 14.6, z: 11.3, to: "w" },
      { x: 22.8, z: 10.7, to: "e" },
    ],
  }),
  bank: apart(
    bank,
    {
      ...{ min: [1.8, -14], max: [9.8, -4.2], front: "s", levels: 1 },
      exits: [
        { x: 5.9, z: -6, to: "s" },
        { x: 3.9, z: -14, to: "n" },
        { x: 9.8, z: -8.3, to: "e" },
      ],
    },
    [box("plank", [1.8, 0, -6], [9.8, 0.2, -4.2])],
  ),
  church: apart(church, {
    ...{ min: [13.2, -14], max: [19.4, -5.6], front: "s", levels: 1 },
    exits: [
      { x: 16.3, z: -5.6, to: "s" },
      { x: 13.2, z: -11.95, to: "w" },
      { x: 19.4, z: -11.95, to: "e" },
    ],
  }),
  barn: apart(barn, {
    ...{ min: [-20.6, 7], max: [-10.8, 14.35], front: "n", levels: 1 },
    exits: [
      { x: -15.6, z: 7, to: "n" },
      { x: -18.1, z: 14.35, to: "s" },
      { x: -10.8, z: 9.8, to: "e" },
    ],
  }),
  forge: apart(forge, {
    ...{ min: [4.2, 7], max: [11.4, 13.45], front: "n", levels: 1 },
    exits: [
      { x: 7.8, z: 7, to: "n" },
      { x: 9.7, z: 12.95, to: "s" },
    ],
  }),
  sheriff: apart(sheriff, {
    ...{ min: [-7.4, 4.9], max: [0.6, 13.6], front: "n", levels: 1 },
    exits: [
      { x: -2.9, z: 6.6, to: "n" },
      { x: -1.3, z: 13.6, to: "s" },
      { x: -7.4, z: 10.1, to: "w" },
    ],
  }),
  barber: apart(barber, {
    ...{ min: [25, -13], max: [32, -4.4], front: "s", levels: 1 },
    exits: [
      { x: 29.1, z: -6, to: "s" },
      { x: 29.7, z: -13, to: "n" },
      { x: 25, z: -9.3, to: "w" },
    ],
  }),
} as const satisfies Readonly<Record<string, TownHouse>>;
