import { Masonry } from "./masonry";
import type { PropKind, PropSpot } from "./props";
import type { Block } from "./room";
import { CLEAR, FLOORS, VENT } from "./tower-shell";

const [LOW, MID, TOP] = FLOORS;
type Point = readonly [x: number, y: number, z: number];

/** Un meuble : design/tower/tower.py en dessine le modèle dans cette boîte */
export interface Fitting {
  readonly kind: string;
  readonly min: Point;
  readonly max: Point;
  /** Vers où il fait face */
  readonly face: Face;
}
type Face = "N" | "S" | "E" | "W";
const TURN: Record<Face, number> = {
  ...{ N: 0, S: Math.PI, E: -Math.PI / 2, W: Math.PI / 2 },
};

/** Une lampe : la lumière du décor en est calculée d'avance */
export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Longueur du tube, et son axe */
  readonly long: number;
  readonly along: "x" | "z";
  /** `sick` clignote, `alarm` est rouge et respire, `warm` est chaude */
  readonly kind: "neon" | "sick" | "alarm" | "warm";
  readonly power: number;
}

const m = new Masonry();
const fittings: Fitting[] = [];
const props: PropSpot[] = [];
const lamps: Lamp[] = [];

/** Pose un meuble : plein, sauf sous la hauteur `under` s'il a des pieds */
function put(
  kind: string,
  min: Point,
  max: Point,
  face: Face = "S",
  under = 0,
): void {
  fittings.push({ kind, min, max, face });
  if (under > 0) {
    m.raised(min, max, min[1] + under);
  } else {
    m.fill("crate", min, max);
  }
}
/** Un meuble à claire-voie : arrête les corps, pas les balles */
function cage(kind: string, min: Point, max: Point, face: Face = "S"): void {
  fittings.push({ kind, min, max, face });
  m.bars(min, max);
}
/** De (droite, devant) du meuble à (est, sud) de la tour */
const spin: Record<Face, (side: number, front: number) => [number, number]> = {
  ...{ S: (a, b) => [a, b], N: (a, b) => [-a, -b] },
  ...{ E: (a, b) => [b, -a], W: (a, b) => [-b, a] },
};
/**
 * Un meuble ouvert dessous : arrête les corps en entier, les balles par ses `parts`
 * pleines, données depuis son centre au sol (droite, hauteur, devant). Aucune ne monte
 * à hauteur d'abri (COVER.low) si l'on n'est pas vraiment caché derrière.
 */
function frame(
  kind: string,
  min: Point,
  max: Point,
  face: Face,
  parts: readonly (readonly [Point, Point])[],
): void {
  fittings.push({ kind, min, max, face });
  const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
  m.hollow(
    ...([min, max] as const),
    parts.map(([a, b]) => {
      const [p, q] = [spin[face](a[0], a[2]), spin[face](b[0], b[2])];
      return [
        [x + Math.min(p[0], q[0]), min[1] + a[1], z + Math.min(p[1], q[1])],
        [x + Math.max(p[0], q[0]), min[1] + b[1], z + Math.max(p[1], q[1])],
      ] as const;
    }),
  );
}
/** Ce qui ne gêne personne : dessiné, sans collision */
const show = (kind: string, min: Point, max: Point, face: Face = "S") =>
  void fittings.push({ kind, min, max, face });

function prop(
  kind: PropKind,
  [x, y, z]: Point,
  [w, h, d]: Point,
  face: Face = "N",
): void {
  props.push({
    ...{ kind, x, y: y + h / 2, z, size: [w, h, d], turn: TURN[face] },
  });
}
const screen = (x: number, y: number, z: number, face: Face) =>
  prop("screen", [x, y, z], [0.5, 0.46, 0.5], face);
const plant = (x: number, y: number, z: number, high = 1.2) =>
  prop("plant", [x, y, z], [high * 0.75, high, high * 0.75]);
const bottles = (y: number, spots: readonly (readonly [number, number])[]) =>
  spots.forEach(([x, z]) => prop("bottle", [x, y, z], [0.1, 0.34, 0.1]));

