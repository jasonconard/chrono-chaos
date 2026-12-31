import type { MapId } from "../sim/maps";

/** Où l'on entend de la musique : les menus, ou une carte */
export type Place = "menus" | MapId;

/** Les morceaux, tous composés par tools/make-music.mjs. `length` : leur durée (s) */
export const TUNES = [
  { id: "neon", title: "Néon", home: "menus", length: 123.9 },
  { id: "cowboy", title: "Cow-boy", home: "town", length: 102.4 },
  { id: "gothique", title: "Gothique", home: "castle", length: 104.4 },
  { id: "kurosaki", title: "Kurosaki", home: "tower", length: 116.4 },
  { id: "bourbon", title: "Bourbon", home: "alley", length: 83.5 },
  { id: "mirage", title: "Mirage", home: "planet", length: 88.9 },
  { id: "sepulcre", title: "Sépulcre", home: "manor", length: 84.7 },
  { id: "karaoke", title: "Karaoké", home: "karaoke", length: 130.2 },
] as const satisfies readonly {
  id: string;
  title: string;
  home: Place;
  length: number;
}[];

export type Tune = (typeof TUNES)[number];
export type TuneId = Tune["id"];

/** Celui d'origine : chaque endroit a le sien */
export const homeTune = (place: Place): Tune =>
  TUNES.find(({ home }) => home === place)!;

export const tuneOfId = (id: TuneId): Tune =>
  TUNES.find((tune) => tune.id === id)!;

/** (les fichiers portent le nom de leur endroit d'origine) */
export const tuneFile = (id: TuneId): string => {
  const { home } = tuneOfId(id);
  return `assets/music/${home === "menus" ? "menu" : home}.mp3`;
};

/** Le suivant (1) ou le précédent (-1), en rond */
export function besideTune(id: TuneId, step: 1 | -1): TuneId {
  const at = TUNES.findIndex((tune) => tune.id === id) + step;
  return TUNES[(at + TUNES.length) % TUNES.length]!.id;
}
