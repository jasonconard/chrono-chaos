import { type Blueprint, ERAS, type Rect } from "./blueprint";
import { clashOf, stepsAt } from "./conflicts";
import { houseRect } from "./house-list";
import { packed, unpacked } from "./mask";
import type { Spot } from "./pick";
import { type Cells, razedMounds, razedPools, razedRamps } from "./raze";
import { RIM, type Shape, isUpper, reliefOf } from "./relief";
import { reshape } from "./reshape";

/** Les trois tailles du pinceau (m) */
export type Radius = 1 | 2 | 3;
type Change = Partial<Omit<Shape, "ground">>;

/** La plus grande valeur de chaque masque */
const MOST = { soft: 1, paint: ERAS.length, grass: 1 } as const;
/** Jusqu'où une pente s'écarte de ce qui est bâti avant d'y renoncer (cases) */
const AWAY = 6;

/** Les cases dont le milieu est sous le pinceau, sauf à moins de `rim` cases du bord */
function swept(
  { x, z, w, d }: Rect,
  from: Spot,
  to: Spot,
  radius: Radius,
  rim: number,
): Cells {
  const cells = new Uint8Array(w * d);
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const long = dx * dx + dz * dz || 1;
  const span = (a: number, b: number, low: number, size: number) => [
    Math.max(rim, Math.floor(Math.min(a, b) - radius - low)),
    Math.min(size - rim, Math.ceil(Math.max(a, b) + radius - low)),
  ];
  const [i0, i1] = span(from.x, to.x, x, w);
  const [j0, j1] = span(from.z, to.z, z, d);
  for (let j = j0!; j < j1!; j++) {
    for (let i = i0!; i < i1!; i++) {
      const [px, pz] = [x + i + 0.5 - from.x, z + j + 0.5 - from.z];
      const t = Math.min(1, Math.max(0, (px * dx + pz * dz) / long));
      if (Math.hypot(px - t * dx, pz - t * dz) <= radius + 1e-6) {
        cells[j * w + i] = 1;
      }
    }
  }
  return cells;
}

/** Sans les cases de ces rectangles, ni celles à moins de `more` cases d'eux */
const beside = (
  cells: Cells,
  { x, z, w }: Rect,
  rects: readonly Rect[],
  more = 0,
): Cells =>
  cells.map((on, at) => {
    const [i, j] = [x + (at % w), z + Math.floor(at / w)];
    const near = (one: Rect) =>
      i >= one.x - more &&
      j >= one.z - more &&
      i < one.x + one.w + more &&
      j < one.z + one.d + more;
    return on && !rects.some(near) ? 1 : 0;
  });

/** Ce qui repose sur le sol : salles, bâtiments, escaliers et leurs paliers */
function groundworks(plan: Blueprint): readonly Rect[] {
  const { halls, houses = [], flights = [] } = plan;
  const relief = reliefOf(plan);
  const raised = ({ x, z }: Rect) => isUpper(relief, x, z);
  return [
    ...halls.filter((hall) => {
      const { level = 0 } = hall;
      return level === 0 || (level === 1 && raised(hall));
    }),
    ...houses.map(houseRect),
    ...flights.flatMap((one) => [
      ...stepsAt(one, 0),
      ...stepsAt(one, 1).filter(raised),
    ]),
  ];
}

/**
 * Change le terrain sous ces cases, sauf là où une salle, un bâtiment, un escalier ou une
 * cave ne tiendrait plus : on s'en écarte d'une case, puis de deux… Jamais refusé en bloc.
 */
function careful(
  plan: Blueprint,
  cells: Cells,
  change: (cells: Cells) => Change,
): Blueprint {
  const ground = plan.ground!;
  const { halls, houses = [], flights = [] } = plan;
  const built = [
    ...halls,
    ...houses.map(houseRect),
    ...flights.flatMap((one) => [...stepsAt(one, 0), ...stepsAt(one, 1)]),
  ];
  let left =
    built.length > 0 ? beside(cells, ground, groundworks(plan)) : cells;
  for (let away = 0; away <= AWAY; away++) {
    const shape = change(left);
    const parts = Object.keys(shape) as (keyof Change)[];
    if (parts.every((part) => shape[part] === plan[part])) {
      return plan;
    }
    if (!clashOf(plan, { ...plan, ...shape })) {
      return reshape(plan, shape);
    }
    left = beside(cells, ground, built, away);
  }
  return plan;
}

/** Ce masque avec cette valeur sous ces cases ; plus rien : il ne s'écrit pas */
function stamped(
  text: string | undefined,
  cells: Cells,
  value: number,
  most: number,
): string | undefined {
  const mask = unpacked(text, cells.length, most);
  cells.forEach((on, at) => {
    if (on) {
      mask[at] = value;
    }
  });
  return mask.some((one) => one > 0) ? packed(mask) : undefined;
}

/**
 * Le pinceau, passé de `from` à `to` (m) : pentes, sol peint ou herbes ; 0 efface. Une
 * pente ne passe pas sous ce qui est bâti, et objets et points suivent le sol. La même
 * carte si rien ne change : à appeler à chaque mouvement du doigt.
 */
export function brushed(
  plan: Blueprint,
  what: "soft" | "paint" | "grass",
  from: Spot,
  to: Spot,
  radius: Radius,
  value: number,
): Blueprint {
  const { ground } = plan;
  if (!ground) {
    return plan;
  }
  const most = MOST[what];
  const set = Math.min(most, Math.max(0, Math.round(value)));
  const write = (cells: Cells) => stamped(plan[what], cells, set, most);
  if (what === "soft") {
    const cells = swept(ground, from, to, radius, RIM);
    return careful(plan, cells, (some) => ({ soft: write(some) }));
  }
  const text = write(swept(ground, from, to, radius, 0));
  return text === plan[what] ? plan : { ...plan, [what]: text };
}

/** Une liste vide ne s'écrit pas ; la même liste reste la même */
const listed = <T>(
  list: readonly T[],
  old: readonly T[] | undefined,
): readonly T[] | undefined =>
  list.length > 0 || list === old ? list : undefined;

/**
 * Remet le sol à zéro sous le pinceau : plateaux et fosses effacés, pentes aussi, bassins
 * coupés, et une rampe s'en va dès qu'on la touche. Peinture et herbes restent.
 */
export function flattened(
  plan: Blueprint,
  from: Spot,
  to: Spot,
  radius: Radius,
): Blueprint {
  const { ground, soft, mounds = [], ramps = [], pools = [] } = plan;
  if (!ground) {
    return plan;
  }
  const cells = swept(ground, from, to, radius, RIM);
  return careful(plan, cells, (hits) => {
    const left = razedMounds(ground, mounds, hits);
    return {
      mounds: listed(left, plan.mounds),
      ramps: listed(razedRamps(ground, ramps, hits, mounds, left), plan.ramps),
      pools: listed(
        razedPools(ground, { mounds, ramps, pools }, hits),
        plan.pools,
      ),
      soft: soft && stamped(soft, hits, 0, 1),
    };
  });
}