/** Des néons au plafond : leurs tubes se cassent */
function neons(
  floor: number,
  along: "x" | "z",
  spots: readonly (readonly [x: number, z: number])[],
  kind: Lamp["kind"] = "neon",
  power = 1,
): void {
  const y = floor + CLEAR - 0.09;
  for (const [x, z] of spots) {
    lamps.push({ x, y, z, along, long: 1.4, kind, power });
    const size: Point = along === "x" ? [1.4, 0.06, 0.09] : [0.09, 0.06, 1.4];
    for (const side of [-0.13, 0.13]) {
      const at: Point =
        along === "x" ? [x, y - 0.03, z + side] : [x + side, y - 0.03, z];
      props.push({ kind: "neon", x: at[0], y: at[1], z: at[2], size });
    }
  }
}
const glow = (
  kind: Lamp["kind"],
  power: number,
  spots: readonly Point[],
): void =>
  spots.forEach(([x, y, z]) =>
    lamps.push({ x, y, z, along: "x", long: 0, kind, power }),
  );

/** Une table de la cuisine : un plateau sur un pied fin */
const table = (x: number, y: number, z: number) =>
  frame("table", [x - 0.5, y, z - 0.5], [x + 0.5, y + 0.75, z + 0.5], "S", [
    [
      [-0.5, 0.71, -0.5],
      [0.5, 0.75, 0.5],
    ],
  ]);

/** Un mur de bouteilles : un meuble bas, puis des rayons ouverts, à dégarnir au pistolet */
function cellar(min: Point, max: Point, face: "N" | "S"): void {
  const [w, h, d] = [
    ...([(max[0] - min[0]) / 2, max[1] - min[1]] as const),
    (max[2] - min[2]) / 2,
  ] as const;
  frame("cellar", min, max, face, [
    [
      [-w, 0, -d],
      [w, 0.85, d],
    ],
    [
      [-w, 0.85, -d],
      [w, h, -d + 0.1],
    ],
  ]);
  const z = face === "S" ? max[2] - 0.11 : min[2] + 0.11;
  const wide = Math.floor((2 * w - 0.4) / 0.42);
  for (const [up, shift] of [
    [0.9, 0],
    [1.3, 0.16],
  ] as const) {
    for (let i = 0; i <= wide; i++) {
      bottles(min[1] + up, [[min[0] + 0.2 + shift + i * 0.42, z]]);
    }
  }
}

/** Un bureau et son écran ; `face` : le côté où l'on s'assoit */
function desk(x: number, y: number, z: number, face: Face): void {
  const [w, d] = face === "N" || face === "S" ? [0.8, 0.4] : [0.4, 0.8];
  frame("desk", [x - w, y, z - d], [x + w, y + 0.75, z + d], face, [
    // Le plateau, le caisson à tiroirs, le pied de droite, le voile de fond
    ...([
      [
        [-0.8, 0.7, -0.4],
        [0.8, 0.75, 0.4],
      ],
      [
        [-0.78, 0, -0.37],
        [-0.38, 0.7, 0.35],
      ],
      [
        [0.74, 0, -0.37],
        [0.78, 0.7, 0.35],
      ],
      [
        [-0.38, 0.3, -0.37],
        [0.74, 0.7, -0.34],
      ],
    ] as const),
  ]);
  const back = { N: [0.3, 0.12], S: [-0.3, -0.12], E: [-0.12, 0.3] } as const;
  const [a, b] = face === "W" ? [0.12, -0.3] : back[face];
  screen(x + a, y + 0.75, z + b, face);
}

// ================ 60e : la fête de Noël
// Le sapin de l'atrium : trois étages de branches
put("treepot", [-5.6, LOW, -1.6], [-3.6, LOW + 0.7, 0.4]);
m.fill("hay", [-5.5, LOW + 0.7, -1.5], [-3.7, LOW + 3.2, 0.3])
  .fill("hay", [-5.2, LOW + 3.2, -1.2], [-4, LOW + 5.6, 0])
  .fill("hay", [-4.9, LOW + 5.6, -0.9], [-4.3, LOW + 7.6, -0.3]);
show("tree", [-6, LOW + 0.7, -2], [-3.2, LOW + 8.4, 0.8]);
/** Le rayon des branches à cette hauteur au-dessus du sol (m) ; voir tower.py */
export const branch = (y: number): number =>
  1.62 - ((y - 0.9) / 7.1) * 1.4 - (((y - 0.9) / 1.18) % 1) * 0.12;
