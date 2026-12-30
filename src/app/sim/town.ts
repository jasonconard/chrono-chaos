import type { Block, Room } from "./room";
import { facing } from "./room";
import type { PropKind, PropSpot } from "./props";
import {
  PANES,
  ROOF,
  SALOON,
  bank,
  barber,
  barn,
  church,
  forge,
  hotel,
  saloon,
  sheriff,
} from "./town-houses";
import {
  FLOOR,
  type Point,
  box,
  door,
  glaze,
  model,
  pane,
  pieces,
  posts,
  raised,
  wall,
} from "./town-parts";
import { BOW, PAIR, SLING } from "./weapon";

/** Le contour, dessiné par le décor : voir `Block.edge` */
const edge = (kind: NonNullable<Block["edge"]>, min: Point, max: Point) =>
  box("sand", min, max, { hidden: true, edge: kind });

const ground: Block[] = [
  box("sand", [-24, -0.5, -18], [32, 0, 18]),
  // La clôture tout autour, et le désert derrière
  edge("fence", [-25, 0, -19], [33, 16, -18]),
  edge("fence", [-25, 0, 18], [33, 16, 19]),
  edge("fence", [-25, 0, -18], [-24, 16, 18]),
  edge("fence", [32, 0, -18], [33, 16, 18]),
  edge("beyond", [-90, -0.5, -84], [98, 0, -18]),
  edge("beyond", [-90, -0.5, 18], [98, 0, 84]),
  edge("beyond", [-90, -0.5, -18], [-24, 0, 18]),
  edge("beyond", [32, -0.5, -18], [98, 0, 18]),
];

const street: Block[] = [
  // La diligence, au milieu de la rue
  // (châssis, cabine, siège du cocher et malle ; on tire entre les roues)
  ...pieces(
    [-1.4, 0, -1.2],
    [2.4, 2.4, 0.8],
    [
      [
        [-0.5, 0.5, -0.7],
        [1.3, 0.86, 0.3],
      ],
      [
        [-0.62, 0.86, -0.98],
        [1.42, 2.3, 0.58],
      ],
      [
        [-1.2, 1.05, -0.8],
        [-0.62, 1.5, 0.4],
      ],
      [
        [1.42, 1, -0.75],
        [2.3, 1.62, 0.35],
      ],
    ],
  ),
  // À l'ouest : le puits et l'abreuvoir
  model("stone", [-10.4, 0, 0], [-8.8, 1, 1.6]),
  ...raised([-15.6, 0, -2.8], [-13.6, 0.8, -2], 0.18),
  // (un cheval y boit, le long de la rue)
  ...raised([-13.15, 0, -2.7], [-11.75, 1.4, -2.1], 0.7),
  box("crate", [-16.4, 0, 2.6], [-15.4, 1, 3.6]),
  // À l'est : un kiosque où l'on monte, la charrette et des caisses
  box("plank", [7, 0, -1.4], [12, 0.35, 2.6]),
  box("plank", [7.8, 0.35, -0.6], [11.2, 0.7, 1.8]),
  box("crate", [9, 0.7, 0.1], [10, 1.7, 1.1]),
  ...[-0.4, 1.6].flatMap((z) => posts([8, 11], z, [0.7, 3.15], "plank", 0.07)),
  ...raised([16.6, 0, 1.4], [18.8, 1.15, 2.8], 0.55),
  box("crate", [20.6, 0, -2.4], [21.6, 1, -1.4]),
  box("crate", [21.6, 0, -2.4], [22.6, 1, -1.4]),
  box("crate", [21.1, 1, -2.4], [22.1, 2, -1.4]),
];

/** Le wagon de marchandises, au bout de la voie : on y grimpe par le sud */
const wagon: Block[] = [
  ...raised([-23.6, 0, -2.4], [-20.8, 1, 4], 0.45),
  box("plank", [-23.6, 0, 4], [-20.8, 1, 6.4], { rise: "z-" }),
  box("crate", [-23.6, 1, -2.4], [-22.6, 2, -1.4]),
  box("crate", [-21.8, 1, 0.8], [-20.8, 2, 1.8]),
];

/** Le panneau de la gare, contre la clôture */
const station = raised([-24, 0, 10.4], [-23.78, 2.8, 13.5], 0.7);

