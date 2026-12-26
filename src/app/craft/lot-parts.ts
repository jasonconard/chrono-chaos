import { HALF, type Thing } from "./blueprint";
import { round } from "./contents";
import { objectOf } from "./objects";
import { spun, turnTo } from "./thing-box";

/** Des meubles qui vont ensemble, posés d'un coup ; le dos au nord */
export interface Lot {
  readonly id: string;
  readonly name: string;
  /** Les cases qu'il prend */
  readonly w: number;
  readonly d: number;
  readonly things: readonly Thing[];
  /** Les habillages où « Meubler » le choisit */
  readonly suits: readonly string[];
  /** Il va dehors : il n'a pas besoin d'un mur derrière lui */
  readonly outside?: true;
  /** Il va au milieu d'une salle : ses meubles se tournent le dos entre eux */
  readonly island?: true;
}

export const at = (piece: string, x: number, z: number, turn = 0): Thing => ({
  ...{ piece, x, z },
  ...(objectOf(piece)!.up ? { y: objectOf(piece)!.up } : {}),
  ...(turn ? { turn } : {}),
});

/** Le dos contre le mur du nord, à sa hauteur */
export function back(piece: string, x: number, lift = 0): Thing {
  const { box, back: side = "n", up = 0 } = objectOf(piece)!;
  const turn = turnTo(side, "n");
  const y = round(up + lift);
  return {
    ...{ piece, x, z: round(HALF - spun(box, turn, 1)[2]) },
    ...(y ? { y } : {}),
    ...(turn ? { turn } : {}),
  };
}

const topOf = ({ piece, y = 0 }: Thing): number =>
  round(y + objectOf(piece)!.table!);

/** Posé sur ce meuble, à tant de son milieu (m) */
export const on = (
  support: Thing,
  piece: string,
  [dx, dz]: readonly [number, number] = [0, 0],
  turn = 0,
): Thing => ({
  ...{ piece, x: round(support.x + dx), z: round(support.z + dz) },
  y: topOf(support),
  ...(turn ? { turn } : {}),
});

/** De quoi casser, sur un meuble : à tant de son milieu (m) */
export const glass = (
  piece: string,
  support: Thing,
  ...spots: readonly (readonly [dx: number, dz: number])[]
): Thing[] => spots.map((spot, k) => on(support, piece, spot, k * 50));

export const make = (
  [id, name, w, d]: readonly [string, string, number, number],
  suits: readonly string[],
  things: readonly Thing[],
  fragile: readonly Thing[] = [],
): Lot => ({
  ...{ id, name, w, d, suits },
  things: [...things, ...fragile],
});
export const outside = (lot: Lot): Lot => ({ ...lot, outside: true });
export const island = (lot: Lot): Lot => ({ ...lot, island: true });