for (let i = 0; i < 26; i++) {
  const y = 1.25 + i * 0.235;
  const r = branch(y);
  const [x, z] = [-4.6 + r * Math.cos(i * 2.4), -0.6 + r * Math.sin(i * 2.4)];
  prop("bauble", [x, y, z], [0.26, 0.28, 0.26]);
}
// La fontaine
put("fountain", [1.4, LOW, -1.3], [4, LOW + 0.8, 1.3]);
m.fill("crate", [2.4, LOW + 0.8, -0.3], [3, LOW + 2, 0.3]);
// L'accueil, face aux ascenseurs
put("reception", [-3.4, LOW, 10.4], [2.6, LOW + 1.1, 11.2], "N");
screen(-1.6, LOW + 1.1, 10.85, "S");
screen(1, LOW + 1.1, 10.85, "S");
prop("vase", [-0.3, LOW + 1.1, 10.8], [0.3, 0.5, 0.3]);
// Le buffet : deux tables, et le bar à cocktails
put("buffet", [8, LOW, 7.2], [11.8, LOW + 0.9, 8.1], "S", 0.72);
put("buffet", [8, LOW, 11], [11.8, LOW + 0.9, 11.9], "N", 0.72);
bottles(LOW + 0.9, [
  ...([
    [8.3, 7.4],
    [8.5, 7.7],
    [9.9, 7.4],
    [11.5, 7.5],
    [11.3, 7.8],
    [8.4, 11.6],
    [9.4, 11.3],
    [10.8, 11.6],
    [11.4, 11.4],
  ] as const),
]);
put("bar", [15.4, LOW, 11.2], [18.4, LOW + 1.1, 11.9], "N");
cellar([15.2, LOW, 14.2], [18.6, LOW + 2.1, 14.65], "N");
bottles(LOW + 1.1, [
  ...([
    [15.7, 11.5],
    [15.9, 11.7],
    [16.6, 11.5],
    [17.6, 11.6],
    [18.1, 11.4],
  ] as const),
]);
// La scène du père Noël, au sud-ouest
put("stage", [-19.4, LOW, 9.4], [-15.4, LOW + 0.35, 13.4], "E");
put("throne", [-18.6, LOW + 0.35, 10.8], [-17.6, LOW + 1.4, 12], "E");
put("gifts", [-16.6, LOW + 0.35, 12.3], [-15.6, LOW + 1.2, 13.3]);
put("gifts", [-6, LOW, 1.2], [-5, LOW + 0.85, 2]);
put("rubble", [-13.6, LOW, 9], [-12.1, LOW + 0.55, 10.4]);
put("sofa", [-8.6, LOW, 7.4], [-7.7, LOW + 0.85, 9.6], "E");
put("sofa", [-2.6, LOW, 7], [-0.2, LOW + 0.85, 7.9], "S");
put("sofa", [0.8, LOW, 7], [3.2, LOW + 0.85, 7.9], "S");
put("gifts", [3.7, LOW, 13.2], [4.7, LOW + 0.9, 14.1]);
put("planter", [-9.2, LOW, 13.3], [-7.2, LOW + 0.85, 13.9]);
plant(-8.7, LOW + 0.75, 13.6, 0.9);
plant(-7.7, LOW + 0.75, 13.6, 0.9);
put("planter", [9.1, LOW, -4.6], [9.7, LOW + 0.85, -2.6]);
plant(9.4, LOW + 0.75, -3.1, 0.9);
plant(9.4, LOW + 0.75, -4.1, 0.9);
// Côté ouest : le vestiaire du personnel, et ses casiers
put("lockers", [-12.8, LOW, -2.4], [-12, LOW + 2, 2], "E");
put("vending", [-12.8, LOW, 2], [-12, LOW + 2, 3], "E");
put("bench", [-10.9, LOW, -1.4], [-10.4, LOW + 0.5, 1.4], "W");
put("bin", [14.4, LOW, -0.5], [15, LOW + 0.9, 0.5]);
// Les toilettes
// (la dernière cabine, à droite, cache l'entrée de la gaine)
for (const x of [-19, -17.2, -15.5, -13.5]) {
  put("wc", [x - 0.25, LOW, -14.65], [x + 0.25, LOW + 0.85, -13.95]);
}
// (en retrait des cabines : on y entre sans se cogner)
put("sinks", [-15.4, LOW, -11.7], [-14.85, LOW + 0.85, -9.3], "W", 0.71);
put("sinks", [-14.5, LOW, -12.4], [-13.95, LOW + 0.85, -9.4], "E", 0.71);
put("urinals", [-19.65, LOW, -11.6], [-19.3, LOW + 1.3, -8.6], "E");
put("bin", [-10.6, LOW, -9.4], [-10.1, LOW + 0.8, -8.9], "W");
// La salle de réunion : on y a oublié un tableau en liège et des croissants
frame("meeting", [-3.6, LOW, -11], [1.6, LOW + 0.8, -9.4], "S", [
  [
    [-2.6, 0.72, -0.8],
    [2.6, 0.8, 0.8],
  ],
  [
    [-1.91, 0, -0.22],
    [-1.21, 0.72, 0.22],
  ],
  [
    [1.21, 0, -0.22],
    [1.91, 0.72, 0.22],
  ],
]);
screen(1, LOW + 0.8, -10.2, "W");
for (const x of [-3, -1.4, 0.2]) {
  cage("chair", [x - 0.25, LOW, -12], [x + 0.25, LOW + 0.95, -11.45], "S");
  cage("chair", [x - 0.25, LOW, -8.95], [x + 0.25, LOW + 0.95, -8.4], "N");
}
put("cabinet", [3.7, LOW, -14.4], [4.25, LOW + 1.1, -12.4], "W");
plant(3.7, LOW, -7.4);
// L'office du traiteur
put("counter", [6.2, LOW, -11.4], [9.6, LOW + 0.95, -10.5], "S");
bottles(LOW + 0.95, [
  ...([
    [6.6, -11],
    [7, -10.8],
    [8.9, -11.1],
  ] as const),
]);
put("fridge", [4.6, LOW, -14.3], [5.4, LOW + 1.95, -12.6], "E");
put("champagne", [11.4, LOW, -14.2], [12.7, LOW + 1.1, -13]);
put("champagne", [12.7, LOW, -14.2], [13.9, LOW + 1.1, -13]);
put("champagne", [12, LOW + 1.1, -14.1], [13.2, LOW + 2.2, -13.1]);
cage("coats", [12.2, LOW, -10.2], [15.8, LOW + 1.95, -9.6]);
cage("coats", [16.8, LOW, -13], [17.4, LOW + 1.95, -10], "W");
// (deux étages de cartons et de petits fours, et le plateau)
frame("cart", [18.4, LOW, -9], [19.3, LOW + 0.95, -7.6], "S", [
  [
    [-0.45, 0.2, -0.7],
    [0.45, 0.49, 0.7],
  ],
  [
    [-0.45, 0.55, -0.7],
    [0.45, 0.84, 0.7],
  ],
  [
    [-0.45, 0.91, -0.7],
    [0.45, 0.95, 0.7],
  ],
]);
put("copier", [9.6, LOW, -7.9], [10.7, LOW + 1.1, -7.1], "N");

