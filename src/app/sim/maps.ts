import { createRng } from "./rng";

/** Les cartes des parties. Leurs blocs sont dans arenas.ts, trop lourds pour le menu. */
// (`crowd` : combien s'y battent à la fois ; `packed` : au plus, un par point de départ)
export const MAPS = {
  town: {
    name: "Trou-les-Mouches",
    era: "Ville de western",
    about: "Une grande rue, neuf bâtiments et des balcons.",
    ...{ crowd: 8, packed: 10 },
  },
  castle: {
    name: "Froidecuisse",
    era: "Château médiéval",
    about: "Remparts, cachots, et un lustre mal accroché.",
    ...{ crowd: 8, packed: 10 },
  },
  tower: {
    name: "Tour Kurosaki",
    era: "Bureaux des années 90",
    about: "Trois étages en plein ciel. Attention aux fenêtres.",
    ...{ crowd: 10, packed: 12 },
  },
  alley: {
    name: "Bourbon Alley",
    era: "Quartier des années 30",
    about: "Une banque, un hôtel miteux, et un bar qui n’existe pas.",
    ...{ crowd: 10, packed: 12 },
  },
  planet: {
    name: "Planète K",
    era: "Planète lointaine",
    about: "Un vaisseau tombé, un bunker, et une tempête qui revient.",
    ...{ crowd: 10, packed: 12 },
  },
  manor: {
    name: "Villa Sépulcre",
    era: "Manoir des années 1960",
    about: "Un grand hall, un fusil au mur, et des bruits à la cave.",
    ...{ crowd: 10, packed: 12 },
  },
  karaoke: {
    name: "Karaoké-chō",
    era: "Tokyo, la nuit",
    about: "Une avenue, quatre immeubles, et des toits à enjamber.",
    ...{ crowd: 10, packed: 12 },
  },
} as const;

export type MapId = keyof typeof MAPS;

/** En chantier : on y joue si les réglages Debug sont ouverts, sinon rien n'en parle */
export const DRAFTS: readonly MapId[] = [];

const ALL = Object.keys(MAPS) as MapId[];
/** Les cartes terminées */
export const MAP_IDS = ALL.filter((id) => !DRAFTS.includes(id));

/** Celles où la horde a ses entrées (Room.hordes) */
export const HORDE_MAPS: readonly MapId[] = ["manor", "karaoke"];

export const knownMap = (value: unknown): MapId | null =>
  ALL.find((id) => id === value) ?? null;

/** Les bots qu'on peut y ajouter ; au hasard, ce que toutes acceptent */
export const mostBots = (map: MapId | null): number =>
  (map ? MAPS[map].crowd : 8) - 1;

/** Au casque, en solo : une carte pleine, chacun son point de départ */
export const packedBots = (map: MapId | null): number =>
  (map ? MAPS[map].packed : 10) - 1;

/** Au hasard, mais pareil sur tous les appareils pour une même graine */
export const drawMap = (seed: number): MapId =>
  MAP_IDS[Math.floor(createRng(seed + 7)() * MAP_IDS.length)]!;