/** Le toit-terrasse de l'épicerie, et le plafond de la boutique (m) */
const DECK = 3.2;
const CEILING = 2.95;
/** Ses deux vitrines : sur la ruelle du saloon, et sur celle du nord */
const STORE_FRONT = pane(-10.2, -8.1);
const STORE_BACK = pane(-19.9, -18.5);

/**
 * L'épicerie, à l'ouest : une boutique qu'on traverse du saloon à la ruelle du nord,
 * sous un toit-terrasse d'où l'on voit la rue.
 */
const store: Block[] = [
  box("plank", [-24, 0, -15], [-17, 0.2, -7]),
  ...wall("z", [-14.65, -7.35], -17.35, [0.2, CEILING], "rock", [
    door(-12.9, -11.1),
    STORE_FRONT,
  ]),
  ...wall("x", [-24, -17], -15, [0.2, CEILING], "rock", [
    door(-22.9, -21.1),
    STORE_BACK,
  ]),
  ...wall("x", [-24, -17], -7.35, [0.2, CEILING], "rock"),
  ...wall("z", [-14.65, -7.35], -24, [0.2, CEILING], "rock"),
  model("plank", [-24, CEILING, -15], [-17, DECK, -7]),
  // Le comptoir, le rayonnage derrière lui, et trois tonneaux dans le coin
  model("plank", [-21.2, 0.2, -11.1], [-20.5, 1.25, -9]),
  model("plank", [-23.65, 0.2, -12.7], [-23.2, 2.35, -7.6]),
  ...[-17.75, -18.5].map((x) =>
    model("plank", [x - 0.3, 0.2, -14.6], [x + 0.3, 1.1, -14]),
  ),
  model("plank", [-18.05, 0.2, -13.9], [-17.45, 1.1, -13.3]),
  // La rampe et son palier, puis les parapets et une caisse sur le toit
  box("plank", [-24, 0, -7], [-22, DECK, -5.2]),
  box("plank", [-22, 0, -7], [-16.6, DECK, -5.2], { rise: "x-" }),
  model("rock", [-22, DECK, -7.4], [-20.2, DECK + 0.95, -7]),
  model("rock", [-18.8, DECK, -7.4], [-17, DECK + 0.95, -7]),
  box("crate", [-20, DECK, -14], [-19, DECK + 1, -13]),
  // L'étal, contre le mur
  ...raised([-17, 0, -14.95], [-16.15, 0.62, -13.75], 0.3),
];

/**
 * La petite scène du saloon, sous la fenêtre du sud. Ici et non avec le saloon : dans
 * l'éditeur de cartes, il garde sa salle d'avant.
 */
const stage = box("plank", [-13.25, 0.2, -7.75], [-11.05, 0.55, -6.35]);

/**
 * La planche des voleurs : de l'étage du saloon au toit de la banque, par-dessus la
 * ruelle. En petits morceaux de rampe, sinon un coin invisible arrêterait les balles
 * sous elle ; le dernier bout, à plat, repose sur la corniche.
 */
const plank: Block[] = [
  ...[0, 1, 2, 3, 4, 5].map((i): Block => {
    const [x, y] = [3.05 / 6, (ROOF - FLOOR[1]) / 6];
    return {
      ...model(
        "plank",
        [-1.6 + x * i, FLOOR[1] + y * i, -12.9],
        [-1.6 + x * (i + 1), FLOOR[1] + y * (i + 1), -11.3],
      ),
      rise: "x+",
    };
  }),
  model("plank", [1.45, ROOF - 0.1, -12.9], [1.8, ROOF, -11.3]),
];

/** Le château d'eau sur sa plateforme, tout au bout */
const tower: Block[] = [
  box("plank", [26.2, 0, 9.4], [32, 2, 15]),
  box("plank", [27.6, 0, 4.2], [30.2, 2, 9.4], { rise: "z+" }),
  ...raised([29.4, 2, 12.4], [32, 5.6, 15], 2.95),
  box("crate", [26.2, 2, 9.4], [27.2, 3, 10.4]),
  box("crate", [25, 0, 1], [26.2, 1.2, 2.2]),
];