neons(LOW, "x", [
  ...([
    [-18, -10.4],
    [-12, -10.6],
    [-3.5, -10.2],
    [1, -10.2],
    [7.6, -12],
    [12.6, -11.6],
  ] as const),
]);
neons(LOW, "x", [[17.4, -8.6]], "sick", 0.8);
neons(LOW, "x", [
  ...([
    [-13.4, -5.6],
    [-4.4, -5.4],
    [2.6, -5.4],
    [9.6, -5.6],
    [17.6, -5.6],
    [-17.6, 5.7],
    [17.6, 5.7],
  ] as const),
]);
neons(
  LOW,
  "z",
  [
    [-9.2, 1.4],
    [14.6, 1.6],
    [8.6, 0.4],
  ],
  "neon",
  0.8,
);
glow("warm", 1.5, [
  ...([
    [-4.6, 2.4, 2],
    [-2.4, 3, -0.6],
    [-4.6, 5.4, 1.2],
    [2.7, 1.5, 1.8],
    [2.7, 1.5, -1.7],
    [-0.4, 2.9, 9.4],
    [9.9, 2.9, 9.6],
    [16.8, 2.9, 12.8],
    [-17.2, 2.9, 11.4],
    [-7.4, 2.9, 11.6],
    [4.6, 2.9, 12.6],
  ] as const),
]);

