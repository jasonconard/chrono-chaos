import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Le cadre d'une verrière : du cuivre verdi, et plus sombre dans les creux */
export const COPPER = "#4fa08c";
const DEEP = "#2f6d62";
const CREAM = "#fff0d2";
/** Le verre épais d'une serre */
export const GREENISH = "#a9dcb4";

/** Une couleur et une transparence pour tout un morceau de vitre */
export function tinted(
  geometry: BufferGeometry,
  hex: string,
  alpha: number,
): BufferGeometry {
  const { r, g, b } = new Color(hex);
  const { count } = geometry.getAttribute("position");
  const color = Array.from({ length: count }, () => [r, g, b, alpha]).flat();
  geometry.setAttribute("color", new Float32BufferAttribute(color, 4));
  geometry.deleteAttribute("uv");
  return geometry;
}

export type Span = readonly [from: number, to: number];

/** Des morceaux dans un carreau de 1 m, posé sur l'origine ; `deep` : leur épaisseur (m) */
export const box = (
  [a, b]: Span,
  [c, d]: Span,
  deep: number,
  hex: string,
  z = 0,
) =>
  tinted(
    new BoxGeometry(b - a, d - c, deep).translate((a + b) / 2, (c + d) / 2, z),
    ...([hex, 1] as const),
  );
export const flat = (
  [a, b]: Span,
  [c, d]: Span,
  hex: string,
  alpha = 1,
  z = 0,
) =>
  tinted(
    new PlaneGeometry(b - a, d - c).translate((a + b) / 2, (c + d) / 2, z),
    ...([hex, alpha] as const),
  );
export const around = (at: number, half: number): Span => [
  at - half,
  at + half,
];

/** Une fenêtre à guillotine : deux châssis, l'un devant l'autre, à petits carreaux */
export function sashSheet(): BufferGeometry {
  const [SIDE, RAIL, THIN, SLIDE] = [0.032, 0.034, 0.011, 0.018];
  const whole: Span = [-0.5, 0.5];
  return mergeGeometries([
    flat(whole, whole, "#bfe0e6", 0.16),
    // (un reflet dans chaque châssis)
    ...[-0.5, 0].map((low) =>
      flat([-0.36, -0.22], [low, low + 0.5], "#ffffff", 0.12, 0.002),
    ),
    ...[-1, 1].flatMap((way) => {
      // (celui du haut est derrière, celui du bas devant)
      const [low, z] = [way < 0 ? -0.5 : 0, -way * SLIDE];
      return [
        ...[-0.25, 0, 0.25].map((x) =>
          flat(around(x, THIN), [low, low + 0.5], CREAM, 1, z),
        ),
        flat(whole, around(low + 0.25, THIN), CREAM, 1, z),
      ];
    }),
    box([-0.5, -0.5 + SIDE], whole, 0.07, CREAM),
    box([0.5 - SIDE, 0.5], whole, 0.07, CREAM),
    box(whole, [-0.5, -0.5 + RAIL], 0.07, CREAM),
    box(whole, [0.5 - RAIL, 0.5], 0.07, CREAM),
    box(whole, around(0, 0.018), 0.08, CREAM),
  ]);
}

/** Ce que mesure une baie, haut pour 1 de large : son cintre reste rond */
const TALL = 1.88;

/** Une verrière de serre : un soubassement de cuivre, des carreaux verts, un soleil en haut */
export function ironSheet(): BufferGeometry {
  const whole: Span = [-0.5, 0.5];
  const [base, spring] = [-0.355, 0.5 - 0.5 / TALL];
  const THIN = 0.012;
  const spot = (turn: number, far: number): [number, number] => [
    ...([
      far * Math.cos(turn),
      spring + (far * Math.sin(turn)) / TALL,
    ] as const),
  ];
  /** Entre deux cercles et deux angles : un arc, ou un rayon du soleil */
  const slice = (dots: readonly (readonly [number, number])[], z = 0.012) => {
    const shape = new Shape();
    dots.forEach(([x, y], k) => (k ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    return tinted(
      new ShapeGeometry(shape).translate(0, 0, z),
      ...([COPPER, 1] as const),
    );
  };
  const ARCS = 8;
  const ring = (from: number, to: number) =>
    Array.from({ length: ARCS }, (_, k) => {
      const [a, b] = [(k / ARCS) * Math.PI, ((k + 1) / ARCS) * Math.PI];
      return slice([spot(a, from), spot(a, to), spot(b, to), spot(b, from)]);
    });
  return mergeGeometries([
    flat(whole, whole, GREENISH, 0.2),
    flat([-0.3, -0.2], [base, spring], "#ffffff", 0.12, 0.002),
    // Le soubassement : deux plaques en creux, sous une tablette
    box(whole, [-0.5, base], 0.05, COPPER),
    ...[-0.25, 0.25].flatMap((x) =>
      [-0.027, 0.027].map((z) =>
        flat(around(x, 0.19), [-0.47, base - 0.035], DEEP, 1, z),
      ),
    ),
    box(whole, around(base, 0.01), 0.11, COPPER),
    // Les montants, et les rangs de carreaux
    ...[-0.25, 0, 0.25].map((x) =>
      flat(around(x, THIN), [base, spring], COPPER, 1, 0.012),
    ),
    ...[0.36, 0.68].map((part) =>
      flat(
        whole,
        around(base + (spring - base) * part, THIN / TALL),
        ...([COPPER, 1, 0.012] as const),
      ),
    ),
    box(whole, around(spring, 0.012), 0.07, COPPER),
    ...ring(0.475, 0.5),
    ...ring(0.15, 0.175),
    ...[0.25, 0.5, 0.75].map((part) => {
      const [turn, half] = [part * Math.PI, 0.011];
      const [dx, dy] = [-Math.sin(turn) * half, Math.cos(turn) * half];
      const [[x0, y0], [x1, y1]] = [spot(turn, 0.16), spot(turn, 0.49)];
      return slice([
        ...([
          [x0 - dx, y0 - dy / TALL],
          [x1 - dx, y1 - dy / TALL],
          [x1 + dx, y1 + dy / TALL],
          [x0 + dx, y0 + dy / TALL],
        ] as const),
      ]);
    }),
  ]);
}
