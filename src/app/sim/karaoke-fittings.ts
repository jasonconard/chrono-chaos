import type { Perch } from "./cats";
import type { DoorSpot } from "./doors";
import { FLOORS, type Point } from "./karaoke-shell";
import type { PropSpot } from "./props";
import type { Mark, WardSpot } from "./wards";

const { road: D, one: U, two: V, roof: R } = FLOORS;

/** Les plaques d'égout : elles fument, et la horde en sort */
export const MANHOLES: readonly Point[] = [
  [-11, D, 0.6],
  [9.4, D, -0.6],
  [22.4, D, 1.2],
  [6.2, 0, -19],
  [-3.4, 0, 20.4],
  [15.4, 0, 20.8],
  [12.6, 0, -15],
];

/** Les petites salles du karaoké : où commence chacune, puis sa porte (m) */
export const ROOMS = [-16.9, -12.4, -7.9] as const;
export const ROOM_DOOR = 0.15;

export const DOORS: readonly DoorSpot[] = ROOMS.map((z, i) => ({
  ...{
    x: -5.4,
    y: U,
    z: -(z + ROOM_DOOR + 0.5),
    along: "z",
    wide: 1,
    high: 2.1,
  },
  ...{ hinge: i % 2 ? 1 : -1, into: -1 },
}));

/** Une feuille sur un mur, à cette hauteur du premier étage ; `yaw` : vers où elle regarde */
const mark = (x: number, up: number, z: number, yaw: number): Mark => ({
  ...{ x, y: U + up, z, yaw },
});
/** Au-dessus d'une porte de secours, dedans et dehors */
const escape = (x: number): WardSpot => ({
  ...{ x, y: U, z: -18.3, along: "x", wide: 1.6, high: 2.5 },
  marks: [mark(x, 2.8, -18.1, 0), mark(x, 2.8, -18.5, Math.PI)],
});
const NORTH: readonly WardSpot[] = [
  // Là où l'escalier arrive au premier : au bout du mur, puis en montant
  {
    ...{ x: -5.2, y: U, z: -15, along: "x", wide: 1.6, high: 3.1 },
    marks: [
      mark(-6.2, 1.55, -15, Math.PI),
      mark(-4.4, 1.55, -14.4, -Math.PI / 2),
    ],
  },
  // La passerelle d'un immeuble à l'autre
  {
    ...{ x: -4.2, y: U, z: -16.8, along: "z", wide: 1.6, high: 2.5 },
    marks: [
      mark(-4.4, 2.8, -16.8, -Math.PI / 2),
      mark(-4, 2.8, -16.8, Math.PI / 2),
    ],
  },
  escape(-12.6),
  escape(4.1),
];

/** Les passages du premier étage qu'un talisman ferme, les mêmes de chaque côté */
export const WARDS: readonly WardSpot[] = NORTH.flatMap((spot) => [
  spot,
  {
    ...{ ...spot, x: -spot.x, z: -spot.z },
    marks: spot.marks.map(({ x, y, z, yaw }) => ({
      ...{ x: -x, y, z: -z, yaw: yaw + Math.PI },
    })),
  },
]);

/** Où l'on trouve un talisman : dans la rue, derrière, et à chaque étage */
export const CHARMS = (
  [
    [-2.5, 0, -17.6],
    [8, 0, -6.4],
    [-14.6, 0, -21.1],
    [20.7, 0, -16],
    [-12, U, -6.6],
    [2.4, V, -6.8],
  ] as const
).flatMap(([x, y, z]) => [
  { x, y, z },
  { x: -x, y, z: -z },
]);

const SIZES = {
  bottle: [0.1, 0.34, 0.1],
  carafe: [0.14, 0.3, 0.14],
  mug: [0.13, 0.13, 0.13],
  jug: [0.24, 0.32, 0.24],
  lamp: [0.26, 0.4, 0.26],
  vase: [0.24, 0.42, 0.24],
  plant: [0.6, 1.1, 0.6],
  melon: [0.34, 0.3, 0.34],
} as const;
type Small = keyof typeof SIZES;
/** Un bibelot posé là : la hauteur donnée est celle de ce qui le porte */
const put = (kind: Small, x: number, y: number, z: number): PropSpot => ({
  ...{ kind, x, y: y + SIZES[kind][1] / 2, z, size: SIZES[kind] },
});
const line = (
  kind: Small,
  [x, y, z]: Point,
  step: number,
  count: number,
): PropSpot[] =>
  Array.from({ length: count }, (_, i) => put(kind, x + i * step, y, z));
