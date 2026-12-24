import { createRng } from "./rng";

/** Les cartes des parties. Leurs blocs sont dans arenas.ts, trop lourds pour le menu. */
export const MAPS = {
  town: {
    name: "Trou-les-Mouches",
    era: "Ville de western",
    about: "Une grande rue, neuf bâtiments et des balcons.",
  },
  castle: {
    name: "Froidecuisse",
    era: "Château médiéval",
    about: "Remparts, cachots, et un lustre mal accroché.",
  },
  tower: {
    name: "Tour Kurosaki",
    era: "Bureaux des années 90",
    about: "Trois étages en plein ciel. Attention aux fenêtres.",
  },
  alley: {
    name: "Bourbon Alley",
    era: "Quartier des années 30",
    about: "Une banque, un hôtel miteux, et un bar qui n’existe pas.",
  },
} as const;

export type MapId = keyof typeof MAPS;

export const MAP_IDS = Object.keys(MAPS) as MapId[];

export const knownMap = (value: unknown): MapId | null =>
  MAP_IDS.find((id) => id === value) ?? null;

/** Au hasard, mais pareil sur tous les appareils pour une même graine */
export const drawMap = (seed: number): MapId =>
  MAP_IDS[Math.floor(createRng(seed + 7)() * MAP_IDS.length)]!;
