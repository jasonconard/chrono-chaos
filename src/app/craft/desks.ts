import type { Thing } from "./blueprint";
import { objectOf } from "./objects";
import { spin } from "./thing-box";

export const DESK = "tower/bureau-poste";
/** Derrière le clavier du bureau, qui fait partie de son modèle (m, dans son repère) */
const BEHIND = [0.2, -0.17] as const;
/** À gauche du clavier */
const ASIDE = [-0.25, 0.14] as const;
/** Au coin de devant, loin de la souris */
const CORNER = [-0.6, 0.31] as const;
const round = (v: number): number => Math.round(v * 1000) / 1000;

function onDesk(
  { x, z, y = 0, level = 0, turn = 0, piece: desk }: Thing,
  piece: string,
  [dx, dz]: readonly [number, number],
): Thing {
  const [ax, az] = spin(dx, dz, turn);
  return {
    ...{ piece: `tower/${piece}`, x: round(x + ax), z: round(z + az) },
    y: round(y + objectOf(desk)!.table!),
    ...(level ? { level } : {}),
    ...(turn ? { turn } : {}),
  };
}

/** Un bureau de 1990 a son ordinateur ; les autres meubles restent comme ils sont */
export const computerOn = (desk: Thing, crashed = false): Thing[] =>
  desk.piece === DESK
    ? [onDesk(desk, crashed ? "ordinateur-panne" : "ordinateur", BEHIND)]
    : [];
export const phoneOn = (desk: Thing): Thing[] =>
  desk.piece === DESK ? [onDesk(desk, "telephone", ASIDE)] : [];
/** De quoi casser */
export const mugOn = (desk: Thing): Thing[] =>
  desk.piece === DESK ? [onDesk(desk, "mug", CORNER)] : [];
