import type { Room } from "../sim/room";
import type { Style, WorksSpec } from "../sim/works";
import type { Blueprint } from "./blueprint";
import { shiftOf } from "./build-room";
import type { Lattice } from "./lattice";
import { surprisesOf } from "./surprises";
import { styleOf, worksOf } from "./works";

/** Tout ce qui marche dans une carte, à sa place dans l'arène : de quoi le dessiner */
export interface Fixtures extends Pick<Room, "turret" | "chandelier" | "trap"> {
  readonly works: WorksSpec;
  readonly style: Style;
}

/** Ceux d'une arène déjà construite ; rien si elle n'en a aucun */
export function fixturesIn({
  room: { works, turret, chandelier, trap },
  plan,
}: {
  readonly room: Room;
  readonly plan: Blueprint;
}): Fixtures | undefined {
  return works && { works, style: styleOf(plan), turret, chandelier, trap };
}

/** Ceux d'un plan, comme `buildRoom` les pose ; rien s'il n'en a aucun */
export function fixturesOf(
  plan: Blueprint,
  lattice: Lattice,
): Fixtures | undefined {
  const works = worksOf(plan, lattice);
  if (!works) {
    return undefined;
  }
  // (l'arme qui déclenche le plafond piégé ne se voit pas)
  const { turret, chandelier, trap } = surprisesOf(
    plan,
    lattice,
    shiftOf(lattice),
    [],
  );
  return { works, style: styleOf(plan), turret, chandelier, trap };
}