/** De quoi se cacher dans les ruelles */
const alleys: Block[] = [
  box("crate", [-4.2, 0, -18], [-3, 1.2, -16.8]),
  box("crate", [5.6, 0, -18], [6.6, 1, -17]),
  box("crate", [6.6, 0, -18], [7.6, 1, -17]),
  box("crate", [-24, 0, 9], [-22.8, 1.2, 10.2]),
  box("crate", [-9.4, 0, 16.8], [-8.2, 1.2, 18]),
  box("crate", [1.8, 0, 14.6], [2.8, 1, 15.6]),
  box("crate", [12, 0, 17], [13, 1, 18]),
  box("crate", [22.6, 0, 16.8], [23.8, 1.2, 18]),
  // Les latrines, et la niche du chien absent
  model("plank", [7.6, 0, -18], [8.7, 2.2, -16.9]),
  model("plank", [19.5, 0, 17.05], [20.3, 0.7, 17.95]),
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
      [29.8, 3.4, 2.6],
    ] as const
  ).map(([x, z, h]) =>
    model("hay", [x - 0.25, 0, z - 0.25], [x + 0.25, h, z + 0.25]),
  ),
  // Le poteau indicateur, planté au milieu de trois tonneaux
  model("plank", [13.14, 0.95, -2.66], [13.26, 2.9, -2.54]),
];

const BOTTLE = [0.1, 0.34, 0.1] as const;
const JUG = [0.24, 0.32, 0.24] as const;
const MELON = [0.3, 0.28, 0.3] as const;
const VASE = [0.2, 0.42, 0.2] as const;
const LAMP = [0.26, 0.46, 0.26] as const;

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

/** De quoi s'exercer : bouteilles, cruches et pastèques, qui se cassent */
const props: PropSpot[] = [
  // Le saloon : le comptoir, l'étagère du bar, les tables, l'étage
  ...set("bottle", BOTTLE, 1.36, [
    ...([-10.2, -9.8, -8.7, -8.3] as const).map((x) => [x, -10.05] as const),
  ]),
  ...set("bottle", BOTTLE, 1.7, [
    ...([-11.5, -11.1, -10.6, -10.2, -9.7, -9.2, -8.7, -8.3] as const).map(
      (x) => [x, -11.93] as const,
    ),
  ]),
  ...set("jug", JUG, 1.15, [
    [-10.65, -7.45],
    [-5.55, -9.65],
    [-4.05, -7.45],
  ]),
  ...set("lamp", LAMP, 4.92, [[-12.95, -9.4]]),
  ...set("bottle", BOTTLE, 4.7, [[-9.85, -9.2]]),
  ...set("lamp", LAMP, 1.5, [[-2.2, -12]]),
  // Sur les tonneaux et les caisses de la rue
  ...set("jug", JUG, 1.02, [
    [-9.3, -5.65],
    [0.2, 6.2],
  ]),
  ...set("jug", JUG, 0.97, [[15, 6.2]]),
  ...set("melon", MELON, 1, [
    [-16.1, 2.95],
    [-15.7, 3.2],
  ]),
  // L'étal, à côté de l'épicerie
  ...set("melon", MELON, 0.6, [
    ...([-14.74, -14.35, -13.96] as const).flatMap((z) =>
      [-16.74, -16.36].map((x) => [x, z] as const),
    ),
  ]),
  ...set("bottle", BOTTLE, 1.7, [
    [9.25, 0.35],
    [9.5, 0.6],
    [9.75, 0.85],
  ]),
  ...set("bottle", BOTTLE, 2, [
    [21.35, -1.65],
    [21.6, -1.65],
    [21.85, -1.65],
  ]),
  // L'épicerie, l'église, le barbier et le shérif
  ...set("melon", MELON, DECK + 1, [
    [-19.7, -13.6],
    [-19.3, -13.3],
  ]),
  ...set("jug", JUG, DECK + 0.95, [
    [-21.2, -7.2],
    [-17.6, -7.2],
  ]),
  // (dans la boutique : le bout du comptoir et un tonneau)
  ...set("bottle", BOTTLE, 1.25, [
    [-20.95, -9.2],
    [-20.7, -9.3],
  ]),
  ...set("melon", MELON, 1.1, [[-17.75, -13.6]]),
  ...set("vase", VASE, 1.15, [
    [16.1, -13.4],
    [16.5, -13.4],
  ]),
  ...set("bottle", BOTTLE, 1.22, [[-1.45, 10.6]]),
  ...set("lamp", LAMP, 1.22, [[-0.85, 10.4]]),
  // Les flacons du barbier, plus petits
  ...set("bottle", [0.06, 0.2, 0.06], 1.08, [
    [31.54, -10.3],
    [31.54, -10.05],
    [31.54, -8.7],
  ]),
  // La grange, l'hôtel et la plateforme du château d'eau
  ...set("jug", JUG, 1.1, [
    [-13.3, 12.45],
    [-19.1, 8.5],
  ]),
  ...set("vase", VASE, 1.4, [[16.75, 9.7]]),
  ...set("jug", JUG, 4.6, [[18.92, 9.12]]),
  ...set("bottle", BOTTLE, 3, [
    [26.45, 9.65],
    [26.7, 9.9],
    [26.95, 10.15],
  ]),
  // Les ruelles
  ...set("jug", JUG, 1, [
    [6, -17.4],
    [7, -17.6],
    [2.3, 15.1],
  ]),
];

