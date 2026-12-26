import { type Blueprint, STOREY, type Thing } from "./blueprint";
import { shiftOf } from "./build-room";
import { type ExtraIs, extraIn, isExtra } from "./extras";
import { Lattice } from "./lattice";

/** Un figurant à sa place dans l'arène */
export type Extra = ExtraIs & {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Dans le sens de `Thing.turn`, en radians */
  readonly turn: number;
  readonly scale: number;
};

/** Ceux de cette liste, à leur place ; `shift` : de la grille à l'arène (shiftOf, build-room.ts) */
export const extrasIn = (
  things: readonly Thing[],
  [dx, dz]: readonly [number, number],
): readonly Extra[] =>
  things.flatMap((thing) => {
    const who = extraIn(thing.piece);
    const { x, z, y = 0, level = 0, turn = 0, scale = 1 } = thing;
    return who
      ? {
          ...{ ...who, x: x + dx, y: level * STOREY + y, z: z + dz },
          ...{ turn: (turn * Math.PI) / 180, scale },
        }
      : [];
  });

/** Ceux d'une carte ouverte pour y jouer */
export const extrasOf = (plan: Blueprint): readonly Extra[] =>
  plan.things?.some(isExtra)
    ? extrasIn(plan.things, shiftOf(new Lattice(plan)))
    : [];
