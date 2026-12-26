import { HALF, MERLON, PARAPET } from "./blueprint";
import type { KitPart } from "./kit";
import { Mold } from "./mold";

/** Une dalle coiffe la pierre, et en déborde un peu (m) */
const COPING = { thick: 0.07, proud: 0.03 } as const;

/**
 * Les pleins d'un bord de `long` mètres, d'un coin à l'autre : un à chaque bout, puis un
 * mètre sur deux, pareils dans les deux sens.
 */
export const isMerlon = (at: number, long: number): boolean =>
  Math.min(at, long - 1 - at) % 2 === 0;

/** Du bord d'un coin au suivant : le mètre moins ce que prennent les deux coins */
function middle(high: number): readonly KitPart[] {
  const mold = new Mold();
  const [from, to] = [HALF, 1 - HALF];
  const { thick, proud } = COPING;
  mold.box("siding", [from, 0, -HALF], [to, high - thick, HALF], "tbew");
  mold.box(
    ...(["corner", [from + proud, high - thick, -HALF - proud]] as const),
    ...([[to - proud, high, HALF + proud], "ew"] as const),
  );
  return mold.done();
}

/** Un coin de la grille : aussi haut que le plus haut des bords qu'il joint */
function corner(high: number): readonly KitPart[] {
  const mold = new Mold();
  const { thick, proud } = COPING;
  const wide = HALF + proud;
  mold.box("siding", [-HALF, 0, -HALF], [HALF, high - thick, HALF], "tb");
  mold.box("corner", [-wide, high - thick, -wide], [wide, high, wide]);
  return mold.done();
}

const PIECES: Readonly<Record<string, () => readonly KitPart[]>> = {
  creneau: () => middle(PARAPET),
  merlon: () => middle(MERLON),
  "creneau-angle": () => corner(PARAPET),
  "merlon-angle": () => corner(MERLON),
};
const known = new Map<string, readonly KitPart[]>();

/** Des créneaux de pierre, dans les matières de la façade ; rien n'est dans un kit */
export function battlementParts(name: string): readonly KitPart[] | undefined {
  const make = PIECES[name];
  if (!make) {
    return undefined;
  }
  let parts = known.get(name);
  if (!parts) {
    known.set(name, (parts = make()));
  }
  return parts;
}
