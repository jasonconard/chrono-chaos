import { type Form, box, disc, join, tube } from "./form";
import { GLASS, type Palette } from "./palette";
import { hazard } from "./piece";

/** Le passage d'une porte de la grille, et la demi-épaisseur de son mur (m) */
export const GAP = { half: 0.825, high: 2.5, wall: 0.175 } as const;
/** Le caisson où rentre ce qui monte : son bas, et là où l'on coupe, bien caché dedans (m) */
export const CASE = { low: 2.33, cut: 2.42 } as const;
/** Une arche monte plus haut que la porte : on la ferme jusque-là (m) */
const ARCH = 2.86;

/** Le caisson, ses deux glissières, et une lampe de chaque côté du mur */
export function passage(palette: Palette): Form {
  const { steel, beam, boards, iron, edge, trim, dark, arched } = palette;
  const { half, high, wall } = GAP;
  const deep = wall + (arched ? -0.025 : 0.045);
  const sides = ([-1, 1] as const).flatMap((s) => {
    const x = [s * (half - 0.045), s * half].sort((a, b) => a - b);
    const inner = s > 0 ? "-x" : "+x";
    const front = (["-z", "+z"] as const).flatMap((toward) => {
      const out = toward === "+z" ? 1 : -1;
      const at = s * 0.6;
      return [
        // Une ferrure à chaque bout, et sa vis
        box(
          ...([
            [at - 0.05, at + 0.05],
            [CASE.low + 0.01, high + 0.012],
          ] as const),
          out > 0 ? [deep, deep + 0.012] : [-deep - 0.012, -deep],
          iron,
          [out > 0 ? "-z" : "+z"],
        ),
        disc(toward, out * (deep + 0.015), [at, 2.415], 0.018, trim, {
          sides: 5,
        }),
      ];
    });
    return [
      box([x[0]!, x[1]!], [0, CASE.low], [-0.1, 0.1], edge, [
        ...(["-y", "+y", inner === "-x" ? "+x" : "-x"] as const),
      ]),
      ...(arched ? [] : front),
    ];
  });
  const lamps = (["-z", "+z"] as const).map((toward) => {
    const out = toward === "+z" ? 1 : -1;
    const along = (from: number, to: number) =>
      out > 0 ? ([from, to] as const) : ([-to, -from] as const);
    const caps = out > 0 ? "to" : "from";
    const round = { axis: "z", at: [0, 2.415], caps } as const;
    return join(
      tube({ ...round, radius: 0.07, along: along(deep, deep + 0.02) }, trim),
      tube({ ...round, radius: 0.05, along: along(deep, deep + 0.045) }, GLASS),
      ...(steel
        ? [-1, 1].map((s) =>
            hazard(
              ...([toward, out * (deep + 0.004)] as const),
              s > 0 ? [0.12, 0.52] : [-0.52, -0.12],
              ...([[2.36, 2.47], [trim, dark], 4] as const),
            ),
          )
        : []),
    );
  });
  return join(
    box([-half - 0.02, half + 0.02], [CASE.low, high], [-deep, deep], beam),
    // (caché dans le mur d'une porte ; il ne se voit que dans une arche)
    box([-half, half], [high, ARCH], [-0.12, 0.12], boards[1], ["-y", "+y"]),
    ...sides,
    ...lamps,
  );
}
