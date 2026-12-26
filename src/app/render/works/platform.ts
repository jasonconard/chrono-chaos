import type { MoverSpot } from "../../sim/works";
import {
  type Face,
  type Form,
  beacon,
  box,
  flat,
  join,
  tube,
  turned,
} from "./form";
import { GLASS, INLAY, type Palette, paletteOf } from "./palette";
import { type Piece, chevron, hazard } from "./piece";

/** Demi-côté, épaisseur (m) */
const [HALF, HIGH] = [1, 0.18];
/** En dessous, elle ne va que vers le haut (m) */
const UPRIGHT = 0.3;
/** Les mâts d'un monte-charge dépassent d'autant au-dessus de son arrivée (m) */
const ABOVE = 1.15;
/** Du milieu à chaque mât, et à chaque rail (m) */
const [MAST, RAIL] = [0.93, 0.62];

/** Le plateau : des planches dans un cadre, quatre lampes, et une flèche qui dit où il va */
function deck(palette: Palette, lifts: boolean): Form {
  const { steel, boards, beam, iron, trim, dark } = palette;
  const rim = 0.1;
  const inner = HALF - rim;
  const top = HIGH - 0.012;
  const count = 6;
  const wide = (2 * inner) / count;
  const planks = Array.from({ length: count }, (_, k) => {
    const x = -inner + k * wide;
    return box(
      [x + 0.005, x + wide - 0.005],
      [top - 0.05, top],
      [-inner, inner],
      ...([boards[k % 3]!, ["-y", "-z", "+z"]] as const),
    );
  });
  const beams = ([-1, 1] as const).flatMap((s) => {
    const span = [s * inner, s * HALF].sort((a, b) => a - b);
    const side = [span[0]!, span[1]!] as const;
    return [
      box(side, [0, HIGH], [-HALF, HALF], beam),
      box([-inner, inner], [0, HIGH], side, beam, ["-x", "+x"]),
    ];
  });
  const under = flat(
    [
      [-inner, -inner],
      [inner, -inner],
      [inner, inner],
      [-inner, inner],
    ],
    ...(["-y", 0.03, boards[1]] as const),
  );
  const braces = [-0.4, 0.4].map((z) =>
    box([-inner, inner], [0, 0.04], [z - 0.05, z + 0.05], iron, ["-x", "+x"]),
  );
  const corners = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) => {
      const near = (v: number, half: number) =>
        [v * (HALF - 0.09) - half, v * (HALF - 0.09) + half] as const;
      // (entre deux mâts ou sur un rail, la lampe est vers le milieu du bord)
      const spot = [x * 0.72, z * (HALF - 0.05)] as const;
      return [
        box(
          ...([near(x, 0.1), [-0.004, HIGH + 0.008], near(z, 0.1)] as const),
          steel ? iron : trim,
        ),
        tube(
          {
            ...{ axis: "y", at: spot, sides: 6, caps: "to" },
            ...{ radius: 0.045, tip: 0.03, along: [HIGH, HIGH + 0.035] },
          },
          GLASS,
        ),
      ];
    }),
  );
  const tapes = steel
    ? (["-x", "+x", "-z", "+z"] as const).map((toward: Face) => {
        const at = (toward[0] === "+" ? 1 : -1) * (HALF + 0.003);
        // (vu de côté, l'ordre des axes change : y puis z, mais x puis y)
        const [across, up] = [
          [-0.78, 0.78],
          [0.04, 0.14],
        ] as const;
        return toward[1] === "x"
          ? turned(
              hazard("+z", 1.003, across, up, [trim, dark], 8),
              ...(["y", (Math.PI / 2) * Math.sign(at)] as const),
            )
          : hazard(toward, at, across, up, [trim, dark], 8);
      })
    : [];
  // Va-et-vient : une flèche vers chaque bout ; vers le haut, un losange
  const y = top + 0.004;
  const arrows = [0, Math.PI].flatMap((turn) =>
    (lifts ? [0.3] : [0.42, 0.62]).map((far) =>
      turned(chevron(y, -far, INLAY, 0.3, 0.09), "y", turn),
    ),
  );
  return join(
    ...[...beams, ...planks, under, ...braces, ...corners],
    ...[...tapes, ...arrows],
  );
}

/** Quatre mâts, leur chapeau, et la corde qui passe sur chacun */
function masts(
  { steel, beam, iron, trim, cream }: Palette,
  up: number,
  above: number,
): Form {
  const [low, high] = [Math.min(0, up), Math.max(0, up) + above];
  const one = (x: number, z: number) => {
    const [mx, mz] = [x * MAST, z * MAST];
    const half = 0.045;
    return join(
      box(
        ...([
          [mx - half, mx + half],
          [low, high],
        ] as const),
        [mz - half, mz + half],
        ...([beam, ["-y"]] as const),
      ),
      box(
        ...([
          [mx - 0.065, mx + 0.065],
          [high - 0.05, high + 0.03],
        ] as const),
        [mz - 0.065, mz + 0.065],
        trim,
      ),
      tube(
        {
          ...{ axis: "y", radius: 0.014, along: [low, high - 0.05], sides: 3 },
          ...{ at: [mx - x * 0.075, mz], caps: "none" },
        },
        steel ? iron : cream,
      ),
    );
  };
  return join(one(-1, -1), one(1, -1), one(-1, 1), one(1, 1));
}

