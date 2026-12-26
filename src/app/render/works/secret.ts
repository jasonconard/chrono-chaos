import { createRng } from "../../sim/rng";
import type { Laid, MoverSpot, Style } from "../../sim/works";
import {
  type Form,
  type Paint,
  box,
  disc,
  flat,
  join,
  lamp,
  metal,
  tube,
  wood,
} from "./form";
import { type Palette, paletteOf } from "./palette";
import { CASE, GAP } from "./passage";
import type { Piece } from "./piece";

/** À fleur du mur, ou presque : rien ne dépasse (m) */
const DEEP = GAP.wall - 0.012;
const HALF = GAP.half - 0.004;
/** Le dessus de chaque étage de l'étagère (m) */
const ROWS = [0.12, 0.6, 1.08, 1.56, 2.04] as const;
const [BOARD, SIDE] = [0.035, 0.05];

const BOOKS = ["#7f2f34", "#2f4f74", "#47703c", "#96702e", "#5f3c62"] as const;
const FILES = ["#c9ced4", "#4f6f8c", "#b8472e", "#e0a02a", "#3f4a57"] as const;
const JARS = ["#7fae8c", "#c98f4a", "#a8545c", "#8fb0c0"] as const;

/** Un livre, vu de face et du dessus ; il s'appuie parfois sur son voisin */
const book = (x: number, y: number, wide: number, high: number, paint: Paint) =>
  box([x, x + wide], [y, y + high], [-DEEP + 0.03, -0.03], paint, [
    ...(["-y", "+z"] as const),
  ]);

const jar = (x: number, y: number, hex: string, lid: Paint): Form => {
  const round = { axis: "y", at: [x, -DEEP + 0.1], sides: 6 } as const;
  return join(
    tube(
      { ...round, radius: 0.052, along: [y, y + 0.15], caps: "none" },
      metal(hex),
    ),
    tube({ ...round, radius: 0.044, along: [y + 0.15, y + 0.185] }, lid),
  );
};

/** Des livres et des bocaux, au hasard, mais toujours les mêmes */
function shelf({ steel, boards, beam, trim, cream }: Palette): Form {
  const rng = createRng(steel ? 31 : 27);
  const hues = steel ? FILES : BOOKS;
  const frame = [
    ...ROWS.map((y) =>
      box([-HALF, HALF], [y - BOARD, y], [-DEEP, 0], beam, ["+z", "-x", "+x"]),
    ),
    box([-HALF, -HALF + SIDE], [0, GAP.high], [-DEEP, 0], beam, ["+z", "+y"]),
    box([HALF - SIDE, HALF], [0, GAP.high], [-DEEP, 0], beam, ["+z", "+y"]),
    box([-HALF, HALF], [0, ROWS[0] - BOARD], [-DEEP + 0.02, 0], beam, [
      ...(["+z", "+y", "-y", "-x", "+x"] as const),
    ]),
    flat(
      [
        [-HALF, 0],
        [HALF, 0],
        [HALF, GAP.high],
        [-HALF, GAP.high],
      ],
      ...(["-z", -0.03, boards[1]] as const),
    ),
  ];
  let hinted = false;
  const rows = ROWS.flatMap((y, row) => {
    const some: Form[] = [];
    const end = HALF - SIDE - 0.02;
    for (let x = -end; x < end - 0.05;) {
      if (rng() < 0.2) {
        const hex = JARS[Math.floor(rng() * JARS.length)]!;
        some.push(jar(x + 0.07, y, hex, steel ? cream : trim));
        x += 0.15;
        continue;
      }
      const wide = Math.min(end - x, 0.055 + rng() * 0.05);
      const high = 0.27 + rng() * 0.12;
      const hex = hues[Math.floor(rng() * hues.length)]!;
      // Celui-là luit un peu, à hauteur des yeux : le seul indice de ce côté
      const clue = !hinted && row === 3 && x > 0.18;
      hinted ||= clue;
      const paint = clue ? lamp(hex, 0.55) : metal(hex);
      some.push(book(x, y, wide, Math.min(high, 2.3 - y), paint));
      x += wide + (rng() < 0.18 ? 0.06 : 0.005);
    }
    return some;
  });
  return join(...frame, ...rows);
}

