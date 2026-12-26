import { DESK } from "../../craft/works";
import { SCREEN } from "../../sim/screens";
import type { ScreenSpot, Style } from "../../sim/works";
import type { Act, Play } from "./act";
import type { Actor, Cast } from "./cast";
import {
  type Form,
  ball,
  box,
  flat,
  join,
  lamp,
  slid,
  tube,
  turned,
} from "./form";
import { GLASS, type Palette, paletteOf } from "./palette";
import { type Piece, hazard } from "./piece";

/** Le bureau, vu de sa place : on regarde vers -z, le mur est au fond */
const [HALF, HIGH] = [DESK.wide / 2, DESK.high];
const [BACK, FRONT] = [-DESK.seat, DESK.deep - DESK.seat];
const [LEFT, RIGHT] = [-HALF, HALF];

/** Des touches à peine éclairées : c'est l'écran qu'on regarde */
const KEYS = lamp("#5a6a6c", 0.4);

/** Un écran de `2w` × `2h` m, qui montre une salle vue de haut, dans quatre coins */
function picture(w: number, h: number): Form {
  const quad =
    (shape: readonly (readonly [number, number])[], glow: number) =>
    (out: number) =>
      flat(
        shape.map(([x, y]) => [x * w, y * h] as const),
        "+z",
        out,
        lamp("#2f3f44", glow),
      );
  const corner = (x: number, y: number) => [
    quad(
      [
        [x, y],
        [x - x * 0.22, y],
        [x - x * 0.22, y - y * 0.07],
        [x, y - y * 0.07],
      ],
      1,
    )(0.004),
    quad(
      [
        [x, y],
        [x - x * 0.05, y],
        [x - x * 0.05, y - y * 0.3],
        [x, y - y * 0.3],
      ],
      1,
    )(0.004),
  ];
  return join(
    quad(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ],
      0.3,
    )(0),
    // Le sol qui fuit, le mur du fond, une porte
    quad(
      [
        [-0.95, -0.95],
        [0.95, -0.95],
        [0.42, 0.02],
        [-0.42, 0.02],
      ],
      0.55,
    )(0.002),
    quad(
      [
        [-0.42, 0.06],
        [0.42, 0.06],
        [0.42, 0.6],
        [-0.42, 0.6],
      ],
      0.42,
    )(0.002),
    quad(
      [
        [-0.12, 0.06],
        [0.12, 0.06],
        [0.12, 0.42],
        [-0.12, 0.42],
      ],
      0.12,
    )(0.004),
    ...[-0.86, 0.86].flatMap((x) => [...corner(x, 0.84), ...corner(x, -0.84)]),
  );
}

/** Penché vers celui qui est assis */
const tipped = (form: Form, y: number, z: number, angle: number): Form =>
  slid(turned(form, "x", angle), [0, y, z]);

