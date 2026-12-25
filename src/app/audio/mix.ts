import { DEFAULTS, Settings } from "../game/settings";

export type Loudness = Pick<
  Settings,
  "volume" | "effects" | "cries" | "ambience" | "music"
>;

/** Des réglages (0 à 100) aux gains. Ceux d'origine donnent l'équilibre choisi. */
export const mix = ({ volume, effects, cries, ambience, music }: Loudness) => ({
  master: (0.55 * volume) / DEFAULTS.volume,
  effects: effects / DEFAULTS.effects,
  cries: cries / DEFAULTS.cries,
  ambience: ambience / DEFAULTS.ambience,
  // (en fond : sous les sons des menus)
  music: (0.5 * music) / DEFAULTS.music,
});

/** Ce qu'il reste d'un bruit à cette distance ; à sa portée, la moitié (m) */
export const fade = (far: number, reach = 7): number =>
  1 / (1 + (far / reach) ** 2);