// ================ 61e : les bureaux
// La cuisine, inondée
put("counter", [-19.65, MID, -14.65], [-15, MID + 0.95, -13.95], "S");
put("fridge", [-14.8, MID, -14.65], [-13.8, MID + 1.95, -13.9], "S");
put("vending", [-13.4, MID, -14.65], [-12.4, MID + 1.95, -13.9], "S");
put("vending", [-12.4, MID, -14.65], [-11.4, MID + 1.95, -13.9], "S");
for (const [x, z] of [
  [-13.2, -11.4],
  [-13.2, -9],
] as const) {
  table(x, MID, z);
}
bottles(MID + 0.95, [
  ...([
    [-16, -14.3],
    [-15.5, -14.2],
    [-18.6, -14.3],
  ] as const),
]);
bottles(MID + 0.75, [
  ...([
    [-13.1, -11.3],
    [-13.4, -8.9],
  ] as const),
]);
// Les serveurs : deux rangées, et un bloc au bout
put("rack", [-8.4, MID, -12.9], [-5.6, MID + 2.1, -11.9], "S");
put("rack", [-4.1, MID, -12.9], [-0.9, MID + 2.1, -11.9], "S");
put("rack", [-8.4, MID, -10], [-4.4, MID + 2.1, -9], "N");
put("rack", [-2.9, MID, -10], [-0.7, MID + 2.1, -9], "N");
put("console", [3.4, MID, -12.7], [4.25, MID + 1.1, -10.9], "W");
screen(3.95, MID + 1.1, -12.3, "W");
screen(3.95, MID + 1.1, -11.4, "W");
// La photocopieuse, et ses victimes
put("copier", [6.2, MID, -11], [7.6, MID + 1.1, -10.1], "S");
put("paper", [7.8, MID, -11], [8.6, MID + 0.6, -10.2]);
put("cabinet", [4.6, MID, -8.4], [5.15, MID + 1.35, -6.9], "E");
put("shelf", [8.6, MID, -8.6], [9.05, MID + 2, -6.85], "W");
// Le bureau d'angle du chef de service
desk(14.6, MID, -10.8, "S");
put("sofa", [11.2, MID, -14.2], [13.4, MID + 0.85, -13.4], "S");
put("cabinet", [17.6, MID, -14.5], [19.2, MID + 1.1, -13.95], "S");
plant(18.9, MID, -7.4);
plant(9.9, MID, -7.3);
prop("lamp", [18.2, MID + 1.1, -14.2], [0.3, 0.55, 0.3]);
// Les deux bureaux vitrés du sud-ouest ; le second a explosé
desk(-17.4, MID, 10.4, "S");
put("cabinet", [-17.4, MID, 14.05], [-15.8, MID + 1.1, 14.6], "N");
plant(-19.1, MID, 14.1);
// (le plateau penché n'arrive pas en haut de la boîte)
frame("wreck", [-14.3, MID, 12.6], [-13.2, MID + 0.75, 13.4], "N", [
  [
    [-0.55, 0, -0.4],
    [0.55, 0.52, 0.4],
  ],
]);
// L'open space : trois îlots de quatre postes
for (const x of [-5, 2.2, 9]) {
  const z = 10.6;
  const low = MID + 1.15;
  put("divider", [x - 2.2, MID, z - 0.175], [x + 2.2, low, z + 0.175]);
  put("divider", [x - 0.175, MID, z - 1.9], [x + 0.175, low, z - 0.175], "E");
  put("divider", [x - 0.175, MID, z + 0.175], [x + 0.175, low, z + 1.9], "E");
  for (const side of [-1.2, 1.2]) {
    desk(x + side, MID, z - 0.6, "N");
    desk(x + side, MID, z + 0.6, "S");
  }
}
put("cabinet", [15.6, MID, 7.4], [16.2, MID + 1.35, 10.2], "E");
put("sofa", [16.4, MID, 13.4], [18.6, MID + 0.85, 14.2], "N");
put("cooler", [13.4, MID, 13.9], [14, MID + 1.2, 14.5], "N");
put("rubble", [12.4, MID, 8.5], [13.9, MID + 0.5, 9.8]);
put("cabinet", [-9.2, MID, 12.6], [-8.6, MID + 1.35, 14.4], "E");
plant(5.6, MID, 14.1);
plant(-1.4, MID, 14.1);
plant(19.1, MID, 8.6);
// Autour de l'atrium
put("copier", [-13, MID, -1.2], [-12, MID + 1.1, 0.4], "E");
put("cabinet", [-13, MID, 0.4], [-12.4, MID + 1.35, 2.6], "E");
put("planter", [-10.4, MID, -2.4], [-9.8, MID + 0.85, 0]);
plant(-10.1, MID + 0.75, -1.8, 0.9);
plant(-10.1, MID + 0.75, -0.6, 0.9);
put("bin", [14.4, MID, -0.5], [15, MID + 0.9, 0.5]);