/** Deux rails sur leurs traverses, d'un butoir à l'autre ; `far` : à plat, puis de combien ça monte (m) */
function rails(palette: Palette, far: number, climb: number): Form {
  const { steel, beam, iron, edge, trim, dark, boards } = palette;
  const angle = Math.atan2(climb, far);
  const long = Math.hypot(far, climb);
  const [from, to] = [-long - HALF - 0.08, HALF + 0.08];
  const track = [-RAIL, RAIL].map((x) =>
    box([x - 0.035, x + 0.035], [0.012, 0.055], [from, to], edge, ["-y"]),
  );
  const count = Math.max(2, Math.min(24, Math.round((to - from) / 0.9)));
  const ties = Array.from({ length: count }, (_, k) => {
    const z = from + 0.2 + (k * (to - from - 0.4)) / (count - 1);
    const reach = RAIL + 0.16;
    return box(
      ...([
        [-reach, reach],
        [0, 0.026],
      ] as const),
      [z - 0.07, z + 0.07],
      ...([steel ? iron : beam, ["-y"]] as const),
    );
  });
  const stops = [from - 0.1, to].flatMap((z, k) => [
    box(
      ...([
        [-RAIL - 0.14, RAIL + 0.14],
        [0, 0.15],
      ] as const),
      ...([[z, z + 0.1], boards[k]!, ["-y"]] as const),
    ),
    ...[-RAIL, RAIL].map((x) =>
      steel
        ? hazard(
            ...(["+y", 0.153, [x - 0.14, x + 0.14]] as const),
            ...([[z + 0.01, z + 0.09], [trim, dark], 3] as const),
          )
        : box(
            ...([
              [x - 0.05, x + 0.05],
              [0, 0.158],
            ] as const),
            ...([[z - 0.008, z + 0.108], trim, ["-y"]] as const),
          ),
    ),
  ]);
  return turned(join(...track, ...ties, ...stops), "x", angle);
}

/** Un tube allumé en permanence */
const NEON = beacon("#dff4ff", 0.95);
/** De haut d'une cabine d'ascenseur à son plafond (m) */
const CABIN = 2.42;

/** Une cabine d'ascenseur : son plafond et ses deux néons glissent le long des mâts */
function cabin({ iron, edge, cream }: Palette): Form {
  const half = 0.97;
  const rim = 0.12;
  const bars = [-1, 1].flatMap((s) => {
    const span = [s * (half - rim), s * half].sort((a, b) => a - b);
    const side = [span[0]!, span[1]!] as const;
    const high = [CABIN, CABIN + 0.1] as const;
    return [
      box(side, high, [-half, half], edge),
      box([rim - half, half - rim], high, side, edge, ["-x", "+x"]),
      // (le néon, sous le plafond)
      box(
        ...([
          [s * 0.45 - 0.07, s * 0.45 + 0.07],
          [CABIN + 0.012, CABIN + 0.05],
        ] as const),
        ...([[-0.62, 0.62], NEON, ["+y"]] as const),
      ),
      // Les glissières, contre les mâts
      ...[-1, 1].map((z) =>
        box(
          [s * MAST - 0.075, s * MAST + 0.075],
          [CABIN - 0.16, CABIN + 0.02],
          [z * MAST - 0.075, z * MAST + 0.075],
          iron,
        ),
      ),
    ];
  });
  const lid = box(
    ...([
      [rim - half, half - rim],
      [CABIN + 0.05, CABIN + 0.09],
      [rim - half, half - rim],
    ] as const),
    ...([cream, ["-x", "+x", "-z", "+z"]] as const),
  );
  return join(...bars, lid);
}

/** Une nacelle de laveur de vitres : un câble à chaque coin, dans un étrier */
function cables({ iron, edge, trim }: Palette, up: number): Form {
  const corners = [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((z) => {
      const at = [x * 0.94, z * 0.94] as const;
      return [
        tube(
          {
            ...{ axis: "y", at, radius: 0.016, sides: 4, caps: "none" },
            along: [HIGH, up],
          },
          iron,
        ),
        tube(
          {
            ...{ axis: "y", at, radius: 0.045, tip: 0.025, sides: 6 },
            ...{ along: [HIGH, HIGH + 0.3], caps: "to" },
          },
          edge,
        ),
      ];
    }),
  );
  // Un rebord de chaque côté, qu'on enjambe
  const lips = [-1, 1].map((s) =>
    box(
      ...([
        [s * 0.97 - 0.02, s * 0.97 + 0.02],
        [HIGH, HIGH + 0.09],
      ] as const),
      ...([[-0.9, 0.9], trim, ["-y"]] as const),
    ),
  );
  return join(...corners, ...lips);
}

/** Vers où elle part, à plat (rad) ; zéro si elle ne fait que monter */
export const headingOf = ({ way }: Pick<MoverSpot, "way">): number =>
  Math.hypot(way[0], way[2]) < UPRIGHT ? 0 : Math.atan2(-way[0], -way[2]);

/**
 * Une plateforme et ce qui la guide : un monte-charge entre quatre mâts (dans la tour, une
 * cabine d'ascenseur), un chariot sur ses rails, ou une nacelle au bout de ses câbles. Elle part vers -z ; son bloc, lui, reste d'équerre avec la grille.
 */
export function platform({ style, way, hung }: MoverSpot): Piece {
  const palette = paletteOf(style);
  const far = Math.hypot(way[0], way[2]);
  const lifts = far < UPRIGHT;
  const heading = headingOf({ way });
  // (son bloc ne tourne pas : seuls le plateau d'un quart de tour, et ses rails, le font)
  const quarter = Math.round(heading / (Math.PI / 2)) * (Math.PI / 2);
  const boxed = lifts && style === "tower";
  const guide = lifts
    ? masts(palette, way[1], boxed ? CABIN + 0.15 : ABOVE)
    : hung === undefined
      ? turned(rails(palette, far, way[1]), "y", heading)
      : join();
  const more = boxed ? [cabin(palette)] : hung ? [cables(palette, hung)] : [];
  return {
    limbs: [guide, turned(join(deck(palette, lifts), ...more), "y", quarter)],
  };
}
