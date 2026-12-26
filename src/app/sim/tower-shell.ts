import type { DoorSpot } from "./doors";
import type { PaneSpot } from "./glass";
import { Masonry } from "./masonry";
import type { Block } from "./room";

/** Les trois étages : 60, 61 et 62 (hauteur du sol, m) */
export const FLOORS = [0, 3.6, 7.2] as const;
/** Du sol au faux plafond, et épaisseur d'un plancher */
export const CLEAR = 3.2;
const SLAB = 0.4;
/** Demi-longueur et demi-largeur de la tour ; épaisseur des murs */
export const [LONG, WIDE] = [20, 15];
const WALL = 0.35;
/** Hauteur des passages, et des garde-corps */
const DOOR = 2.3;
export const RAIL = 0.85;
/** Haut des baies vitrées */
const HEAD = 2.85;
/** Les vitres des façades sont au nu extérieur : on ne marche pas devant */
const PANE = 0.1;

const [LOW, MID, TOP] = FLOORS;

/** Les trous dans les planchers : x0, z0, x1, z1, et l'étage percé */
export const HOLES = {
  /** Dégât des eaux : de la cuisine aux toilettes */
  leak: [-17.7, -11.7, -15.4, -9.3, MID],
  /** Explosion : d'un bureau au hall */
  blast: [-14, 8.5, -11.5, 11, MID],
  /** Le chantier : au-dessus des bureaux, puis au-dessus des serveurs */
  works: [12, 8, 14.6, 10.4, TOP],
  wires: [0.9, -11.6, 3.2, -9.3, TOP],
} as const;

/** Un passage ou une baie dans un mur : le décor l'encadre */
export interface Opening {
  readonly way: "x" | "z";
  /** Les deux faces du mur, puis l'étendue le long du mur, et en hauteur */
  readonly deep: readonly [number, number];
  readonly span: readonly [number, number];
  readonly high: readonly [number, number];
  readonly glass: boolean;
}

/** Hauteur des cloisons des cabines (m) */
const STALL = 2.1;

const m = new Masonry();
const openings: Opening[] = [];
const panes: PaneSpot[] = [];

type Side = "N" | "S" | "W" | "E";
type Point = readonly [x: number, y: number, z: number];

/** Une boîte donnée le long d'un mur : de `a` à `b`, entre `out` et `into` */
const along = (
  wall: Side,
  [a, b]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [p, q]: readonly [number, number],
): [Point, Point] =>
  wall === "N" || wall === "S"
    ? [
        [a, y0, p],
        [b, y1, q],
      ]
    : [
        [p, y0, a],
        [q, y1, b],
      ];

/** Des vitres côte à côte dans une ouverture, d'environ 2 m chacune */
function glaze(
  wall: Side,
  at: number,
  [a, b]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  firm: boolean,
): void {
  const count = Math.ceil((b - a) / 2.3);
  const wide = (b - a) / count;
  for (let i = 0; i < count; i++) {
    const middle = a + (i + 0.5) * wide;
    const spot = {
      ...{ y: (y0 + y1) / 2, wide, high: y1 - y0 },
      ...(firm ? { firm: true as const } : {}),
    };
    panes.push(
      wall === "N" || wall === "S"
        ? { x: middle, z: at, along: "x", ...spot }
        : { x: at, z: middle, along: "z", ...spot },
    );
  }
}

/** Les façades : `f` pleine hauteur, `l` allège basse, `m` allège haute, `o` sans vitre */
const SILLS = { f: 0, l: 0.45, m: 0.85, o: 0 } as const;

/** Huit travées au nord et au sud ; six à l'ouest et à l'est, de part et d'autre de l'escalier */
const NORTH_SOUTH = Array.from({ length: 8 }, (_, i) => {
  const a = -19.1 + i * 4.775;
  return [a, a + 4.075] as const;
});
const WEST_EAST = [
  ...([
    [-14.1, -10.7],
    [-10, -7.1],
    [-6.3, -4.95],
    [4.95, 6.3],
    [7.1, 10],
    [10.7, 14.1],
  ] as const),
];