neons(MID, "x", [
  ...([
    [-13.4, -10.2],
    [6.8, -9.4],
    [12, -10.6],
    [16.6, -10.6],
    [-17.4, 9],
    [-5, 9.2],
    [-5, 12.4],
    [2.2, 9.2],
    [2.2, 12.4],
    [9, 12.4],
    [17.4, 12],
  ] as const),
]);
neons(
  MID,
  "x",
  [
    [9, 9.2],
    [-12.6, 13.2],
    [-18.4, -9.6],
  ],
  "sick",
  0.9,
);
neons(MID, "x", [
  ...([
    [-13.6, -5.6],
    [-4, -5.4],
    [3, -5.4],
    [10.4, -5.6],
    [17.6, -5.6],
    [-13.6, 5.6],
    [-2, 5.3],
    [5, 5.3],
    [12.4, 5.5],
  ] as const),
]);
neons(
  MID,
  "z",
  [
    [-9.2, 1.6],
    [14.6, 1.8],
    [8.7, 0],
  ],
  "neon",
  0.8,
);
neons(MID, "x", [[-6.6, -10.95]], "neon", 0.45);
glow("alarm", 1.3, [
  ...([
    [-9.3, MID + 2.7, -8],
    [1.8, MID + 2.8, -13.8],
    [-10.7, MID + 2.7, 14.2],
  ] as const),
]);

// ================ 62e : la direction, et le chantier
put("reception", [-16.4, TOP, -10.9], [-13.2, TOP + 1.1, -10.1], "S");
screen(-14.4, TOP + 1.1, -10.45, "N");
put("sofa", [-19.3, TOP, -13.4], [-18.5, TOP + 0.85, -11], "E");
put("sofa", [-13.4, TOP, -14.4], [-11.2, TOP + 0.85, -13.6], "S");
put("cabinet", [-10.65, TOP, -11.4], [-10.1, TOP + 1.35, -8.6], "W");
plant(-19.1, TOP, -14.1);
prop("vase", [-16, TOP + 1.1, -10.5], [0.3, 0.5, 0.3]);
// Le salon privé : bar, tapis de course jamais déballé
put("bar", [-8.6, TOP, -11.4], [-6.6, TOP + 1.1, -10.7], "N");
cellar([-9, TOP, -14.65], [-6.4, TOP + 2, -14.2], "S");
bottles(TOP + 1.1, [
  ...([
    [-8.3, -11],
    [-8.1, -11.2],
    [-7, -11],
  ] as const),
]);
// Le bureau du patron
// (plein devant ; derrière, on tire sous le plateau depuis le fauteuil. Les caissons
// s'arrêtent sous la hauteur d'un abri : un bot n'ira pas se cacher entre les deux)
frame("bigdesk", [-15.4, TOP, 11.6], [-12.2, TOP + 0.85, 12.7], "N", [
  [
    [-1.6, 0.75, -0.55],
    [1.6, 0.85, 0.43],
  ],
  [
    [-1.1, 0, 0.43],
    [1.1, 0.85, 0.55],
  ],
  ...[-1.6, 0.85].flatMap(
    (x) =>
      [
        [
          [x, 0, -0.55],
          [x + 0.75, 0.749, 0.43],
        ],
        // (le coin de devant)
        [
          [x < 0 ? x : 1.1, 0, 0.43],
          [x < 0 ? -1.1 : 1.6, 0.749, 0.55],
        ],
        [
          [x < 0 ? x : 1.1, 0.75, 0.43],
          [x < 0 ? -1.1 : 1.6, 0.85, 0.55],
        ],
      ] as const,
  ),
]);
prop("lamp", [-15, TOP + 0.85, 12.2], [0.32, 0.6, 0.32]);
screen(-12.9, TOP + 0.85, 12.2, "S");
put("model", [-19.2, TOP, 9.2], [-17.6, TOP + 1, 11.4], "E");
put("model", [-10.8, TOP, 11.2], [-8.8, TOP + 1, 12.8]);
put("sofa", [-12.6, TOP, 7.9], [-10, TOP + 0.85, 8.8], "S");
put("shelf", [-19.65, TOP, 7.05], [-19.2, TOP + 2.1, 8.9], "E");
plant(-5.8, TOP, 10.2);
plant(-19.1, TOP, 14.1);
prop("vase", [-5.75, TOP + 0.02, 11.4], [0.5, 1.1, 0.5]);
// Autour de l'atrium
put("cabinet", [-13, TOP, -2], [-12.4, TOP + 1.1, 1.8], "E");
put("sofa", [-10.6, TOP, -1.2], [-9.7, TOP + 0.85, 1.2], "W");
prop("lamp", [-12.7, TOP + 1.1, 1.3], [0.3, 0.55, 0.3]);
prop("vase", [-12.7, TOP + 1.1, -1.5], [0.3, 0.5, 0.3]);
// Le chantier : échafaudage qui mène à la gaine, puis palettes, poutres et caisses
put("scaffold", [VENT.x, TOP, 6.85], [-1, TOP + 1.4, 8.75], "E", 1.25);
put("crate", [-1, TOP, 7.2], [0, TOP + 0.75, 8.4]);
put("plaster", [-3.8, TOP, 10.6], [-1.4, TOP + 0.85, 12]);
put("plaster", [6.2, TOP, 12.2], [8.6, TOP + 0.85, 13.4]);
put("cement", [10.4, TOP, 6.6], [11.6, TOP + 0.85, 7.8]);
put("mixer", [15.8, TOP, 12.6], [17.2, TOP + 1.3, 14]);
put("crate", [16.4, TOP, 7], [17.6, TOP + 1.1, 8.2]);
put("crate", [16.4, TOP, 8.2], [17.6, TOP + 1.1, 9.4]);
put("beams", [2.6, TOP, 10.6], [5.6, TOP + 0.5, 11.4]);
put("beams", [11.2, TOP, -4.9], [15, TOP + 0.5, -4.1]);
put("cement", [14.2, TOP, -1.6], [15.2, TOP + 0.85, 0.8]);
put("plaster", [-3.6, TOP, -10.4], [-1.4, TOP + 0.85, -9]);
put("crate", [-0.6, TOP, -14.2], [0.6, TOP + 1.1, -13]);
// (sous l'établi : une tablette, et le carton posé dessus)
frame("workbench", [5.4, TOP, -10.2], [7.8, TOP + 0.85, -9.2], "S", [
  [
    [-1.2, 0.77, -0.5],
    [1.2, 0.85, 0.5],
  ],
  [
    [-1.1, 0.2, -0.4],
    [1.1, 0.24, 0.4],
  ],
  [
    [-0.4, 0.24, -0.2],
    [0.3, 0.5, 0.2],
  ],
]);
put("barrels", [10, TOP, -9.2], [11.2, TOP + 1, -8]);
put("crate", [12.4, TOP, -13.2], [13.6, TOP + 1.1, -12]);
put("crate", [13.6, TOP, -13.2], [14.8, TOP + 1.1, -12]);
put("crate", [13, TOP + 1.1, -13.1], [14.2, TOP + 2.2, -12.1]);
put("scaffold", [16.6, TOP, -11.2], [18.6, TOP + 1.4, -8.6], "S", 1.25);
put("crate", [16.9, TOP, -12.4], [18.1, TOP + 1.1, -11.2]);
put("toilet", [7.4, TOP, -14.4], [8.7, TOP + 2.2, -13.1], "S");