/** Un pupitre de télégraphe : son manipulateur, ses bobines, et un écran dans son coffre */
function telegraph(palette: Palette): Form {
  const { boards, beam, iron, trim, dark, cream, red } = palette;
  const [wide, tall] = [0.27, 0.175];
  const cabinet = join(
    box(
      [-wide - 0.07, wide + 0.07],
      [-tall - 0.06, tall + 0.05],
      [-0.2, 0],
      boards[0],
    ),
    box(
      [-wide - 0.09, wide + 0.09],
      [tall + 0.05, tall + 0.085],
      [-0.22, 0.02],
      beam,
    ),
    // Un cadre de laiton
    ...[-1, 1].flatMap((s) => [
      box(
        [-wide - 0.025, wide + 0.025],
        s > 0 ? [tall, tall + 0.025] : [-tall - 0.025, -tall],
        [0, 0.018],
        trim,
        ["-z"],
      ),
      box(
        s > 0 ? [wide, wide + 0.025] : [-wide - 0.025, -wide],
        [-tall, tall],
        [0, 0.018],
        trim,
        ["-z", "-y", "+y"],
      ),
    ]),
    slid(picture(wide, tall), [0, 0, 0.005]),
  );
  const coil = (x: number) =>
    join(
      tube(
        {
          ...{ axis: "y", at: [x, -0.72], radius: 0.042, sides: 8 },
          ...{ along: [HIGH, HIGH + 0.13], caps: "to" },
        },
        trim,
      ),
      tube(
        {
          ...{ axis: "y", at: [x, -0.72], radius: 0.05, sides: 8 },
          ...{ along: [HIGH + 0.13, HIGH + 0.15], caps: "both" },
        },
        iron,
      ),
    );
  /** Un tiroir et son bouton, face à la place */
  const drawer = (x: number) =>
    join(
      box(
        [x - 0.17, x + 0.17],
        [HIGH - 0.21, HIGH - 0.07],
        [FRONT - 0.03, FRONT - 0.012],
        boards[2],
        ["-z"],
      ),
      ball([x, HIGH - 0.14, FRONT - 0.002], 0.016, trim, 5),
    );
  return join(
    box([LEFT, RIGHT], [HIGH - 0.045, HIGH], [BACK, FRONT], boards[0], ["-z"]),
    box(
      [LEFT + 0.02, RIGHT - 0.02],
      [HIGH - 0.23, HIGH - 0.045],
      [BACK, FRONT - 0.03],
      boards[1],
      ["-z", "+y"],
    ),
    ...[-1, 1].flatMap((s) => {
      const x = s * (HALF - 0.055);
      const leg = [x - 0.035, x + 0.035] as const;
      return [
        box(leg, [0, HIGH - 0.23], [FRONT - 0.1, FRONT - 0.03], beam, [
          "-y",
          "+y",
        ]),
        box(leg, [0, HIGH - 0.23], [BACK + 0.02, BACK + 0.09], beam, [
          "-y",
          "+y",
        ]),
        box(leg, [0.1, 0.15], [BACK + 0.09, FRONT - 0.1], beam, ["-z", "+z"]),
        drawer(s * 0.3),
      ];
    }),
    box([-0.56, 0.56], [0.11, 0.14], [-0.72, -0.68], beam, ["-x", "+x"]),
    tipped(cabinet, HIGH + 0.25, -0.72, -0.12),
    // Le manipulateur, sur son socle
    box([0.36, 0.52], [HIGH, HIGH + 0.025], [-0.62, -0.44], beam, ["-y"]),
    box([0.43, 0.45], [HIGH + 0.04, HIGH + 0.055], [-0.6, -0.47], trim),
    box([0.415, 0.465], [HIGH + 0.025, HIGH + 0.06], [-0.56, -0.54], iron),
    ball([0.44, HIGH + 0.065, -0.475], 0.022, red, 5),
    ...[-0.53, -0.42].map(coil),
    // Une feuille de message
    flat(
      [
        [-0.55, -0.58],
        [-0.39, -0.6],
        [-0.36, -0.45],
        [-0.52, -0.43],
      ],
      "+y",
      HIGH + 0.004,
      cream,
    ),
    // Deux voyants sous l'écran
    ...[-0.06, 0.06].map((x) =>
      box([x - 0.018, x + 0.018], [HIGH, HIGH + 0.02], [-0.62, -0.585], GLASS, [
        "-y",
      ]),
    ),
  );
}

