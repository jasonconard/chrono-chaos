import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Span, around, box, flat, tinted } from "./manor-glass";

/** L'acier des cadres du bunker, et son verre épais ; les os du vaisseau, et son cristal */
export const STEEL = "#6f7f93";
const DARK = "#4a5666";
const ARMOR = "#b9d6cf";
export const BONE = "#d9c89d";
export const CRYSTAL = "#7fdce8";
const SCALE = "#2f6f86";
const WHOLE: Span = [-0.5, 0.5];

/** Un polygone à plat, face au sud (le verre se dessine des deux côtés) */
function shape(
  points: readonly (readonly [number, number, number?])[],
  hex: string,
  alpha = 1,
): BufferGeometry {
  const made = new BufferGeometry();
  const spots = points.map(([x, y, z = 0]) => new Vector3(x, y, z));
  const [a, b, c] = spots as [Vector3, Vector3, Vector3];
  const up = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const flatten = (list: readonly Vector3[]) => list.flatMap((p) => [...p]);
  made.setAttribute("position", new Float32BufferAttribute(flatten(spots), 3));
  made.setAttribute(
    "normal",
    new Float32BufferAttribute(flatten(spots.map(() => up)), 3),
  );
  made.setIndex(
    Array.from({ length: points.length - 2 }, (_, k) => [
      0,
      k + 1,
      k + 2,
    ]).flat(),
  );
  return tinted(made, hex, alpha);
}

/** Les quatre coins d'un carreau, coupés : ce qui en fait un hublot */
const corners = (wide: number, high: number, hex: string, z: number) =>
  [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, y]) => {
    const [cx, cy] = [x! / 2, y! / 2];
    const [near, far] = [
      [cx - x! * wide, cy, z],
      [cx, cy - y! * high, z],
    ] as const;
    return shape(
      x! * y! > 0 ? [[cx, cy, z], far, near] : [[cx, cy, z], near, far],
      hex,
    );
  });

/** Un cadre : ses deux montants et ses deux traverses */
const frame = (side: number, rail: number, deep: number, hex: string) => [
  ...[-0.5, 0.5 - side].map((x) => box([x, x + side], WHOLE, deep, hex)),
  ...[-0.5, 0.5 - rail].map((y) =>
    box([-0.5 + side, 0.5 - side], [y, y + rail], deep, hex),
  ),
];

/** Deux reflets penchés */
const shine = (x: number, low: number, high: number) =>
  [0, 0.09].map((by) =>
    shape(
      [
        [x + by, low, 0.002],
        [x + by + (by ? 0.02 : 0.06), low, 0.002],
        [x + by + (by ? 0.12 : 0.16), high, 0.002],
        [x + by + 0.1, high, 0.002],
      ],
      "#ffffff",
      0.13,
    ),
  );

/** Une meurtrière : un verre épais pris dans l'acier, une barre et deux montants */
export function slitSheet(): BufferGeometry {
  return mergeGeometries([
    flat(WHOLE, WHOLE, ARMOR, 0.17),
    ...shine(-0.36, -0.42, 0.1),
    ...[-0.17, 0.17].map((x) => flat(around(x, 0.011), WHOLE, DARK, 1, -0.012)),
    ...frame(0.032, 0.04, 0.09, STEEL),
    ...corners(0.13, 0.16, STEEL, 0.03),
    box([-0.468, 0.468], around(0.14, 0.021), 0.07, STEEL),
  ]);
}

/** La verrière du bunker : des côtes d'acier, sur une tôle */
export function trussSheet(): BufferGeometry {
  const [base, top] = [-0.38, 0.27];
  return mergeGeometries([
    flat(WHOLE, [base, 0.5], ARMOR, 0.14),
    ...shine(-0.42, base, 0.2),
    ...[-0.02, top].map((y) => flat(WHOLE, around(y, 0.008), DARK, 1, -0.012)),
    ...frame(0.03, 0.022, 0.08, STEEL),
    ...[-0.25, 0, 0.25].map((x) =>
      box(around(x, 0.017), [base, 0.478], 0.09, STEEL),
    ),
    box(WHOLE, [-0.478, base], 0.05, DARK),
    ...corners(0.16, 0.09, STEEL, 0.045).slice(2),
  ]);
}

/** Une côte d'os, bombée vers le dehors, du bas au haut d'un carreau */
function rib(x: number, half: number, [low, high]: Span, out: number) {
  const steps = [0, 0.25, 0.5, 0.75, 1];
  const at = (t: number) =>
    [
      x + out * Math.sin(Math.PI * t),
      low + (high - low) * t,
      half * (1.35 - 0.7 * Math.sin(Math.PI * t)),
    ] as const;
  return steps.slice(1).flatMap((t, k) => {
    const [[a, ya, w], [b, yb, v]] = [at(steps[k]!), at(t)];
    // (deux pans : elle a une arête, de chaque côté du verre)
    return [-1, 1].flatMap((side) => [
      shape(
        [
          ...([
            [a, ya, 0.05 * side],
            [a + w, ya, 0],
            [b + v, yb, 0],
            [b, yb, 0.05 * side],
          ] as const),
        ],
        BONE,
      ),
      shape(
        [
          ...([
            [a - w, ya, 0],
            [a, ya, 0.05 * side],
            [b, yb, 0.05 * side],
            [b - v, yb, 0],
          ] as const),
        ],
        BONE,
      ),
    ]);
  });
}

/** Un hublot du vaisseau : du cristal dans un œil d'os, entre deux paupières */
export function eyeSheet(): BufferGeometry {
  return mergeGeometries([
    flat(WHOLE, WHOLE, CRYSTAL, 0.2),
    ...shine(-0.3, -0.4, 0.3),
    ...rib(-0.27, 0.014, WHOLE, -0.07),
    ...rib(0.27, 0.014, WHOLE, 0.07),
    ...frame(0.03, 0.034, 0.08, BONE),
    ...corners(0.22, 0.24, BONE, 0.03),
  ]);
}

/** La verrière du vaisseau : trois côtes d'os, un pied d'écailles */
export function ribsSheet(): BufferGeometry {
  const base = -0.38;
  return mergeGeometries([
    flat(WHOLE, [base, 0.5], CRYSTAL, 0.17),
    ...shine(-0.4, base, 0.25),
    ...rib(-0.24, 0.017, [base, 0.5], -0.05),
    ...rib(0, 0.02, [base, 0.5], 0),
    ...rib(0.24, 0.017, [base, 0.5], 0.05),
    box(WHOLE, [-0.5, base], 0.05, SCALE),
    box(WHOLE, around(base, 0.009), 0.09, BONE),
    ...corners(0.2, 0.12, BONE, 0.03).slice(2),
  ]);
}