function facade(floor: number, wall: Side, bays: string): void {
  const long = wall === "N" || wall === "S";
  const [half, edge] = long ? [LONG, WIDE] : [WIDE - WALL, LONG];
  const way = wall === "N" || wall === "W" ? -1 : 1;
  const [p, q] = [way * edge, way * (edge - WALL)].sort((a, b) => a - b);
  const deep = [p!, q!] as const;
  const [min, max] = along(wall, [-half, half], [floor, floor + CLEAR], deep);
  m.put({ look: "wall", min, max, hidden: true, brink: true });
  [...bays].forEach((kind, i) => {
    if (kind === "-") {
      return;
    }
    const span = (long ? NORTH_SOUTH : WEST_EAST)[i]!;
    const high = [
      floor + SILLS[kind as keyof typeof SILLS],
      floor + HEAD,
    ] as const;
    m.carve(...along(wall, span, high, deep));
    if (kind === "o") {
      // (des garde-corps de chantier, et le vide)
      const rail = [way * (edge - 0.1), way * edge].sort((a, b) => a - b);
      m.bars(...along(wall, span, [floor, floor + RAIL], [rail[0]!, rail[1]!]));
    } else {
      glaze(wall, way * (edge - PANE), span, high, true);
    }
  });
}

/** Un mur intérieur, avec ses passages et ses vitres (`sill` : leur appui) */
interface Gap {
  readonly from: number;
  readonly to: number;
  readonly sill?: number;
}
function wall(
  floor: number,
  way: "x" | "z",
  at: number,
  [a, b]: readonly [number, number],
  gaps: readonly Gap[] = [],
): void {
  const side = way === "x" ? "N" : "W";
  const deep = [at, at + WALL] as const;
  m.fill("wall", ...along(side, [a, b], [floor, floor + CLEAR], deep));
  for (const { from, to, sill } of gaps) {
    const high = [
      floor + (sill ?? 0),
      floor + (sill === undefined ? DOOR : 2.6),
    ] as const;
    m.carve(...along(side, [from, to], high, deep));
    openings.push({
      ...{ way, deep, span: [from, to], high, glass: sill !== undefined },
    });
    if (sill !== undefined) {
      glaze(side, at + WALL / 2, [from, to], high, false);
    }
  }
}
const door = (from: number, to: number): Gap => ({ from, to });
const glass = (from: number, to: number, sill = 0.45): Gap => ({
  ...{ from, to, sill },
});

// ---- les planchers et le toit, puis les façades
for (const y of [...FLOORS, TOP + CLEAR + SLAB]) {
  m.fill("floor", [-LONG, y - SLAB, -WIDE], [LONG, y, WIDE]);
}
facade(LOW, "N", "---llllm");
facade(LOW, "S", "lmffffml");
facade(LOW, "W", "--ffll");
facade(LOW, "E", "mlffll");
facade(MID, "N", "mm----ll");
facade(MID, "S", "lmmllmlf");
facade(MID, "W", "mlfflm");
facade(MID, "E", "llffml");
facade(TOP, "N", "llmloolm");
facade(TOP, "S", "ffflloom");
facade(TOP, "W", "mlffff");
facade(TOP, "E", "lofflo");

// ---- l'atrium, ouvert sur les trois étages, et le grand escalier
m.carve([-7, MID - SLAB, -4], [4.8, MID, 4])
  .carve([4.8, MID - SLAB, -2], [7, MID, 4])
  .fill("floor", [1, MID - SLAB, 2], [3, MID, 4])
  .carve([-4.8, TOP - SLAB, -4], [7, TOP, 4])
  .carve([-7, TOP - SLAB, -4], [-4.8, TOP, 2]);
m.stairs("x+", "stone", [-1, LOW, -4], [4.8, MID, -2])
  .stairs("x-", "stone", [-4.8, MID, 2], [1, TOP, 4])
  .fill("stone", [-3.3, LOW, 2.7], [-2.7, MID, 3.3]);
// Les garde-corps de la coursive, au 61e puis au 62e
m.bars([-7, MID, -4.1], [4.8, MID + RAIL, -4])
  .bars([4.8, MID, -2], [7.1, MID + RAIL, -1.9])
  .bars([7, MID, -1.9], [7.1, MID + RAIL, 4])
  .bars([3.1, MID, 4], [7.1, MID + RAIL, 4.1])
  .bars([3, MID, 1.9], [3.1, MID + RAIL, 4.1])
  .bars([1, MID, 1.9], [3, MID + RAIL, 2])
  .bars([-7.1, MID, -4.1], [-7, MID + RAIL, 4.1])
  .bars([-7, MID, 4], [-4.8, MID + RAIL, 4.1]);
m.bars([-7, TOP, -4.1], [7, TOP + RAIL, -4])
  .bars([7, TOP, -4.1], [7.1, TOP + RAIL, 4.1])
  .bars([-4.8, TOP, 4], [7, TOP + RAIL, 4.1])
  .bars([-7.1, TOP, -4.1], [-7, TOP + RAIL, 1.9])
  .bars([-7.1, TOP, 1.9], [-4.8, TOP + RAIL, 2]);
