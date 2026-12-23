import { DEFAULTS, Settings } from "../game/settings";

export type Loudness = Pick<
  Settings,
  "volume" | "effects" | "cries" | "ambience"
>;

/** Des réglages (0 à 100) aux gains. Ceux d'origine donnent l'équilibre choisi. */
export const mix = ({ volume, effects, cries, ambience }: Loudness) => ({
  master: (0.55 * volume) / DEFAULTS.volume,
  effects: effects / DEFAULTS.effects,
  cries: cries / DEFAULTS.cries,
  ambience: ambience / DEFAULTS.ambience,
});
