import { createRng } from "./rng";

/** Les cartes des parties. Leurs blocs sont dans arenas.ts, trop lourds pour le menu. */
// (`crowd` : combien peuvent s'y battre à la fois)
export const MAPS = {
  town: {
    name: "Trou-les-Mouches",
    era: "Ville de western",
    about: "Une grande rue, neuf bâtiments et des balcons.",
    crowd: 8,
  },
  castle: {
    name: "Froidecuisse",
    era: "Château médiéval",
    about: "Remparts, cachots, et un lustre mal accroché.",
    crowd: 8,
  },
  tower: {
    name: "Tour Kurosaki",
    era: "Bureaux des années 90",
    about: "Trois étages en plein ciel. Attention aux fenêtres.",
    crowd: 10,
  },
  alley: {
    name: "Bourbon Alley",
    era: "Quartier des années 30",
    about: "Une banque, un hôtel miteux, et un bar qui n’existe pas.",
    crowd: 10,
  },
  planet: {
    name: "Planète K",
    era: "Planète lointaine",
    about: "Un vaisseau tombé, un bunker, et une tempête qui revient.",
    crowd: 10,
  },
  manor: {
    name: "Villa Sépulcre",
    era: "Manoir des années 1960",
    about: "Un grand hall, un fusil au mur, et des bruits à la cave.",
    crowd: 10,
  },
  karaoke: {
    name: "Karaoké-chō",
    era: "Tokyo, la nuit",
    about: "Une avenue, quatre immeubles, et des toits à enjamber.",
    crowd: 10,
  },
} as const;

export type MapId = keyof typeof MAPS;

/** En chantier : on y joue si les réglages Debug sont ouverts, sinon rien n'en parle */
type DraftId = "karaoke";
export const DRAFTS: readonly DraftId[] = ["karaoke"];

/** Les cartes terminées */
export type DoneId = Exclude<MapId, DraftId>;

const ALL = Object.keys(MAPS) as MapId[];
export const MAP_IDS = ALL.filter(
  (id): id is DoneId => !DRAFTS.some((draft) => draft === id),
);

/** Celles où la horde a ses entrées (Room.hordes) */
export const HORDE_MAPS: readonly MapId[] = ["manor"];

export const knownMap = (value: unknown): MapId | null =>
  ALL.find((id) => id === value) ?? null;

/** Les bots qu'on peut y ajouter ; au hasard, ce que toutes acceptent */
export const mostBots = (map: MapId | null): number =>
  (map ? MAPS[map].crowd : 8) - 1;

/** Au hasard, mais pareil sur tous les appareils pour une même graine */
export const drawMap = (seed: number): MapId =>
  MAP_IDS[Math.floor(createRng(seed + 7)() * MAP_IDS.length)]!;