for (const y of FLOORS) {
  for (const [x, z] of [
    [-7.9, -4.9],
    [7.3, -4.9],
    [-7.9, 4.3],
    [7.3, 4.3],
  ] as const) {
    m.fill("stone", [x, y, z], [x + 0.6, y + CLEAR, z + 0.6]);
  }
  // Les ascenseurs, en panne à tous les étages
  m.fill("stone", [10.2, y, -2.8], [13.2, y + CLEAR, 2.8]);
}

/**
 * Une cage d'escalier fermée : deux volées côte à côte, qui montent en sens inverse.
 * Celle de l'est est la même, tournée d'un demi-tour.
 */
function stairwell(turned: boolean): void {
  const spin = ([x, y, z]: Point): Point => (turned ? [-x, y, -z] : [x, y, z]);
  const turn = (a: Point, b: Point): [Point, Point] => {
    const [p, q] = [spin(a), spin(b)];
    return [
      [Math.min(p[0], q[0]), a[1], Math.min(p[2], q[2])],
      [Math.max(p[0], q[0]), b[1], Math.max(p[2], q[2])],
    ];
  };
  for (const y of FLOORS) {
    const roof = y + CLEAR;
    m.fill("wall", ...turn([-15.95, y, -4.75], [-15.6, roof, 4.75]))
      .fill("wall", ...turn([-19.65, y, -4.75], [-15.95, roof, -4.4]))
      .fill("wall", ...turn([-19.65, y, 4.4], [-15.95, roof, 4.75]))
      .fill("wall", ...turn([-17.975, y, -2.7], [-17.625, roof, 2.7]))
      .carve(...turn([-15.95, y, -4.35], [-15.6, y + DOOR, -2.75]))
      .carve(...turn([-15.95, y, 2.75], [-15.6, y + DOOR, 4.35]));
  }
  m.stairs(
    ...([turned ? "z-" : "z+", "stone"] as const),
    ...turn([-19.65, LOW, -2.7], [-17.975, MID, 2.7]),
  );
  m.stairs(
    ...([turned ? "z+" : "z-", "stone"] as const),
    ...turn([-17.625, MID, -2.7], [-15.95, TOP, 2.7]),
  );
  m.bars(...turn([-19.65, MID, -2.8], [-17.975, MID + RAIL, -2.7]));
  m.bars(...turn([-17.625, TOP, 2.7], [-15.95, TOP + RAIL, 2.8]));
}
stairwell(false);
stairwell(true);

// ---- 60e : au nord, les toilettes, la salle de réunion et le vestiaire ; au sud, le hall
wall(
  LOW,
  "x",
  -6.85,
  [-19.65, 19.65],
  [
    ...[door(-19, -17.4), door(-12, -10.4), door(-9.4, -7.8)],
    ...[glass(-7.2, -3.4, 0.85), glass(-2.6, 1.8, 0.85), door(2.4, 4)],
    ...[door(6.4, 8), door(16.6, 18.2)],
  ],
);
wall(LOW, "z", -14.85, [-14.65, -9.2]);
wall(LOW, "z", -10.1, [-14.65, -6.85]);
wall(LOW, "z", 4.25, [-14.65, -6.85], [door(-11.8, -10.2)]);
// Les cabines : une porte d'un mètre chacune, au milieu d'une case du chemin des bots
for (const x of [-18.25, -16.6, -12.4]) {
  m.fill("wall", [x, LOW, -14.65], [x + WALL, LOW + STALL, -13]);
}
for (const [from, to] of [
  ...([
    [-19.65, -19.25],
    [-17.9, -17.75],
    [-16.75, -16.6],
    [-15.25, -14.85],
    [-14.5, -13.75],
    [-12.75, -12.4],
  ] as const),
]) {
  m.fill("wall", [from, LOW, -13.12], [to, LOW + STALL, -13]);
}
/** Elles s'ouvrent vers l'intérieur, contre une cloison */
export const DOORS: readonly DoorSpot[] = (
  [
    [-18.75, 1],
    [-17.25, 1],
    [-15.75, -1],
    [-13.25, 1],
  ] as const
).map(([x, hinge]) => ({
  ...{ x, y: LOW, z: -13.06, along: "x", wide: 1, high: 2 },
  ...{ hinge, into: -1 },
}));
// La gaine d'aération, d'une cabine à la salle de réunion
m.fill("wall", [-9.75, LOW, -14.65], [-5.1, LOW + CLEAR, -12.75]).carve(
  [-10.1, LOW, -14.3],
  [-5.1, LOW + 1.25, -13.1],
);
// Le hall : deux colonnes, et deux murs qui coupent les longues vues
for (const x of [-6.4, 5.7]) {
  m.fill("stone", [x, LOW, 8.6], [x + 0.7, LOW + CLEAR, 9.3]);
}
m.fill("wall", [-10.4, LOW, 6.6], [-10.05, LOW + 2.4, 11.4]);
m.fill("wall", [14, LOW, 6.4], [14.35, LOW + 2.4, 10.4]);

