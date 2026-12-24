import { Block, Room, facing } from "./room";
import type { PaneSpot } from "./glass";
import type { PropKind, PropSpot } from "./props";
import { BOW, PAIR, SLING } from "./weapon";

type Point = [x: number, y: number, z: number];

const box = (
  look: Block["look"],
  min: Point,
  max: Point,
  more: Pick<Block, "rise" | "hidden" | "edge" | "open"> = {},
): Block => ({ look, min, max, ...more });

/** Porte les collisions d'un modèle du décor (design/town/) : jamais dessiné */
const model = (look: Block["look"], min: Point, max: Point): Block =>
  box(look, min, max, { hidden: true });

/** Une balustrade à barreaux, dessinée par le décor : on tire à travers */
const bars = (min: Point, max: Point): Block =>
  box("plank", min, max, { hidden: true, open: true });

/**
 * Un objet sur pieds : on ne passe pas, mais on tire dessous. Plein à partir de la
 * hauteur `from`, ou seulement là où sont les morceaux `solid`.
 */
const raised = (min: Point, max: Point, from: number): Block[] => [
  bars(min, max),
  model("plank", [min[0], from, min[2]], max),
];
const pieces = (min: Point, max: Point, solid: [Point, Point][]): Block[] => [
  bars(min, max),
  ...solid.map(([a, b]) => model("plank", a, b)),
];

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

/** Le contour, dessiné par le décor : voir `Block.edge` */
const edge = (kind: NonNullable<Block["edge"]>, min: Point, max: Point) =>
  box("sand", min, max, { hidden: true, edge: kind });

/** Ce que montre l'impact d'une balle sur les murs de chaque bâtiment */
const WALL = {
  ...{ saloon: "siding", sheriff: "stone", barn: "siding", bank: "stone" },
  ...{ church: "siding", forge: "plank", hotel: "siding", barber: "siding" },
} as const satisfies Record<string, Block["look"]>;

/** Une rampe coupée en `x` : aucun morceau n'en chevauche un autre */
function split(ramp: Block, x: number): Block[] {
  const { min, max, rise } = ramp;
  const t = (x - min[0]) / (max[0] - min[0]);
  const y = min[1] + (max[1] - min[1]) * (rise === "x+" ? t : 1 - t);
  const west: Block = { ...ramp, max: [x, max[1], max[2]] };
  const east: Block = { ...ramp, min: [x, min[1], min[2]] };
  const [low, high] = rise === "x+" ? [west, east] : [east, west];
  return [
    { ...low, max: [low.max[0], y, low.max[2]] },
    { ...high, min: [high.min[0], y, high.min[2]] },
    // (plein jusqu'au sol)
    model(ramp.look, [...high.min], [high.max[0], y, high.max[2]]),
  ];
}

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

/** Les vitres d'un mur, au milieu de son épaisseur */
const glaze = (
  along: "x" | "z",
  at: number,
  holes: readonly Hole[],
): PaneSpot[] =>
  holes.map(({ from, to, sill = 0, top }) => {
    const [side, deep] = [(from + to) / 2, at + THICK / 2];
    return {
      ...(along === "x" ? { x: side, z: deep } : { x: deep, z: side }),
      ...{ y: (sill + top) / 2, along, wide: to - from, high: top - sill },
    };
  });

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

const pane = (from: number, to: number): Hole => ({
  ...{ from, to, sill: 1.15, top: 2.35 },
});

const paneUp = (from: number, to: number): Hole => ({
  ...{ from, to, sill: 4.8, top: 6 },
});

