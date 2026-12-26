import type { Style } from "../../sim/works";
import { box, join, tube } from "./form";
import { paletteOf } from "./palette";
import { GAP, passage } from "./passage";
import { type Piece, hazard } from "./piece";

const HALF = GAP.half - 0.05;
const BARS = 7;
const FOOT = 0.13;

/** Des barreaux à pointes, ou des tubes et une barre de chantier : on tire et on voit à travers */
export function gate(style: Style): Piece {
  const palette = paletteOf(style);
  const { steel, iron, edge, trim, dark, boards } = palette;
  const step = (2 * HALF - 0.12) / (BARS - 1);
  const bars = Array.from({ length: BARS }, (_, k) => {
    const x = -HALF + 0.06 + k * step;
    const upright = { axis: "y", at: [x, 0], sides: 4 } as const;
    const turn = Math.PI / 4;
    return join(
      tube(
        {
          ...{ ...upright, turn, radius: 0.03, caps: "none" },
          along: [steel ? 0.1 : FOOT, GAP.high],
        },
        steel ? boards[2] : iron,
      ),
      // (la pointe touche le sol : un tube qui part de rien, vers le haut)
      ...(steel
        ? []
        : [
            tube(
              {
                ...{ ...upright, turn, radius: 0.004, tip: 0.046 },
                ...{ along: [0, FOOT], caps: "to" },
              },
              edge,
            ),
          ]),
    );
  });
  const rail = (y: number, high: number, deep: number, paint = iron) =>
    box([-HALF, HALF], [y - high, y + high], [-deep, deep], paint);
  const rails = steel
    ? [
        rail(0.09, 0.09, 0.055, dark),
        hazard("-z", -0.059, [-HALF, HALF], [0.02, 0.16], [trim, dark], 8),
        hazard("+z", 0.059, [-HALF, HALF], [0.02, 0.16], [trim, dark], 8),
        ...[0.9, 1.7].map((y) => rail(y, 0.03, 0.04, edge)),
      ]
    : [0.34, 0.95, 1.56, 2.17].map((y) => rail(y, 0.032, 0.04));
  return { limbs: [passage(palette), join(...bars, ...rails)] };
}