/** Un poste de surveillance : trois moniteurs, un clavier, un bureau d'acier */
function station(palette: Palette): Form {
  const { boards, beam, iron, trim, dark, edge } = palette;
  const monitor = (w: number, h: number) =>
    join(
      box([-w - 0.022, w + 0.022], [-h - 0.022, h + 0.022], [-0.045, 0], dark),
      slid(picture(w, h), [0, 0, 0.003]),
      box([-0.09, 0.09], [-0.07, 0.07], [-0.08, -0.045], iron, ["+z"]),
    );
  /** Un petit, tourné vers la place */
  const aside = (s: number) =>
    slid(turned(monitor(0.15, 0.1), "y", -s * 0.5), [
      s * 0.46,
      HIGH + 0.2,
      -0.72,
    ]);
  const keys = [0, 1, 2].map((row) =>
    box(
      [-0.19, 0.19],
      [HIGH + 0.018, HIGH + 0.027],
      [-0.585 + 0.042 * row, -0.555 + 0.042 * row],
      KEYS,
      ["-y"],
    ),
  );
  return join(
    box([LEFT, RIGHT], [HIGH - 0.05, HIGH], [BACK, FRONT], boards[0], ["-z"]),
    hazard(
      "+z",
      FRONT + 0.002,

      [LEFT + 0.02, RIGHT - 0.02],
      [HIGH - 0.043, HIGH - 0.007],
      [trim, dark],
      18,
    ),
    // Un caisson de chaque côté, avec ses tiroirs
    ...[-1, 1].flatMap((s) => {
      const x = s * (HALF - 0.17);
      return [
        box(
          [x - 0.15, x + 0.15],
          [0.03, HIGH - 0.05],
          [BACK + 0.02, FRONT - 0.04],
          beam,
          ["-y", "+y"],
        ),
        ...[0.16, 0.37, 0.58].map((y) =>
          box(
            [x - 0.13, x + 0.13],
            [y - 0.09, y + 0.09],
            [FRONT - 0.04, FRONT - 0.026],
            boards[1],
            ["-z"],
          ),
        ),
        ...[0.2, 0.41, 0.62].map((y) =>
          box(
            [x - 0.05, x + 0.05],
            [y - 0.008, y + 0.008],
            [FRONT - 0.026, FRONT - 0.01],
            edge,
            ["-z"],
          ),
        ),
      ];
    }),
    box([-0.33, 0.33], [0.2, HIGH - 0.05], [BACK + 0.03, BACK + 0.05], iron),
    // Le grand moniteur et son pied
    box([-0.13, 0.13], [HIGH, HIGH + 0.015], [-0.84, -0.66], iron, ["-y"]),
    box([-0.025, 0.025], [HIGH + 0.015, HIGH + 0.24], [-0.8, -0.77], edge),
    tipped(monitor(0.26, 0.165), HIGH + 0.27, -0.7, -0.08),
    ...[-1, 1].flatMap((s) => [
      aside(s),
      box(
        [s * 0.46 - 0.05, s * 0.46 + 0.05],
        [HIGH, HIGH + 0.09],
        [-0.8, -0.74],
        iron,
        ["-y"],
      ),
    ]),
    box([-0.21, 0.21], [HIGH, HIGH + 0.018], [-0.6, -0.45], dark, ["-y"]),
    ...keys,
    // Le manche
    tube(
      {
        ...{ axis: "y", at: [0.36, -0.52], radius: 0.05, sides: 8 },
        ...{ along: [HIGH, HIGH + 0.02], caps: "to" },
      },
      dark,
    ),
    box([0.35, 0.37], [HIGH + 0.02, HIGH + 0.1], [-0.53, -0.51], edge),
    ball([0.36, HIGH + 0.11, -0.52], 0.022, palette.red, 5),
  );
}

export function desk(style: Style): Piece {
  const palette = paletteOf(style);
  return { limbs: [(palette.steel ? station : telegraph)(palette)] };
}

/** Un ordinateur : allumé tant qu'une de ses caméras voit encore */
export class DeskAct implements Act {
  private readonly actor: Actor;

  constructor(
    private readonly cast: Cast,
    spot: ScreenSpot,
    /** Les caméras qu'il montre */
    private readonly cams: readonly number[],
  ) {
    this.actor = cast.put(desk(spot.style), spot, spot.yaw, { y: 1.1 });
  }

  update(dt: number, play: Play | null): void {
    this.cast.shine(this.actor, this.sees(play) ? 1 : 0, dt);
  }

  private sees(play: Play | null): boolean {
    const { cams } = this;
    if (!play) {
      return cams.length > 0;
    }
    for (let k = 0; k < cams.length; k++) {
      if (play.works?.cameras[cams[k]!]?.left === 0) {
        return true;
      }
    }
    return false;
  }
}

/** Les caméras d'un ordinateur : celles de ses fils, ou les premières de l'arène */
export const camsFor = (
  { cams }: ScreenSpot,
  count: number,
): readonly number[] =>
  cams.length > 0
    ? cams
    : Array.from({ length: Math.min(count, SCREEN.most) }, (_, k) => k);