/** (la grange et la forge restent ouvertes au vent, le shérif a des barreaux) */
const panes: PaneSpot[] = [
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

const door = (from: number, to: number): Hole => ({ from, to, top: 2.8 });

/** Des poteaux alignés, dessinés par le décor (design/town/buildings.py) */
const posts = (
  xs: readonly number[],
  z: number,
  [y0, y1]: readonly [number, number],
  look: Block["look"] = "plank",
  half = 0.1,
): Block[] =>
  xs.map((x) =>
    model(look, [x - half, y0, z - half], [x + half, y1, z + half]),
  );

/** Des tonneaux sous un porche */
const barrels = (xs: readonly number[], z: number): Block[] =>
  posts(xs, z, [0.2, 1], "plank", 0.3);

const ground: Block[] = [
  box("sand", [-24, -0.5, -18], [32, 0, 18]),
  // La clôture tout autour, et le désert derrière
  edge("fence", [-25, 0, -19], [33, 6, -18]),
  edge("fence", [-25, 0, 18], [33, 6, 19]),
  edge("fence", [-25, 0, -18], [-24, 6, 18]),
  edge("fence", [32, 0, -18], [33, 6, 18]),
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

/** L'épicerie : pleine, avec un toit-terrasse au-dessus de la rue */
const store: Block[] = [
  model("rock", [-24, 0, -15], [-17, 2.4, -7]),
  box("plank", [-24, 0, -7], [-22, 2.4, -5.2]),
  box("plank", [-22, 0, -7], [-16.6, 2.4, -5.2], { rise: "x-" }),
  model("rock", [-22, 2.4, -7.4], [-20.2, 3.35, -7]),
  model("rock", [-18.8, 2.4, -7.4], [-17, 3.35, -7]),
  box("crate", [-20, 2.4, -14], [-19, 3.4, -13]),
  // L'étal de pastèques, contre le mur
  ...raised([-17, 0, -14.95], [-16.15, 0.62, -13.75], 0.3),
];

/** Le plancher des étages : dessous et dessus (m) */
const FLOOR = [3.4, 3.8] as const;
/** La balustrade d'un étage : on s'y accroupit, on peut sauter par-dessus */
const RAIL = 0.85;

const rail = (x0: number, z0: number, x1: number, z1: number): Block =>
  bars([x0, FLOOR[1], z0], [x1, FLOOR[1] + RAIL, z1]);

/** Une porte ou une fenêtre d'étage */
const doorUp = (from: number, to: number): Hole => ({ from, to, top: 6.1 });
/**
 * Un escalier plein, dessiné par le décor : du sol `low`, en `foot`, jusqu'au
 * plancher de l'étage, en `head`.
 */
const stairs = (
  [foot, head]: [number, number],
  [z0, z1]: [number, number],
  low: number,
): Block => ({
  ...model(
    "plank",
    [Math.min(foot, head), low, z0],
    [Math.max(foot, head), FLOOR[1], z1],
  ),
  rise: head > foot ? "x+" : "x-",
});

/** Hauteur d'une main courante au-dessus des marches, et épaisseur (m) */
const HAND = 0.95;
const GRIP = 0.1;

/**
 * La main courante d'un escalier, sur son bord `z-` ou `z+` : des barreaux qui
 * suivent la pente, par-dessus les marches.
 */
function banister({ min, max, rise }: Block, side: "z-" | "z+"): Block[] {
  const [z0, z1] =
    side === "z-" ? [min[2], min[2] + GRIP] : [max[2] - GRIP, max[2]];
  const foot = min[1] + HAND;
  return [
    {
      ...bars([min[0], foot, z0], [max[0], max[1] + HAND, z1]),
      ...(rise && { rise }),
    },
    bars([min[0], min[1], z0], [max[0], foot, z1]),
  ];
}

/** Les quatre escaliers : dans la salle et dans la ruelle, au saloon et à l'hôtel */
const HALL_STAIRS = stairs([-6.2, -11], [-13.65, -12.15], 0.2);
const SALOON_ALLEY = stairs([-11.8, -7], [-15.5, -14], 0);
const HOTEL_STAIRS = stairs([16.2, 21], [11.75, 13.25], 0.2);
const HOTEL_ALLEY = stairs([22, 17.2], [13.6, 15.1], 0);

/** Un morceau de plancher ; `seen` : dans une pièce, sinon caché par la façade */
const slab = (
  [x0, x1]: [number, number],
  [z0, z1]: [number, number],
  seen = true,
): Block =>
  (seen ? box : model)("plank", [x0, FLOOR[0], z0], [x1, FLOOR[1], z1]);

/** Le saloon en entier, étage compris */
export const SALOON = { min: [-13.6, 0, -14], max: [-1.6, 7, -6] } as const;

/**
 * Le saloon : le cœur de la ville, avec quatre entrées et deux fenêtres. À l'étage,
 * une salle de jeu, une chambre et le balcon ; on y monte par la salle ou par la
 * ruelle.
 */
const saloon: Block[] = [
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
  // Le comptoir et son meuble à bouteilles, trois tables et le piano
  model("plank", [-11.4, 0.2, -10.3], [-7, 1.35, -9.7]),
  model("plank", [-11.8, 0.2, -12.15], [-8, 2.6, -11.85]),
  ...barrelTable(-10.45, -7.65),
  ...barrelTable(-5.35, -9.85),
  ...barrelTable(-3.85, -7.65),
  model("plank", [-2.75, 0.2, -13.4], [-1.95, 1.5, -11.6]),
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
  ...wall("z", [-13.65, -6.35], -1.95, [FLOOR[1], 6.8], WALL.saloon, [
    doorUp(-13, -11.2),
    ...GLASS.saloonEast,
  ]),
  model("siding", [-13.6, 6.8, -14], [-1.6, 7.2, -6]),
  // La cloison de la chambre, le lit, la commode et la table de jeu
  model("siding", [-5.9, 3.8, -9.2], [-5.55, 6.8, -6.35]),
  model("plank", [-3.1, 3.8, -9.6], [-1.95, 4.5, -7.5]),
  model("plank", [-13.25, 3.8, -9.6], [-12.65, 4.9, -8.2]),
  ...raised([-10.8, 3.8, -10], [-9.6, 4.7, -8.8], 4.6),
  // Le porche
  ...posts([-13.44, -10.6, -9.05, -6.15, -4.6, -1.76], -4.16, [0.2, 3.5]),
  ...barrels([-13.15, -9.3, -2.1], -5.65),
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
const ROOF = 4.5;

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

/** Le parapet du toit de la banque : on le saute, pour redescendre */
const parapet = (x0: number, z0: number, x1: number, z1: number): Block =>
  model("stone", [x0, ROOF, z0], [x1, 5.17, z1]);

/**
 * La banque : un guichet, et la chambre forte au fond. Sur le toit, on tourne autour
 * du dôme ; le fronton cache la rue juste devant.
 */
const bank: Block[] = [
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
    ...raised([13.55, 0.2, z], [15.2, 1.05, z + 0.4], 0.55),
    ...raised([17.4, 0.2, z], [19.05, 1.05, z + 0.4], 0.55),
  ]),
  // L'autel, l'harmonium et le pupitre
  model("plank", [15.6, 0.2, -13.65], [17, 1.15, -13.17]),
  model("plank", [13.6, 0.2, -6.51], [14.9, 1.3, -5.95]),
  model("plank", [18.35, 0.2, -6.8], [18.75, 1.25, -6.4]),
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
  // La grille de cette fenêtre : une prison, tout de même
  bars([0.35, 1.15, 8.4], [0.5, 2.35, 10]),
  model("stone", [-7.4, 3.4, 6.6], [0.6, 3.8, 13.6]),
  model("stone", [-7.4, 3.8, 6.6], [0.6, 5, 6.95]),
  // Le porche
  ...posts([-7.26, -4.8, -2, 0.44], 5.1, [0.2, 3.1]),
  ...barrels([-7.05, 0.2], 6.2),
  bars([-7.16, 0.2, 5.05], [-4.9, 1.05, 5.15]),
  bars([-1.9, 0.2, 5.05], [0.34, 1.05, 5.15]),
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
  // Rosalie, l'âne, dans sa stalle
  ...raised([-15.35, 0, 12.35], [-14.75, 1.25, 13.65], 0.6),
];

/** La forge : ouverte sur la rue, avec son foyer et son enclume */
const forge: Block[] = [
  ...wall("x", [4.2, 11.4], 12.6, [0, 3.2], WALL.forge, [door(8.6, 10.8)]),
  ...wall("z", [7.6, 12.6], 4.2, [0, 3.2], WALL.forge, [pane(9, 11)]),
  ...wall("z", [7.6, 12.6], 11.05, [0, 3.2], WALL.forge),
  model("plank", [4.2, 3.2, 7], [11.4, 3.6, 12.95]),
  box("stone", [5, 0, 10.9], [7, 1.3, 12.6]),
  model("stone", [7.2, 0, 8.6], [8.1, 0.9, 9.2]),
  // Le soufflet, et le tas de bûches derrière
  model("plank", [7, 0, 11.5], [7.65, 0.85, 11.9]),
  model("plank", [4.45, 0, 12.95], [6.45, 0.9, 13.45]),
];

/**
 * L'hôtel : la réception, et deux chambres à l'étage avec leur balcon ; on y monte
 * par l'escalier du fond ou par la ruelle.
 */
const hotel: Block[] = [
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
  model("hay", [20.5, 0.2, 7], [22.2, 1.1, 7.8]),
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
  model("plank", [14.95, 3.8, 7.9], [16, 4.5, 9.9]),
  model("plank", [21.4, 3.8, 7.6], [22.45, 4.5, 9.6]),
  model("plank", [14.95, 3.8, 10.3], [15.5, 5.8, 11.4]),
  model("plank", [18.67, 3.8, 8.6], [19.1, 4.6, 9.3]),
  // Le porche, et sa balustrade de part et d'autre de l'entrée
  ...posts([14.8, 15.9, 17.8, 20.3, 22.6], 4.94, [0.2, 3.5]),
  bars([14.9, 0.2, 4.89], [15.8, 0.98, 4.99]),
  bars([20.4, 0.2, 4.89], [22.5, 0.98, 4.99]),
  ...barrels([15], 6.2),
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
  ...wall("z", [-12.65, -6.35], 31.65, [0.2, 3.2], WALL.barber),
  model("plank", [25, 3.2, -13], [32, 3.6, -6]),
  model("siding", [25, 3.6, -6.35], [32, 4.8, -6]),
  // Le fauteuil : l'assise et le dossier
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
  // Le saloon : le comptoir, le haut du meuble à bouteilles, les tables, l'étage
  ...set("bottle", BOTTLE, 1.36, [
    ...([-10.2, -9.8, -8.7, -8.3] as const).map((x) => [x, -10.05] as const),
  ]),
  ...set("bottle", BOTTLE, 2.66, [
    ...([-11.5, -11.1, -10.7, -10.2, -9.8, -9.3, -8.8, -8.4] as const).map(
      (x) => [x, -12] as const,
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
  ...set("melon", MELON, 3.4, [
    [-19.7, -13.6],
    [-19.3, -13.3],
  ]),
  ...set("jug", JUG, 3.35, [
    [-21.2, -7.2],
    [-17.6, -7.2],
  ]),
  ...set("vase", VASE, 1.15, [
    [16.1, -13.4],
    [16.5, -13.4],
  ]),
  ...set("bottle", BOTTLE, 1.22, [[-1.45, 10.6]]),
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
 * L'arène des parties : une large rue de western, huit bâtiments qu'on traverse et
 * des ruelles pour contourner.
 */
export const TOWN: Room = {
  id: "town",
  bar: { name: "au saloon", ...SALOON },
  spawn: facing(-18.6, 0, 0),
  areas: [
    { x: 3.3, y: 0, z: 2.8 },
    { x: 27.8, y: 0, z: -2.3 },
    { x: -20.8, y: 2.4, z: -11.3 },
  ],
  bases: [
    { x: 18.75, y: 0, z: -16.25 },
    { x: -14.25, y: 0, z: 16.25 },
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
    // Derrière le comptoir du saloon, sur la plateforme du château d'eau et
    // chez le barbier
    { x: -9.4, y: 0.2, z: -11.1, gives: PAIR },
    { x: 28.2, y: 2, z: 11.8, gives: PAIR },
    { x: 30.6, y: 0.2, z: -8, gives: PAIR },
    // Sur le toit de l'épicerie, d'où l'on voit toute la rue ; et dans la banque
    { x: -19.6, y: 2.4, z: -10.6, gives: BOW },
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
    // Forge, ruelle entre le saloon et la banque, bout de la rue à l'est
    { x: 9.5, y: 0, z: 9.5, gives: "armor" },
    { x: -0.5, y: 0, z: -9.5, gives: "armor" },
    { x: 29.5, y: 0, z: 0.5, gives: "armor" },
  ],
  targets: [],
  panes,
  props,
  blocks: [
    ...[
      ground,
      street,
      wagon,
      station,
      store,
      saloon,
      bank,
      plank,
      church,
    ].flat(),
    ...[sheriff, barn, forge, hotel, barber, tower, alleys, clutter].flat(),
  ],
};