neons(TOP, "x", [
  ...([
    [-15, -12],
    [-15, -8.6],
    [-7.6, -9.4],
    [-13.6, -5.6],
    [-17.4, 5.6],
    [-9, 5.4],
    [-2.6, -5.4],
  ] as const),
]);
neons(TOP, "z", [[-8.6, 0]], "neon", 0.8);
neons(
  TOP,
  "x",
  [
    [4.6, -5.6],
    [7.4, 9.6],
    [2.4, -12.8],
  ],
  "sick",
  1,
);
neons(
  TOP,
  "z",
  [
    [14.4, 2.4],
    [18.4, -13],
  ],
  "sick",
  0.8,
);
glow("warm", 1.5, [
  ...([
    [-14.8, TOP + 1.9, 12],
    [-17.6, TOP + 2.7, 8.6],
    [-9.4, TOP + 2.7, 10.6],
    [-6.6, TOP + 1.6, 8],
    [-7.6, TOP + 2.7, -12.6],
    [-12.3, TOP + 1.9, 1.3],
    // Les projecteurs du chantier
    [0.4, TOP + 2.3, 13.4],
    [11, TOP + 2.3, 11.6],
    [6.4, TOP + 2.3, -7.8],
    [16, TOP + 2.3, -7.4],
  ] as const),
]);
glow("alarm", 1.2, [
  ...([
    [15.2, TOP + 2.7, 6],
    [-4.5, TOP + 2.7, -14],
  ] as const),
]);
// ================ Ce que la fête, les bureaux et le chantier ont laissé traîner
// (dessinés par design/tower/things.py : ces blocs-là n'ont pas de meuble à eux)
const solid = (min: Point, max: Point) => void m.fill("crate", min, max);
const sparse = (min: Point, max: Point) => void m.bars(min, max);
// Le karaoké : ses enceintes et son micro
solid([14.37, LOW, 6.5], [14.87, LOW + 1.1, 7]);
solid([14.37, LOW, 9.7], [14.87, LOW + 1.1, 10.2]);
sparse([15.95, LOW, 8.2], [16.25, LOW + 1.45, 8.5]);
// La cireuse, les parapluies, le renne en carton, les sucres d'orge
sparse([-15.55, LOW, 1.6], [-15.05, LOW + 0.95, 2.2]);
solid([15.7, LOW, -7.3], [16.1, LOW + 0.55, -6.9]);
sparse([-13.55, LOW, 14.1], [-12.5, LOW + 2.1, 14.5]);
sparse([-15.65, LOW + 0.35, 9.42], [-15.42, LOW + 1.45, 9.85]);
sparse([-15.65, LOW + 0.35, 13.3], [-15.42, LOW + 1.45, 13.4]);
// Les chaises de course, le micro-ondes explosé
sparse([-9.6, MID, 7], [-9, MID + 1.05, 7.6]);
sparse([12.3, MID, -3.5], [12.9, MID + 1.05, -2.9]);
solid([-10.93, MID, 14.02], [-10.15, MID + 0.45, 14.54]);
// Le vélo du chef, l'aquarium
sparse([-15.52, MID, 7.55], [-14.98, MID + 1.15, 8.65]);
solid([13.9, MID, -14.56], [15.9, MID + 1.35, -14]);
// La direction : buste, table basse, tapis de course, télescope, globe
solid([-10.45, TOP, 2.8], [-9.85, TOP + 2, 3.4]);
solid([-16.9, TOP, -13.7], [-15.9, TOP + 0.42, -13.1]);
solid([-9.7, TOP, -10.25], [-8.9, TOP + 1.35, -8.55]);
sparse([-19.35, TOP, 12.2], [-18.75, TOP + 1.4, 12.8]);
solid([-11.9, TOP, 13.85], [-11.3, TOP + 1, 14.45]);
// Le chantier : touret, brouette, échelle
solid([1.6, TOP, -14.1], [2.4, TOP + 1, -13.1]);
solid([13.05, TOP, 12.9], [13.75, TOP + 0.7, 14.3]);
sparse([-4.93, TOP, -14.5], [-4.4, TOP + 2.5, -13.9]);

