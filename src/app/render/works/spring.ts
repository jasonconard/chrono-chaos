import type { Style } from "../../sim/works";
import { type Form, box, flat, join, metal, tube } from "./form";
import { INLAY, type Palette, paletteOf } from "./palette";
import { type Piece, chevron, hazard } from "./piece";

/** Demi-côté du cadre (m) */
const HALF = 0.55;
/** La charnière de la planche, du côté de l'arrivée (m) */
const HINGE = { y: 0.085, z: -0.46 } as const;
/** Le ressort, sous la planche, depuis la charnière (m) */
const COIL = { z: 0.64, radius: 0.17, turns: 3, sides: 8 } as const;
const BRIGHT = metal("#a3a9b4");
/** Lancée à fond (rad) ; prête, elle n'est que levée d'une part */
const FLUNG = 1.02;
/** Le pied du ressort (m) */
const FOOT = 0.012;
/** Prête à partir : cette part de la course */
export const READY = 0.16;

/** Un ressort haut d'un mètre, à écraser : un fil carré, ses faces de dehors, de dedans et du dessus */
function coil(): Form {
  const count = COIL.turns * COIL.sides;
  const wire = (k: number, radius: number, up: number): Corner => {
    const a = (2 * Math.PI * k) / COIL.sides;
    return [radius * Math.cos(a), k / count + up, radius * Math.sin(a)];
  };
  const [out, within, half] = [COIL.radius, COIL.radius - 0.035, 0.032];
  return join(
    ...Array.from({ length: count }, (_, k) => [
      [
        ...[wire(k + 1, out, -half), wire(k, out, -half)],
        ...[wire(k, out, half), wire(k + 1, out, half)],
      ],
      [
        ...[wire(k, within, -half), wire(k + 1, within, -half)],
        ...[wire(k + 1, within, half), wire(k, within, half)],
      ],
      [
        ...[wire(k + 1, out, half), wire(k, out, half)],
        ...[wire(k, within, half), wire(k + 1, within, half)],
      ],
    ])
      .flat()
      .map((corners) => sheet(corners, BRIGHT)),
  );
}

type Corner = readonly [number, number, number];
/** Un quadrilatère quelconque : `flat` n'en fait que d'équerre */
function sheet(corners: readonly Corner[], paint: Palette["edge"]): Form {
  const form = flat(
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    ...(["+z", 0, paint] as const),
  );
  return { ...form, places: corners.flat() };
}

/** Le cadre au sol, et ce qui tient la charnière */
function base({ steel, beam, boards, iron, trim, dark }: Palette): Form {
  const [inner, high] = [HALF - 0.09, 0.075];
  const sides = ([-1, 1] as const).flatMap((s) => {
    const span = [s * inner, s * HALF].sort((a, b) => a - b);
    const side = [span[0]!, span[1]!] as const;
    return [
      box(side, [0, high], [-HALF, HALF], beam, ["-y"]),
      box([-inner, inner], [0, high], side, beam, ["-y", "-x", "+x"]),
      box(
        ...([
          [s * 0.4 - 0.05, s * 0.4 + 0.05],
          [0, HINGE.y + 0.035],
        ] as const),
        [HINGE.z - 0.06, HINGE.z + 0.02],
        ...([steel ? iron : trim, ["-y"]] as const),
      ),
      ...(steel
        ? [
            hazard(
              ...(["+y", high + 0.002, [-0.44, 0.44]] as const),
              s > 0
                ? [inner + 0.01, HALF - 0.01]
                : [-HALF + 0.01, -inner - 0.01],
              ...([[trim, dark], 8] as const),
            ),
          ]
        : []),
    ];
  });
  return join(
    ...sides,
    box([-inner, inner], [0, 0.012], [-inner, inner], boards[1], [
      ...(["-y", "-x", "+x", "-z", "+z"] as const),
    ]),
    tube(
      {
        ...{ axis: "x", radius: 0.02, sides: 5, along: [-0.46, 0.46] },
        at: [HINGE.y, HINGE.z],
      },
      iron,
    ),
  );
}

/** La planche, de sa charnière vers l'arrière ; ses flèches montrent l'arrivée, vers -z */
function board({ steel, boards, iron, trim, dark }: Palette): Form {
  const [long, thick] = [0.94, 0.05];
  const wide = 0.88 / 4;
  const top = thick + 0.004;
  const planks = Array.from({ length: 4 }, (_, k) => {
    const x = -0.44 + k * wide;
    return box(
      ...([
        [x + 0.003, x + wide - 0.003],
        [0, thick],
        [0, long],
      ] as const),
      boards[k % 3]!,
    );
  });
  const band = (z: number) =>
    box(
      ...([
        [-0.45, 0.45],
        [-0.006, thick + 0.008],
        [z - 0.035, z + 0.035],
      ] as const),
      iron,
    );
  return join(
    ...planks,
    ...[band(0.09), band(0.87)],
    ...(steel
      ? [
          hazard(
            "+y",
            thick + 0.01,
            [-0.44, 0.44],
            [0.845, 0.895],
            [trim, dark],
            8,
          ),
        ]
      : [-0.33, 0.33].map((x) =>
          box(
            ...([
              [x - 0.025, x + 0.025],
              [thick, thick + 0.018],
              [0.845, 0.895],
            ] as const),
            ...([trim, ["-y"]] as const),
          ),
        )),
    ...[0.17, 0.36, 0.55].map((z) => chevron(top, z, INLAY, 0.23, 0.085)),
  );
}

/** Un tremplin à ressort, tourné vers -z : sa planche se relève d'un coup derrière qui s'y tient */
export function spring(style: Style): Piece {
  const palette = paletteOf(style);
  return {
    limbs: [base(palette), board(palette), coil()],
    sway: [260, 13],
    pose: (limb, x, at) => {
      const angle = FLUNG * Math.max(0, x);
      if (limb === 1) {
        at.position.set(0, HINGE.y, HINGE.z);
        at.rotation.x = -angle;
      } else {
        // (son pied ne bouge pas : il penche vers la charnière, avec la planche)
        const back = COIL.z * (1 - Math.cos(angle));
        const high = HINGE.y - FOOT + COIL.z * Math.sin(angle);
        at.position.set(0, FOOT, HINGE.z + COIL.z);
        at.rotation.x = -Math.atan2(back, high);
        at.scale.y = Math.hypot(back, high);
      }
    },
  };
}
