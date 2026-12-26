import type { Rect, Side } from "../blueprint";
import { houseOf } from "../house-list";
import type { Stamp } from "../stamp";
import { FULL } from "../model";
import { type Home, homeIn } from "./homes";
import { type Sketch, facing } from "./sketch";
import { weightOf } from "./weight";

/** Un alignement de maisons, leur façade sur une même ligne */
export interface Row {
  /** Vers où elles regardent */
  readonly side: Side;
  /** La ligne des façades, et les bouts de l'alignement (cases) */
  readonly line: number;
  readonly from: number;
  readonly to: number;
  /** La place derrière la ligne */
  readonly deep: number;
  readonly homes: readonly Home[];
  /** Ce qui passe avant : des maisons déjà bâties, ou des bâtiments de la ville */
  readonly first?: readonly (Stamp | string)[];
  /** Entre deux maisons : une ruelle */
  readonly gap?: readonly [least: number, most: number];
}

/** Le rectangle d'une maison de cette façade, à cet endroit de l'alignement */
function rectAt(
  { side, line }: Row,
  at: number,
  [w, d]: readonly [number, number],
  back: number,
): Rect {
  switch (side) {
    case "s":
      return { x: at, z: line - back - d, w, d };
    case "n":
      return { x: at, z: line + back, w, d };
    case "e":
      return { x: line - back - d, z: at, w: d, d: w };
    case "w":
      return { x: line + back, z: at, w: d, d: w };
  }
}

/** Façade et profondeur, de ce côté-ci */
const sizeOf = (one: Stamp | string): readonly [number, number] => {
  if (typeof one !== "string") {
    return [one.w, one.d];
  }
  const { w, d } = houseOf(one)!;
  return [w, d];
};

/** La grande bâtisse de cet univers, si elle en a une et qu'elle tient là */
export function gateIn(
  { dice, skin }: Sketch,
  w: number,
  d: number,
): readonly Stamp[] {
  const one = skin.gate ? homeIn(dice, [skin.gate], w, d) : null;
  return one ? [one] : [];
}

/** Ce que cet univers montre toujours, une sorte par rangée ; rien ailleurs */
export function mustIn(
  { dice, skin }: Sketch,
  k: number,
  w: number,
  d: number,
): readonly Stamp[] {
  const home = skin.must?.[k];
  const one = home ? homeIn(dice, [home], w, d) : null;
  return one ? [one] : [];
}

/** Les murs seuls, au plus : il reste de quoi meubler (triangles) */
const FULLEST = 0.5 * FULL;
const weigh = (lots: readonly (Stamp | string)[]): number =>
  weightOf({
    halls: lots.flatMap((one) => (typeof one === "string" ? [] : one.halls)),
  });

/** Remplit l'alignement ; rend les places occupées, dans l'ordre */
export function layRow(sketch: Sketch, row: Row): readonly Rect[] {
  const { dice } = sketch;
  const { side, from, to, deep, homes, first = [], gap = [2, 4] } = row;
  const lots = first.filter(
    (one) => typeof one !== "string" || sketch.skin.known,
  );
  const gaps: number[] = [];
  const used = () =>
    lots.reduce((sum, one) => sum + sizeOf(one)[0], 0) +
    gaps.reduce((sum, one) => sum + one, 0);
  lots.slice(1).forEach(() => gaps.push(dice.int(...gap)));
  while (used() > to - from && lots.length > 0) {
    lots.pop();
    gaps.pop();
  }
  for (;;) {
    const next = lots.length > 0 ? dice.int(...gap) : 0;
    const home =
      sketch.weight + weigh(lots) < FULLEST
        ? homeIn(dice, homes, to - from - used() - next, deep)
        : null;
    if (!home) {
      break;
    }
    lots.push(home);
    if (lots.length > 1) {
      gaps.push(next);
    }
  }
  // Le reste se partage aux deux bouts et entre les maisons
  const order = dice.shuffled(lots);
  let spare = to - from - used();
  let at = from + dice.int(0, Math.ceil(spare / 2));
  spare -= at - from;
  const placed: Rect[] = [];
  order.forEach((one, k) => {
    const back = Math.min(dice.int(0, 1), deep - sizeOf(one)[1]);
    const rect = rectAt(row, at, sizeOf(one), Math.max(0, back));
    if (sketch.clear(rect, 1)) {
      if (typeof one === "string") {
        sketch.house(one, side, rect.x, rect.z);
      } else {
        sketch.stamp(facing(one, side), rect.x, rect.z);
      }
      placed.push(rect);
    }
    const extra = k < order.length - 1 ? dice.int(0, Math.max(0, spare)) : 0;
    spare -= extra;
    at += sizeOf(one)[0] + (gaps[k] ?? 0) + extra;
  });
  return placed;
}
