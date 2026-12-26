import type { TurretSpot } from "../../sim/turret";
import type { Style, Wired } from "../../sim/works";
import type { Act, Play } from "./act";
import type { Actor, Cast } from "./cast";
import { type Form, type Paint, type Span, box, join, tube } from "./form";
import { GLASS, paletteOf } from "./palette";
import { type Piece, hazard } from "./piece";

/** Sous le canon : demi-côté et hauteur du pied, comme son bloc (surprises.ts) */
const [HALF, HIGH] = [0.25, 0.8];

/** Un billot cerclé de fer, ou un socle d'acier ; tout en haut, un anneau de verre */
export function foot(style: Style): Piece {
  const { steel, boards, beam, iron, trim, dark, edge } = paletteOf(style);
  const ring = (radius: number, from: number, to: number, paint: Paint) =>
    tube(
      {
        ...{ axis: "y", at: [0, 0], sides: 10 },
        ...{ radius, along: [from, to], caps: "to" },
      },
      paint,
    );
  const block = (half: number, from: number, to: number, paint = beam) =>
    box([-half, half], [from, to], [-half, half], paint, ["-y"]);
  const body: Form[] = steel
    ? [
        block(0.17, 0.05, 0.56, boards[0]),
        ...[-1, 1].map((s) =>
          hazard(
            s > 0 ? "+z" : "-z",
            s * 0.173,
            [-0.15, 0.15],
            [0.12, 0.24],
            [trim, dark],
          ),
        ),
        // Deux jambes de force, de chaque côté
        ...[-1, 1].map((s) =>
          box(
            s > 0 ? [0.17, 0.23] : [-0.23, -0.17],
            [0.05, 0.42],
            [-0.045, 0.045],
            edge,
            ["-y"],
          ),
        ),
      ]
    : [
        // Quatre poutres serrées par deux fers
        ...[-1, 1].flatMap((x) =>
          [-1, 1].map((z) => {
            const span = (s: number): Span =>
              s > 0 ? [0.012, 0.2] : [-0.2, -0.012];
            const paint = boards[(x + z + 2) >> 1]!;
            return box(span(x), [0.05, 0.56], span(z), paint, ["-y"]);
          }),
        ),
        ...[0.13, 0.42].map((y) => block(0.212, y, y + 0.055, iron)),
      ];
  return {
    limbs: [
      join(
        block(HALF, 0, 0.05, iron),
        ...body,
        ring(0.24, 0.56, 0.6, trim),
        ring(0.215, 0.6, 0.675, GLASS),
        ring(0.24, 0.675, 0.71, trim),
        ring(0.2, 0.71, HIGH, iron),
      ),
    ],
  };
}

/** Le pied de la tourelle : son anneau dit si elle marche */
export class FootAct implements Act {
  private readonly actor: Actor;

  constructor(
    private readonly cast: Cast,
    { gun: [x, , z], y, yaw }: TurretSpot,
    style: Style,
    private readonly by: Wired = [],
  ) {
    this.actor = cast.put(foot(style), { x, y, z }, yaw, { y: 0.9 });
  }

  update(dt: number, play: Play | null): void {
    const live = play ? play.turret?.live : this.by.length === 0;
    this.cast.shine(this.actor, live ? 1 : 0, dt);
  }
}
