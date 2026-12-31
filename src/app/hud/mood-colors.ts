import type { Mood } from "../sim/guard";

/** Tranquille, intrigué, en recherche, en alerte : les mêmes partout */
export const MOOD_COLORS: Readonly<Record<Mood, string>> = {
  ...{ calm: "#ffe58a", curious: "#ffd42a" },
  ...{ search: "#ff9d3a", alert: "#ff5a48" },
};