/**
 * L'arène des parties : une large rue de western, neuf bâtiments qu'on traverse et
 * des ruelles pour contourner.
 */
export const TOWN: Room = {
  id: "town",
  bar: { name: "au saloon", ...SALOON },
  spawn: facing(-18.6, 0, 0),
  areas: [
    { x: 3.3, y: 0, z: 2.8 },
    { x: 27.8, y: 0, z: -2.3 },
    { x: -20.8, y: DECK, z: -11.3 },
  ],
  bases: [
    { x: 9.75, y: 0, z: -15.75 },
    { x: 10.25, y: 0, z: 15.25 },
  ],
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
    // Sur la scène du saloon, à la vue de tous ; sur la plateforme du château d'eau et
    // chez le barbier
    { x: -12.1, y: 0.55, z: -7.05, gives: PAIR },
    { x: 28.2, y: 2, z: 11.8, gives: PAIR },
    { x: 30.6, y: 0.2, z: -8, gives: PAIR },
    // Sur le toit de l'épicerie, d'où l'on voit toute la rue ; et dans la banque
    { x: -19.6, y: DECK, z: -10.6, gives: BOW },
    { x: 8.4, y: 0.2, z: -12.6, gives: SLING },
    { x: -5.6, y: 0.2, z: 12.2, gives: SLING },
    // Dans une chambre de l'hôtel, près du balcon
    { x: 20.4, y: 3.8, z: 8.3, gives: BOW },
  ],
  kits: [
    // Au milieu de la rue, à découvert ; puis grange, église, hôtel et ruelle nord-est
    { x: 0, y: 0, z: 3.5, gives: "health" },
    { x: -14, y: 0, z: 11.5, gives: "health" },
    { x: 16.5, y: 0.2, z: -11.5, gives: "health" },
    { x: 17.5, y: 0.2, z: 8, gives: "health" },
    { x: 29.5, y: 0, z: -15.5, gives: "health" },
    // Dans l'épicerie, entre ses deux portes et en vue de sa vitrine
    { x: -20.6, y: 0.2, z: -12.4, gives: "health" },
    // Forge, ruelle entre le saloon et la banque, bout de la rue à l'est
    { x: 9.5, y: 0, z: 9.5, gives: "armor" },
    { x: -0.5, y: 0, z: -9.5, gives: "armor" },
    { x: 29.5, y: 0, z: 0.5, gives: "armor" },
  ],
  // Sur le toit de la banque, entre le fronton et le dôme : son rayon se voit de la rue ; et chez le shérif
  boosts: [
    { x: 5.8, y: 4.5, z: -7.5 },
    { x: -3, y: 0.2, z: 8.6 },
  ],
  targets: [],
  // (l'épicerie à la fin : les vitres se suivent par leur rang, en ligne aussi)
  panes: [
    ...PANES,
    ...glaze("z", -17.35, [STORE_FRONT]),
    ...glaze("x", -15, [STORE_BACK]),
  ],
  props,
  blocks: [
    ...[
      ground,
      street,
      wagon,
      station,
      store,
      saloon,
      stage,
      bank,
      plank,
      church,
    ].flat(),
    ...[sheriff, barn, forge, hotel, barber, tower, alleys, clutter].flat(),
  ],
};