type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
/** Des planches de tant à tant, tous les `pitch` mètres, sur `across` mètres */
const strips = (
  across: number,
  pitch: number,
  cuts: readonly (readonly [number, number])[],
) =>
  Array.from({ length: Math.ceil(across / pitch) }, (_, k) =>
    cuts.map(([from, to]) => [k * pitch + from, k * pitch + to] as const),
  )
    .flat()
    .filter(([from]) => from < across)
    .map(([from, to]) => [from, Math.min(across, to)] as const);

/** Une pierre : 1 m sur 50 cm, un rang sur deux décalé, et son joint */
const STONE = { wide: 1, high: 0.5, joint: 0.035 } as const;

/**
 * Le dessin du mur, morceau par morceau : des planches couchées tous les 25 cm, ou debout
 * avec un couvre-joint tous les 50 comme le bardage, des pierres, ou un seul pan lisse.
 */
function drawn(laid: Laid): readonly Rect[] {
  switch (laid) {
    case "smooth":
      return [[-HALF, 0, HALF, GAP.high]];
    case "lying":
      return strips(GAP.high, 0.25, [[0.035, 0.25]]).map(([from, to]) => [
        ...([-HALF, from, HALF, to] as const),
      ]);
    case "standing":
      return strips(2 * HALF, 0.5, [
        [0.02, 0.38],
        [0.4, 0.5],
      ]).map(([from, to]) => [from - HALF, 0, to - HALF, GAP.high]);
    case "blocks":
      return strips(GAP.high, STONE.high, [[STONE.joint, STONE.high]]).flatMap(
        ([y0, y1], row) =>
          [-2, -1, 0, 1].flatMap((k) => {
            const from = k * STONE.wide + (row % 2 ? STONE.wide / 2 : 0);
            const x0 = Math.max(-HALF, from + STONE.joint);
            const x1 = Math.min(HALF, from + STONE.wide);
            return x1 - x0 > 0.02 ? [[x0, y0, x1, y1] as const] : [];
          }),
      );
  }
}

/** De l'autre côté, le même mur qu'autour ; un nœud du bois ne trompe pas tout à fait */
function facing({ boards, dark }: Palette, wall: MoverSpot["wall"]): Form {
  const own =
    wall &&
    ([1, 0.94, 1.05] as const).map((v) => shaded(wall.tint, v, wall.laid));
  const paints = own ?? boards;
  const planks = drawn(wall?.laid ?? "standing").map(([x0, y0, x1, y1], k) =>
    flat(
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      ...(["+z", DEEP, paints[k % 3]!] as const),
    ),
  );
  const joint = wall ? shaded(wall.tint, 0.55, wall.laid) : dark;
  return join(
    box([-HALF, HALF], [0, GAP.high], [0, DEEP - 0.012], joint, ["-z", "+y"]),
    ...planks,
    disc("+z", DEEP + 0.004, [0.42, 1.4], 0.035, dark, { sides: 7 }),
    disc("+z", DEEP + 0.007, [0.42, 1.4], 0.019, lamp("#2a2422", 0.55), {
      sides: 6,
    }),
  );
}

/** Le veinage n'est que pour des planches */
const shaded = (hex: string, by: number, laid: Laid = "standing"): Paint => {
  const part = (k: number) =>
    Math.min(255, Math.round(parseInt(hex.slice(k, k + 2), 16) * by))
      .toString(16)
      .padStart(2, "0");
  const paint = laid === "lying" || laid === "standing" ? wood : metal;
  return paint(`#${part(1)}${part(3)}${part(5)}`);
};

/** Une étagère du côté qu'elle regarde, un mur de l'autre ; elle rentre dans le haut du passage */
export function secret(style: Style, wall?: MoverSpot["wall"]): Piece {
  const palette = paletteOf(style);
  const { beam } = palette;
  const back = facing(palette, wall);
  // Ce qui ferme le haut : la corniche de l'étagère, et le même mur derrière elle
  const cap = (z: readonly [number, number], paint: Paint) =>
    box([-HALF, HALF], [CASE.low, 2.86], z, paint, ["+y"]);
  return {
    limbs: [
      join(
        cap([-DEEP, 0], beam),
        cap(
          [0, DEEP],
          wall ? shaded(wall.tint, 0.97, wall.laid) : palette.boards[0],
        ),
      ),
      join(shelf(palette), back),
    ],
  };
}