/** Un écran au mur ; `turn` : vers où il regarde */
const screen = (
  [x, y, z]: Point,
  size: PropSpot["size"],
  turn: number,
): PropSpot => ({ kind: "screen", x, y, z, size, turn });
const EAST = -Math.PI / 2;

/** Ce qui se casse, sans rien changer à la partie */
export const PROPS: readonly PropSpot[] = [
  // Le comptoir des lots : on ne gagne que des melons
  ...[-17, -16.3, -15.6].map((z) => put("melon", -19.65, 1.1, z)),
  put("plant", -19.7, 0, -6),
  put("plant", -8.9, 0, -6.1),
  // La buvette du deuxième, puis le ramen
  put("carafe", -8.9, V + 1.1, -9.3),
  ...[-8.9, -8.5, -8.1].map((z) => put("mug", -8.9, V + 1.1, z)),
  ...line("mug", [5.5, 1.1, -9.65], 0.95, 5),
  ...line("jug", [6, 0.95, -15.7], 1.1, 3),
  put("vase", 1.6, 0.0, -8.8),
  // Le tapis des sushis
  ...line("carafe", [5.35, U + 1.05, -13.65], 1.4, 3),
  ...[-12.6, -10.8, -9].map((z) => put("vase", 5.35, U + 1.05, z)),
  // Le bar : deux rangées au mur, et ce qui reste sur le comptoir
  ...line("bottle", [4.85, V + 2.2, -17.6], 0.35, 11),
  ...line("bottle", [4.95, V + 1.1, -14.3], 1.2, 4),
  put("lamp", 8.9, V + 1.1, -14.45),
  put("lamp", 6, V + 0.9, -9),
  put("lamp", 9.6, V + 0.9, -9),
  put("mug", 6.3, V + 0.9, -8.7),
  put("bottle", 9.35, V + 0.9, -9.3),
  // L'accueil de l'hôtel, et le salon du dernier étage
  put("lamp", 12.5, 1.1, 9.05),
  put("vase", 14.5, 1.1, 9.05),
  put("plant", 19.6, 0, 11.2),
  put("plant", 8.9, V, 17.6),
  // Le bureau du patron : sa lampe, et le thé des visiteurs
  put("lamp", 14.9, V + 0.85, 16.4),
  put("jug", 13.8, V + 0.42, 8.85),
  ...line("mug", [13.1, V + 0.42, 8.6], 0.45, 4),
  // La supérette : la caisse, et le café du soir
  put("jug", -1.5, 1.1, 9.05),
  put("mug", -2.4, 1.1, 9.05),
  ...[7.8, 8.8, 9.8].map((z) => put("melon", -5.45, 1.35, z)),
  // Les petites salles : un écran, deux verres
  ...ROOMS.flatMap((z) => [
    screen([-11.53, U + 1.6, -(z + 0.4)], [0.08, 0.9, 1.5], EAST),
    put("carafe", -7.8, U + 0.75, -(z + 0.6)),
    put("mug", -8.4, U + 0.75, -(z + 0.2)),
  ]),
  // La grande salle
  ...line("bottle", [-8, V + 1.1, 16.05], 0.8, 4),
  put("lamp", -6, V + 0.75, 11.8),
  put("carafe", -9.4, V + 0.75, 11.8),
  put("vase", -4.6, V + 0.4, 5.9),
];

/** Les chats du quartier : au chaud sur les climatiseurs, ou près des cuisines */
export const CATS: readonly Perch[] = [
  [-17.5, R + 1.2, -8.3, 2.4],
  [5.4, R + 1.2, -15, 0.6],
  [17.4, R + 1.2, 8.3, -0.6],
  [-18.4, 1.2, -21.5, 2.9],
  [16.2, 1.2, -19.4, 0.8],
  [-24.6, 1.1, 19.5, -0.4],
  [-3.45, 1.2, -12.2, 1.6],
  // (et celui du ramen, sur le comptoir, qu'on voit de l'avenue)
  [8.83, 1.1, -9.62, 2.9],
];

/** On y entre, la porte joue son air (game/chimes.ts) */
export const CHIME = {
  min: [-11.6, -0.2, 5],
  max: [0.6, 3, 13],
  at: [-1.3, 2.5, 5.2],
} as const;

/** Ses deux entrées : des vitres qui s'écartent quand on approche (game/sliders.ts) */
export const SLIDERS = [
  { x: -1.3, y: 0, z: 5.2, wide: 1.8, high: 2.5 },
  { x: -8.4, y: 0, z: 5.2, wide: 2, high: 2.5 },
] as const;
