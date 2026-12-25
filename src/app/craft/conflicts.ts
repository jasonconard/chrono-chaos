import { type Blueprint, type Rect, STOREY, flightRect } from "./blueprint";
import { houseVolume } from "./house-list";
import { reliefOf } from "./relief";

/** Ce qui empêche ce relief d'être là */
export type Conflict = "hall" | "house" | "flight" | "cellar";

/** Une salle a des fondations : une fosse plus profonde s'en écarte d'un mètre (m) */
const FOUNDATION = -0.5;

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
  const steps = (plan.flights ?? []).filter(({ level = 0 }) => level < 1);
  return steps.every((flight) => even(flightRect(flight), 0)) ? null : "flight";
}
