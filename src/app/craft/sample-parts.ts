import type { Cut, Joint, Thing } from "./blueprint";

/** Où poser un objet d'une carte d'essai ; ce qui manque à la fin vaut zéro */
type Spot = readonly [
  x: number,
  z: number,
  y?: number,
  turn?: number,
  level?: number,
];

/** Le même objet, à plusieurs endroits */
export const many = (piece: string, ...spots: readonly Spot[]): Thing[] =>
  spots.map(([x, z, y = 0, turn = 0, level = 0]) => ({
    ...{ piece, x, z },
    ...(y ? { y } : {}),
    ...(turn ? { turn } : {}),
    ...(level ? { level } : {}),
  }));

/** La même ouverture, à plusieurs endroits d'un mur */
export const cuts = (kind: Joint, ...at: readonly number[]): Cut[] =>
  at.map((one) => ({ at: one, kind }));
