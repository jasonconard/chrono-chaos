import type { Style } from "../../sim/works";
import { type Form, type Paint, box, flat, join, slid } from "./form";
import { INLAY, paletteOf } from "./palette";
import { type Piece, hazard } from "./piece";

/** À peine en relief, et de combien elle s'enfonce (m) */
const HIGH = 0.04;
const SINK = 0.03;
/** Le cadre, et la dalle qu'il tient */
const [OUT, IN] = [0.5, 0.43];

/** Une semelle et un talon : on comprend où poser les pieds */
function shoe(x: number, z: number, y: number, paint: Paint): Form {
  const sole = [
    [-0.045, 0.02],
    [-0.065, -0.07],
    [-0.055, -0.14],
    [-0.01, -0.175],
    [0.045, -0.15],
    [0.06, -0.07],
    [0.045, 0.02],
  ] as const;
  const heel = [
    [-0.045, 0.045],
    [0.045, 0.045],
    [0.04, 0.115],
    [0, 0.13],
    [-0.04, 0.115],
  ] as const;
  // (le gauche est le droit dans un miroir)
  const foot = (points: readonly (readonly [number, number])[]) =>
    flat(
      points.map(([a, b]) => [a * Math.sign(x), b] as const),
      "+y",
      y,
      paint,
    );
  return slid(join(foot(sole), foot(heel)), [x, 0, z]);
}

/** Une dalle de plancher dans son cadre, avec deux empreintes qui s'allument */
export function plate(style: Style): Piece {
  const { steel, boards, beam, iron, trim, dark } = paletteOf(style);
  const rim = (["-x", "+x", "-z", "+z"] as const).map((side) => {
    const span =
      side[0] === "+" ? ([IN, OUT] as const) : ([-OUT, -IN] as const);
    return side[1] === "x"
      ? box(span, [0, 0.026], [-IN, IN], beam, ["-y", "-z", "+z"])
      : box([-OUT, OUT], [0, 0.026], span, beam, ["-y"]);
  });
  const corners = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) =>
      box(
        ...([
          [0.465 * x - 0.045, 0.465 * x + 0.045],
          [0, 0.032],
        ] as const),
        [0.465 * z - 0.045, 0.465 * z + 0.045],
        steel ? iron : trim,
        ["-y"],
      ),
    ),
  );
  const wide = (2 * (IN - 0.008)) / 4;
  const top = Array.from({ length: 4 }, (_, k) => {
    const x = -IN + 0.008 + k * wide;
    return box(
      [x + 0.004, x + wide - 0.004],
      [-0.02, HIGH],
      [-IN + 0.008, IN - 0.008],
      boards[k % 3]!,
      ["-y"],
    );
  });
  const lid = HIGH + 0.0035;
  const bands = [-1, 1].map((s) => {
    const z = [s * 0.32, s * 0.4].sort((a, b) => a - b) as [number, number];
    return steel
      ? hazard("+y", lid - 0.002, [-0.38, 0.38], z, [trim, dark], 8)
      : flat(
          [
            [-0.4, z[0]],
            [0.4, z[0]],
            [0.4, z[1]],
            [-0.4, z[1]],
          ],
          ...(["+y", lid, iron] as const),
        );
  });
  // Un filet de lumière tout autour
  const line = [0, 1, 2, 3].map((k) => {
    const [a, b] = [0.27, 0.292];
    const edge = k < 2 ? 1 : -1;
    const near = [edge * a, edge * b] as const;
    const shape = [
      [-b, near[0]],
      [b, near[0]],
      [b, near[1]],
      [-b, near[1]],
    ] as const;
    return flat(
      k % 2 ? shape : shape.map(([p, q]) => [q, p] as const),
      ...(["+y", lid, INLAY] as const),
    );
  });
  return {
    limbs: [
      join(...rim, ...corners),
      join(
        ...[...top, ...bands, ...line],
        shoe(0.095, 0.03, lid, INLAY),
        shoe(-0.095, -0.02, lid, INLAY),
      ),
    ],
    sway: [500, 34],
    pose: (_, x, at) => at.position.set(0, -SINK * x, 0),
  };
}
