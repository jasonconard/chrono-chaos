import {
  type Blueprint,
  type Flight,
  type LandKind,
  type Rect,
  STOREY,
  flightRect,
} from "./blueprint";
import { houseVolume } from "./house-list";
import { isUpper, reliefOf } from "./relief";
import { landing } from "./stairs";

/** Ce qui empêche ce relief d'être là */
export type Conflict = "hall" | "house" | "flight" | "cellar";

/** Le plus de morceaux de terrain dans une carte : read.ts refuse au-delà */
export const MOST_LAND: Readonly<Record<LandKind, number>> = {
  ...{ mound: 300, ramp: 60, pool: 40, fence: 200 },
};

/** Une salle a des fondations : une fosse plus profonde s'en écarte d'un mètre (m) */
const FOUNDATION = -0.5;

/** Ce qu'un escalier prend de sol à cet étage : ses marches ou leur trémie, et un palier */
export const stepsAt = (flight: Flight, level: number): readonly Rect[] => {
  const { level: from = 0 } = flight;
  return from === level || from === level - 1
    ? [flightRect(flight), landing(flight, from < level)]
    : [];
};

/** Une salle ou un bâtiment où le terrain n'est pas à la bonne hauteur ; nul : tout tient */
export function conflictOf(plan: Blueprint): Conflict | null {
  const relief = reliefOf(plan);
  if (relief.flat) {
    return plan.houses?.some(({ level }) => level) ? "house" : null;
  }
  const range = ({ x, z, w, d }: Rect, more = 0) =>
    relief.range(x - more, z - more, x + w + more, z + d + more);
  /** Le sol est partout à cette hauteur */
  const even = (rect: Rect, y: number) => range(rect).every((v) => v === y);
  /** Elle repose au sol, sur un plateau d'un étage, ou au-dessus de tout */
  const rests = (rect: Rect, level: number): boolean =>
    even(rect, level === 0 ? 0 : STOREY) ||
    (level > 0 && range(rect)[1] <= (level - 1) * STOREY);
  for (const { level = 0, ...hall } of plan.halls) {
    if (level < 0) {
      if (range(hall, 1)[0] < 0) {
        return "cellar";
      }
    } else if (
      !rests(hall, level) ||
      (level === 0 && range(hall, 1)[0] < FOUNDATION)
    ) {
      return "hall";
    }
  }
  for (const { level, ...house } of (plan.houses ?? []).map(houseVolume)) {
    if (level > 1 || !even(house, level * STOREY)) {
      return "house";
    }
  }
  const steps = (plan.flights ?? []).flatMap((flight) => stepsAt(flight, 0));
  return steps.every((rect) => even(rect, 0)) ? null : "flight";
}

/** Pareil pour un changement : un escalier ne perd pas non plus le plateau où il mène */
export function clashOf(before: Blueprint, after: Blueprint): Conflict | null {
  const clash = conflictOf(after);
  const { flights = [] } = after;
  if (clash || flights.length === 0) {
    return clash;
  }
  const [old, now] = [reliefOf(before), reliefOf(after)];
  let lost = false;
  for (const { x, z, w, d } of flights.flatMap((one) => stepsAt(one, 1))) {
    for (let k = 0; k < w * d; k++) {
      const [i, j] = [x + (k % w), z + Math.floor(k / w)];
      lost ||= isUpper(old, i, j) && !isUpper(now, i, j);
    }
  }
  return lost ? "flight" : null;
}
