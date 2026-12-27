import type { Handicap } from "../sim/handicap";

export const HANDICAP_NAMES: Readonly<Record<Handicap, string>> = {
  ...{ boost: "Coup de pouce", light: "Léger", heavy: "Fort" },
};

/** Les crans, dans l'ordre des flèches ; nul : aucun */
const NOTCHES: readonly (Handicap | null)[] = ["boost", null, "light", "heavy"];

/** Le cran d'à côté ; après le dernier, on revient au premier */
export function turnHandicap(
  from: Handicap | null | undefined,
  by: 1 | -1,
): Handicap | null {
  const at = NOTCHES.indexOf(from ?? null) + by;
  return NOTCHES.at(at % NOTCHES.length)!;
}

export const nameOfHandicap = (one: Handicap | null | undefined): string =>
  one ? HANDICAP_NAMES[one] : "Aucun";
