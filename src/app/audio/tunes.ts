import type { MapId } from "../sim/maps";

/** Où l'on entend de la musique : les menus, ou une carte */
export type Place = "menus" | MapId;

/**
 * Les morceaux, faits avec Suno puis coupés en boucle (docs/sons.md). `length` : leur durée (s).
 * Les choix des joueurs sont gardés sous ces `id` : ne pas les changer.
 */
export const TUNES = [
  { id: "neon", title: "Chrono Chaos", home: "menus", length: 120.7 },
  { id: "cowboy", title: "Cow-boy", home: "town", length: 128.4 },
  { id: "gothique", title: "Gothique", home: "castle", length: 125.2 },
  { id: "kurosaki", title: "Kurosaki", home: "tower", length: 125.1 },
  { id: "bourbon", title: "Bourbon", home: "alley", length: 120 },
  { id: "mirage", title: "Mirage", home: "planet", length: 132.8 },
  { id: "sepulcre", title: "Sépulcre", home: "manor", length: 142 },
  { id: "karaoke", title: "Karaoké", home: "karaoke", length: 104.4 },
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
