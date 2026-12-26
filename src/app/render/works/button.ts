import type { Style } from "../../sim/works";
import { ball, box, disc, flat, join, tube } from "./form";
import { GLASS, paletteOf } from "./palette";
import { type Piece, hazard } from "./piece";

/** Le levier : autour de quoi il tourne, et de combien de chaque côté (rad) */
const PIVOT = { y: -0.05, z: -0.045, swing: 0.72 } as const;
/** De combien le bouton s'enfonce (m) */
const PRESS = 0.034;

/** Un levier de fonderie sur sa planche ; il bascule vers le haut, et son verre s'allume */
function lever(style: Style): Piece {
  const { boards, iron, edge, trim, red, dark } = paletteOf(style);
  const strap = (y: number) =>
    join(
      box([-0.155, 0.155], [y - 0.022, y + 0.022], [-0.048, 0], iron, ["+z"]),
      ...[-0.115, 0.115].map((x) =>
        disc("-z", -0.05, [x, y], 0.012, trim, { sides: 5 }),
      ),
    );
  const slot = flat(
    [
      [-0.02, -0.2],
      [0.02, -0.2],
      [0.02, 0.09],
      [-0.02, 0.09],
    ],
    "-z",
    -0.054,
    dark,
  );
  const round = { axis: "z", at: [0, 0.165], sides: 8 } as const;
  const fixed = join(
    box([-0.14, 0], [-0.25, 0.25], [-0.036, 0], boards[0], ["+z", "+x"]),
    box([0, 0.14], [-0.25, 0.25], [-0.036, 0], boards[1], ["+z", "-x"]),
    ...[strap(0.235), strap(-0.235)],
    box([-0.045, 0.045], [-0.21, 0.1], [-0.05, -0.03], trim, ["+z"]),
    slot,
    tube({ ...round, radius: 0.062, along: [-0.056, 0], caps: "from" }, trim),
    // (bombé : on le voit aussi de biais)
    tube(
      {
        ...{ ...round, radius: 0.046, tip: 0.046 },
        ...{ along: [-0.082, -0.05], caps: "from" },
      },
      GLASS,
    ),
  );
  const arm = join(
    box([-0.013, 0.013], [-0.013, 0.013], [-0.17, 0.01], edge, ["+z"]),
    ball([0, 0, -0.19], 0.042, red),
  );
  return {
    limbs: [fixed, arm],
    sway: [420, 24],
    pose: (_, x, at) => {
      at.position.set(0, PIVOT.y, PIVOT.z);
      at.rotation.x = PIVOT.swing * (2 * x - 1);
    },
  };
}

/** Un gros bouton de chantier dans son boîtier : il s'enfonce, et tout s'allume */
function push(style: Style): Piece {
  const { boards, beam, trim, dark, cream } = paletteOf(style);
  const round = { axis: "z", at: [0, 0.03], sides: 10 } as const;
  const fixed = join(
    box([-0.14, 0.14], [-0.21, 0.21], [-0.07, 0], boards[0], ["+z"]),
    box([-0.155, 0.155], [0.18, 0.225], [-0.085, 0], beam, ["+z"]),
    hazard("-z", -0.074, [-0.12, 0.12], [-0.185, -0.12], [trim, dark]),
    tube(
      { ...round, radius: 0.105, along: [-0.09, -0.07], caps: "from" },
      cream,
    ),
    tube(
      { ...round, radius: 0.09, along: [-0.094, -0.08], caps: "from" },
      dark,
    ),
    box([-0.09, 0.09], [0.145, 0.165], [-0.078, -0.07], GLASS, ["+z"]),
  );
  const head = tube(
    {
      ...{ ...round, at: [0, 0], radius: 0.066, tip: 0.076 },
      ...{ along: [-0.05, 0.02], caps: "from" },
    },
    GLASS,
  );
  return {
    limbs: [fixed, head],
    sway: [900, 46],
    pose: (_, x, at) => at.position.set(0, 0.03, -0.094 + PRESS * x),
  };
}

export const button = (style: Style): Piece =>
  paletteOf(style).steel ? push(style) : lever(style);