// Des cadres aux murs, loin des portes, des vitres et des affiches de fittings.py
for (const [x, y, z, face] of [
  [-15.57, LOW, 0, "E"],
  [5.2, LOW, -6.47, "S"],
  [12.2, LOW, -6.47, "S"],
  [14.6, LOW, -6.47, "S"],
  // (entre la porte de la cuisine et celle des serveurs)
  [-10.15, MID, -6.47, "S"],
  [-2.2, MID, -6.47, "S"],
  [4.6, MID, -6.47, "S"],
  [-10.13, MID, -8, "W"],
  [-9.2, TOP, -6.47, "S"],
  // (au-dessus du classeur du secrétariat)
  [-10.13, TOP + 0.35, -9.5, "W"],
  [-9.1, TOP, 6.47, "N"],
  [-6.6, TOP, 6.47, "N"],
] as const) {
  const size: Point =
    face === "E" || face === "W" ? [0.06, 0.65, 0.8] : [0.8, 0.65, 0.06];
  prop("frame", [x, y + 1.35, z], size, face);
}
// Les blocs de secours des deux cages d'escalier
for (const y of FLOORS) {
  glow("alarm", 1.1, [
    [-19.4, y + 2.7, -4],
    [-16.2, y + 2.7, 4.1],
    [19.4, y + 2.7, 4],
    [16.2, y + 2.7, -4.1],
  ]);
  neons(
    y,
    "x",
    [
      [-17.6, 3.6],
      [17.6, -3.6],
    ],
    "neon",
    0.55,
  );
}

export const FITTED: readonly Block[] = m.blocks;
export const FITTINGS: readonly Fitting[] = fittings;
export const PROPS: readonly PropSpot[] = props;
export const LAMPS: readonly Lamp[] = lamps;