// ---- 61e : cuisine, serveurs, photocopieuse ; bureaux vitrés et open space
wall(
  MID,
  "x",
  -6.85,
  [-19.65, 19.65],
  [
    ...[door(-19.2, -17.6), glass(-16.6, -13.4), door(-12.4, -10.8)],
    // (les serveurs : une porte à chaque bout de leur baie)
    ...[door(-9.5, -7.9), glass(-7.6, -3.4), door(-1.2, 0.4)],
    door(6, 7.6),
    ...[glass(9.9, 14.9), door(16.4, 18)],
  ],
);
wall(MID, "z", -10.1, [-14.65, -6.85], [door(-13.6, -12)]);
wall(MID, "z", 4.25, [-14.65, -6.85], [door(-10.4, -8.8)]);
wall(MID, "z", 9.05, [-14.65, -6.85], [door(-10.4, -8.8), glass(-12.6, -11)]);
m.fill("wall", [4.6, MID, -14.65], [9.05, MID + CLEAR, -12.9]).carve(
  [4.25, MID, -14.4],
  [9.4, MID + 1.25, -13.2],
);
wall(
  MID,
  "x",
  6.5,
  [-19.65, -9.75],
  [
    ...[door(-19.2, -17.6), glass(-17, -15.4), glass(-14, -13)],
    door(-12.4, -10.8),
  ],
);
wall(MID, "z", -14.85, [6.85, 14.65], [door(12.2, 13.8), glass(7.6, 11.4)]);
wall(MID, "z", -10.1, [6.85, 14.65], [door(12.2, 13.8), glass(7.6, 11.4)]);

// ---- 62e : secrétariat, salon privé et bureau du patron ; à l'est, le chantier
wall(
  TOP,
  "x",
  -6.85,
  [-19.65, -5.3],
  [
    ...[door(-19.2, -17.6), glass(-16.8, -13), door(-12.2, -10.6)],
    door(-7.8, -6.2),
  ],
);
wall(TOP, "z", -10.1, [-14.65, -6.85], [door(-13.4, -11.8)]);
wall(TOP, "z", -5.3, [-14.65, -6.5], [door(-13.4, -11.8)]);
wall(
  TOP,
  "x",
  6.5,
  [-19.65, -5.3],
  [...[door(-19.2, -17.6), glass(-16.8, -13.4), door(-12, -10.2)]],
);
wall(TOP, "z", -5.3, [6.5, 14.65], [door(12.4, 14)]);
/**
 * Le coffre du patron, où l'on entre ; une gaine passe dessus et finit au chantier.
 * On y monte par une plateforme où l'on tient debout : son bord bas oblige à s'accroupir.
 */
export const SAFE = TOP + 1.8;
export const VENT = { x: -3.2, z0: 7.2, z1: 8.4, roof: TOP + 3.05 } as const;
const INNER = SAFE - 0.03;
m.fill("stone", [-8, TOP, 6.85], [-5.3, SAFE, 9.6])
  .carve([-7.65, TOP, 6.85], [-5.3, INNER, 9.25])
  .carve([-8, TOP, 6.85], [-7.65, INNER, 8.9]);
m.fill("wall", [-8, SAFE, 6.85], [-5.3, TOP + CLEAR, 8.75])
  .fill("wall", [-4.95, TOP, 6.85], [VENT.x, TOP + CLEAR, 8.75])
  .carve([-8, SAFE, VENT.z0], [VENT.x, VENT.roof, VENT.z1]);
/** Le chantier : cloisons à moitié montées */
wall(TOP, "x", -6.85, [4.4, 9.4]);
wall(TOP, "x", -6.85, [12.2, 15.6]);
wall(TOP, "z", 9.05, [-14.65, -11.2]);
wall(TOP, "z", 9.05, [6.4, 11.2]);

for (const [x0, z0, x1, z1, y] of Object.values(HOLES)) {
  m.carve([x0, y - SLAB, z0], [x1, y, z1]);
}

/** Murs, planchers et escaliers : dessinés par design/tower/tower.py */
export const SHELL: readonly Block[] = m.blocks;
export const PANES: readonly PaneSpot[] = panes;
export const OPENINGS: readonly Opening[] = openings;
