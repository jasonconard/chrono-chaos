import {
  type Blueprint,
  HALF,
  type Hall,
  type Side,
  type Sign,
  type Thing,
} from "./blueprint";
import { moved, round } from "./contents";
import { ALLEY_LOTS } from "./lots-alley";
import { objectOf } from "./objects";
import { KITS } from "./sheets";
import { type Stamp, turned } from "./stamp";
import { turnTo } from "./thing-box";

type Four = readonly [x: number, z: number, w: number, d: number];
/** Une salle de Bourbon Alley */
export const room = (
  [x, z, w, d]: Four,
  dress: string,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: `alley/${dress}`, ...more });

export const thing = (
  piece: string,
  x: number,
  z: number,
  more: Partial<Thing> = {},
): Thing => ({ piece: `alley/${piece}`, x, z, ...more });

const levelled = (level: number) => (level ? { level } : {});

/**
 * Le dos au mur de ce côté-là, à sa hauteur : `line` est la ligne du mur, `at` sa place le
 * long. Vaut pour ce qui s'accroche et pour ce qui s'adosse.
 */
export function leant(
  piece: string,
  side: Side,
  line: number,
  at: number,
  level = 0,
): Thing {
  const { box, back = "n", up = 0 } = objectOf(`alley/${piece}`)!;
  // (de son dos à son milieu)
  const deep = { n: -box[2], s: box[5], w: -box[0], e: box[3] }[back];
  const first = side === "n" || side === "w";
  const near = round(first ? line + HALF + deep : line - HALF - deep);
  const [x, z] = side === "n" || side === "s" ? [at, near] : [near, at];
  const turn = turnTo(back, side);
  return thing(piece, x, z, {
    ...{ ...(up ? { y: up } : {}), ...levelled(level) },
    ...(turn ? { turn } : {}),
  });
}

/** Ce qui pend au plafond de cet étage */
export const pendant = (
  piece: string,
  x: number,
  z: number,
  level = 0,
): Thing => thing(piece, x, z, { y: 3.4, ...levelled(level) });

/** Une enseigne à ses proportions, sur le mur de cette ligne, tournée vers là */
export function board(
  image: string,
  to: Side,
  line: number,
  [at, y, wide]: readonly [at: number, y: number, wide: number],
  level = 0,
): Sign {
  const [, , w, h] = KITS["alley"]!.signs[image]!;
  const near = round(line + (to === "s" || to === "e" ? 0.21 : -0.21));
  const [x, z] = to === "s" || to === "n" ? [at, near] : [near, at];
  return {
    ...{ image: `alley/${image}`, x, z, y, to, wide },
    ...{ high: round((wide * h) / w), ...levelled(level) },
  };
}

/** Les meubles d'un ensemble, son coin nord-ouest là, après des quarts de tour */
export function lot(
  id: string,
  x: number,
  z: number,
  quarters = 0,
  level = 0,
): readonly Thing[] {
  const { w, d, things } = ALLEY_LOTS.find((one) => one.id === `alley/${id}`)!;
  let one: Stamp = { ...{ w, d, things }, halls: [], spawns: [], arms: [] };
  for (let k = 0; k < quarters; k++) {
    one = turned(one);
  }
  return moved(one, (i, j) => [i + x, j + z], level).things!;
}

export const stamp = (
  [w, d]: readonly [number, number],
  halls: readonly Hall[],
  things: readonly Thing[] = [],
  more: Partial<
    Pick<Blueprint, "flights" | "gadgets" | "wires" | "signs">
  > = {},
): Stamp => ({ ...{ w, d, halls, things, spawns: [], arms: [] }, ...more });
