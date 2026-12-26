import {
  type Blueprint,
  type Hall,
  type Part,
  SIDES,
  type Side,
  type Top,
  type Wall,
  isOpening,
} from "./blueprint";
import { ownerOf, parted } from "./carried";
import { NEAR, bearerOf, round, storey } from "./contents";
import { topOf } from "./dresses";
import { isHung, isLeaf } from "./gadget-kinds";
import { Lattice, sizeOf } from "./lattice";
import { type Outcome, fits, isTaken, settled, volumesOf } from "./stamp";

/** La plus petite salle (cases) */
export const SMALLEST = 2;

/** La salle changée, si sa nouvelle place est libre et que les escaliers tiennent */
function reshaped(
  plan: Blueprint,
  at: number,
  hall: Hall,
  signs = plan.signs,
): Outcome {
  if (!fits(plan, hall)) {
    return { refused: "outside" };
  }
  if (
    isTaken(
      volumesOf({ ...plan, halls: plan.halls.filter((_, k) => k !== at) }),
      hall,
    )
  ) {
    return { refused: "occupied" };
  }
  return settled(plan, { ...swapped(plan, at, hall), signs }, picked(at));
}

const picked = (at: number) => ({ kind: "hall", at }) as const;
const swapped = (plan: Blueprint, at: number, hall: Hall): Blueprint => ({
  ...plan,
  halls: plan.halls.map((one, k) => (k === at ? hall : one)),
});

/**
 * Tire un côté : `by` cases vers l'extérieur, ou vers l'intérieur s'il est négatif.
 * Ce qui en sort reste dehors ; rien ne bouge, sauf les enseignes de ce mur.
 */
export function resize(
  plan: Blueprint,
  at: number,
  side: Side,
  by: number,
): Outcome {
  const hall = plan.halls[at]!;
  const across = side === "w" || side === "e";
  const [axis, size] = across ? (["x", "w"] as const) : (["z", "d"] as const);
  const long = hall[size];
  const grow = Math.max(by, SMALLEST - long);
  /** Le côté tiré est celui d'où se comptent les ouvertures des deux autres */
  const first = side === "w" || side === "n";
  const pulled = (walls: Hall["walls"]): Hall["walls"] =>
    walls &&
    Object.fromEntries(
      SIDES.flatMap((one) => {
        const wall = walls[one];
        const same = (one === "w" || one === "e") === across;
        return wall === undefined
          ? []
          : [[one, same ? wall : stretched(wall, long, grow, first)]];
      }),
    );
  const before = new Lattice(plan);
  const line = hall[axis] + (first ? 0 : long);
  const signs = plan.signs?.map((sign) => {
    const level = storey(sign.level ?? 0, sign.y);
    const hung =
      (sign.to === "w" || sign.to === "e") === across &&
      Math.abs(sign[axis] - line) <= NEAR &&
      bearerOf(before, sign, level) === at;
    return hung
      ? { ...sign, [axis]: round(sign[axis] + (first ? -grow : grow)) }
      : sign;
  });
  // (ce qui est accroché à ce mur, et ce qui ferme ses portes, le suit aussi)
  const { gadgets: own = [] } = parted(plan, ownerOf(before, at)).own;
  const gadgets = plan.gadgets?.map((one) => {
    const { kind, to = "n" } = one;
    return own.includes(one) &&
      (isHung(kind) || isLeaf(kind)) &&
      (to === "w" || to === "e") === across &&
      Math.abs(one[axis] - line) <= NEAR
      ? { ...one, [axis]: round(one[axis] + (first ? -grow : grow)) }
      : one;
  });
  return reshaped(
    { ...plan, ...(gadgets ? { gadgets } : {}) },
    at,
    {
      ...hall,
      [size]: long + grow,
      [axis]: hall[axis] - (first ? grow : 0),
      walls: pulled(hall.walls),
      upper: pulled(hall.upper),
    },
    signs,
  );
}

/**
 * Un côté de `long` cases dont un bout avance de `grow` : la balustrade ou le vide qui
 * touchait ce bout le suit, et l'ouverture qui n'a plus sa place disparaît.
 */
function stretched(
  wall: Wall,
  long: number,
  grow: number,
  first: boolean,
): Wall {
  if (typeof wall === "string") {
    return wall;
  }
  const shift = first ? grow : 0;
  const end = long + grow;
  return wall.flatMap((cut) => {
    const size = sizeOf(cut);
    const [from, to] = [cut.at + shift, cut.at + size + shift];
    if (isOpening(cut.kind)) {
      return from >= 0 && to <= end ? [{ ...cut, at: from }] : [];
    }
    const low = first && cut.at === 0 ? 0 : Math.max(0, from);
    const high = !first && cut.at + size === long ? end : Math.min(end, to);
    return high > low ? [{ ...cut, at: low, long: high - low }] : [];
  });
}

/** Un étage, deux, ou un étage à ciel ouvert */
export type Height = "one" | "two" | "open";

export function setHeight(
  plan: Blueprint,
  at: number,
  height: Height,
): Outcome {
  const hall = plan.halls[at]!;
  const usual = hall.top === "open" ? undefined : hall.top;
  // (une terrasse n'a pas de toit d'elle-même : il faut le demander)
  const shut = topOf({ ...hall, top: usual }) === "open" ? "terrace" : usual;
  return reshaped(plan, at, {
    ...hall,
    tall: height === "two" ? 2 : undefined,
    top: height === "open" ? "open" : shut,
  });
}

/** Le toit ; nul : comme l'appareil veut */
export const setTop = (plan: Blueprint, at: number, top: Top | null): Outcome =>
  reshaped(plan, at, { ...plan.halls[at]!, top: top ?? undefined });

/** Un habillage tout fait, sans les finitions choisies avant */
export const setDress = (
  plan: Blueprint,
  at: number,
  dress: string,
): Outcome => ({
  plan: swapped(plan, at, { ...plan.halls[at]!, dress, finish: undefined }),
  picked: picked(at),
});

/** Une partie seulement : murs, sol, plafond ou façade (FINISHES) */
export function setFinish(
  plan: Blueprint,
  at: number,
  part: Part,
  id: string,
): Outcome {
  const hall = plan.halls[at]!;
  const finish = { ...hall.finish, [part]: id };
  return {
    plan: swapped(plan, at, { ...hall, finish }),
    picked: picked(at),
  };
}
