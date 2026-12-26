import type { Style } from "../../sim/works";
import { type Face, type Form, box, disc, flat, join } from "./form";
import { INLAY, type Palette, paletteOf } from "./palette";
import { GAP, passage } from "./passage";
import { type Piece, hazard } from "./piece";

const HALF = GAP.half - 0.05;
const BOTH = ["-z", "+z"] as const;
const out = (toward: Face) => (toward[0] === "+" ? 1 : -1);

/** Des planches debout, trois ferrures et une écharpe */
function timber({ boards, beam, iron, trim, edge }: Palette): Form {
  const wide = (2 * HALF) / 6;
  const planks = Array.from({ length: 6 }, (_, k) => {
    const x = -HALF + k * wide;
    // (une planche sur deux en retrait : la lumière accroche les joints)
    const deep = k % 2 ? 0.044 : 0.05;
    return box(
      [x, x + wide],
      [0.05, GAP.high],
      [-deep, deep],
      boards[(k * 2) % 3]!,
      ["+y", "-y"],
    );
  });
  const faces = BOTH.flatMap((toward) => {
    const s = out(toward);
    const bands = [0.42, 1.28, 2.12].flatMap((y) => [
      box(
        ...([
          [-HALF, HALF],
          [y - 0.055, y + 0.055],
        ] as const),
        s > 0 ? [0.045, 0.066] : [-0.066, -0.045],
        ...([iron, [s > 0 ? "-z" : "+z", "-x", "+x"]] as const),
      ),
      ...[-0.65, -0.22, 0.22, 0.65].map((x) =>
        disc(toward, s * 0.07, [x, y], 0.02, edge, { sides: 5 }),
      ),
    ]);
    const brace = (low: number, high: number) =>
      flat(
        [
          [-0.7, low],
          [-0.56, low],
          [0.7, high],
          [0.56, high],
        ],
        ...([toward, s * 0.056, beam] as const),
      );
    // (une poignée de laiton : la prise pour la soulever)
    const grip = box(
      ...([
        [-0.12, 0.12],
        [0.9, 0.94],
      ] as const),
      s > 0 ? [0.05, 0.1] : [-0.1, -0.05],
      trim,
    );
    return [...bands, brace(0.475, 1.225), brace(1.335, 2.065), grip];
  });
  const shoe = box([-HALF, HALF], [0, 0.07], [-0.07, 0.07], iron, ["+y"]);
  return join(...planks, ...faces, shoe);
}

/** Un panneau blindé : des caissons peints, et des bandes de chantier en bas */
function plating({ boards, beam, iron, trim, dark, edge }: Palette): Form {
  const faces = BOTH.flatMap((toward) => {
    const s = out(toward);
    const panel = (y0: number, y1: number, k: 0 | 1 | 2) =>
      box(
        ...([
          [-0.62, 0.62],
          [y0, y1],
        ] as const),
        s > 0 ? [0.05, 0.07] : [-0.07, -0.05],
        ...([boards[k], [s > 0 ? "-z" : "+z"]] as const),
      );
    const strip = (x: number) =>
      flat(
        [
          [x - 0.018, 0.6],
          [x + 0.018, 0.6],
          [x + 0.018, 2.2],
          [x - 0.018, 2.2],
        ],
        ...([toward, s * 0.054, INLAY] as const),
      );
    return [
      ...[panel(0.52, 1.02, 0), panel(1.12, 1.62, 2), panel(1.72, 2.22, 0)],
      hazard(toward, s * 0.054, [-HALF, HALF], [0.12, 0.4], [trim, dark], 7),
      ...[strip(-0.7), strip(0.7)],
      ...[-0.54, 0.54].flatMap((x) =>
        [0.6, 1.54, 2.14].map((y) =>
          disc(toward, s * 0.073, [x, y], 0.022, edge, { sides: 6 }),
        ),
      ),
    ];
  });
  return join(
    box([-HALF, HALF], [0.06, GAP.high], [-0.05, 0.05], beam, ["+y", "-y"]),
    box([-HALF, HALF], [0, 0.07], [-0.07, 0.07], iron, ["+y"]),
    ...faces,
  );
}

/** Une porte pleine, qui monte dans son caisson */
export function door(style: Style): Piece {
  const palette = paletteOf(style);
  const leaf = palette.steel ? plating(palette) : timber(palette);
  return { limbs: [passage(palette), leaf] };
}
