import type { Style } from "../../sim/works";
import { ball, box, disc, join, slid, tube } from "./form";
import { GLASS, paletteOf } from "./palette";
import { type Piece, hazard } from "./piece";

/** 60 cm de large : elle se voit de l'autre bout de la rue */
const RADIUS = 0.3;
const SIDES = 12;
/** La charnière, au-dessus : le disque se relève comme une visière (rad) */
const HINGE = { y: 0.35, z: -0.085, up: 1.95 } as const;

/** Une cible de stand de tir : touchée, elle se relève et montre son cœur allumé */
export function target(style: Style): Piece {
  const { steel, boards, beam, iron, edge, trim, red, cream, dark } =
    paletteOf(style);
  const turn = Math.PI / SIDES;
  const ring = (from: number, to: number, z: number, paint: typeof red) =>
    disc("-z", z, [0, 0], from, paint, { sides: SIDES, hole: to, turn });
  const bracket = (x: number) =>
    box([x - 0.022, x + 0.022], [0.26, 0.385], [-0.11, 0], iron, ["+z"]);
  const fixed = join(
    tube(
      {
        ...{ axis: "z", radius: RADIUS + 0.02, sides: SIDES, turn },
        ...{ along: [-0.035, 0], caps: "from" },
      },
      beam,
    ),
    ring(0.265, 0.2, -0.04, GLASS),
    ring(0.13, 0, -0.04, GLASS),
    ...[bracket(-0.17), bracket(0.17)],
    tube(
      {
        ...{ axis: "x", radius: 0.014, along: [-0.21, 0.21], sides: 5 },
        ...{ at: [HINGE.y, HINGE.z], caps: "both" },
      },
      edge,
    ),
    // La cloche du stand, ou les bandes du chantier
    ...(steel
      ? [
          box([-0.15, 0.15], [0.385, 0.46], [-0.06, 0], boards[0], ["+z"]),
          hazard("-z", -0.064, [-0.14, 0.14], [0.395, 0.45], [trim, dark]),
        ]
      : [
          tube(
            {
              ...{ axis: "y", at: [0, -0.07], along: [0.4, 0.5], sides: 8 },
              ...{ radius: 0.07, tip: 0.028, caps: "both" },
            },
            trim,
          ),
          ball([0, 0.39, -0.07], 0.018, iron, 4),
        ]),
  );
  const face = join(
    tube(
      {
        ...{ axis: "z", radius: RADIUS, sides: SIDES, turn },
        ...{ along: [-0.012, 0.012], caps: "to" },
      },
      edge,
    ),
    ring(RADIUS, 0.225, -0.013, red),
    ring(0.225, 0.15, -0.013, cream),
    ring(0.15, 0.075, -0.013, red),
    ring(0.075, 0, -0.013, steel ? trim : cream),
    ...[-0.17, 0.17].map((x) =>
      box([x - 0.016, x + 0.016], [0.2, 0.36], [-0.02, 0.012], iron, ["+z"]),
    ),
  );
  return {
    limbs: [fixed, slid(face, [0, -HINGE.y, 0])],
    sway: [150, 9],
    pose: (_, x, at) => {
      at.position.set(0, HINGE.y, HINGE.z);
      // (elle ne traverse pas le mur en retombant)
      at.rotation.x = HINGE.up * Math.max(-0.02, x);
    },
  };
}
