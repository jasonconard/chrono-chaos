import { fillPoints } from "../craft/auto";
import type { Blueprint } from "../craft/blueprint";
import { buildRoom } from "../craft/build-room";
import { SAMPLES, type SampleId } from "../craft/samples";
import type { Room } from "../sim/room";
import type { GameMode } from "../sim/world";
import { FIRST_RULES, type MatchRules } from "./match-rules";

/** Les durées et le poids d'une carte faite de modules, pour les lire sur le téléphone */
export interface CraftReport {
  /** Du plan aux blocs (ms) */
  blocks?: number;
  /** Les chemins et les cachettes des bots (ms) */
  paths?: number;
  /** Le fichier du kit : le recevoir, puis le lire (ms) */
  fetch?: number;
  read?: number;
  /** Souder les pièces, dans un ouvrier (ms) */
  weld?: number;
  /** Calculer la lumière, de la demande au dernier résultat (ms) */
  light?: number;
  /** Donner les maillages à la carte graphique : la seule part qui fige l'écran (ms) */
  upload?: number;
  /** La première image, matières compilées (ms) */
  first?: number;
  /** Tout, du plan à la première image (ms) */
  total?: number;
  workers?: number;
  points?: number;
  lamps?: number;
  triangles?: number;
}

/** Une carte ouverte : son plan, son arène, ses mesures et ses interrupteurs */
export interface Craft {
  /** Une carte d'essai (samples.ts), ou une carte enregistrée (map-shelf.ts) */
  readonly id: string;
  readonly plan: Blueprint;
  readonly room: Room;
  readonly report: CraftReport;
  /** Le courant de chaque circuit de lampes, de 0 à 1 */
  readonly power: [number, number, number];
}

const opened = new WeakMap<Room, Craft>();

/** Les modes qui ne demandent ni zones, ni bases, ni objets posés sur la carte */
const PLAYABLE: readonly GameMode[] = [
  ...(["solo", "teams", "survival"] as const),
  ...(["countdown", "virus", "colossus"] as const),
];

export const knownSample = (id: string | undefined): SampleId | null =>
  id !== undefined && Object.hasOwn(SAMPLES, id) ? (id as SampleId) : null;

/** Ouvre une carte pour y jouer : ce qui manque (départs, armes, soins) se place tout seul */
export function openCraft(id: string, from: Blueprint): Craft {
  const { plan } = fillPoints(from);
  const start = performance.now();
  const room = buildRoom(plan);
  const report: CraftReport = { blocks: performance.now() - start };
  const craft: Craft = { id, plan, room, report, power: [1, 1, 1] };
  opened.set(room, craft);
  return craft;
}

/** Les règles de l'Arcade ; si une carte construite n'a pas ce que le mode demande, chacun pour soi */
export const craftRules = (rules: MatchRules | null): MatchRules =>
  rules && PLAYABLE.includes(rules.mode)
    ? rules
    : { ...FIRST_RULES, bots: rules?.bots ?? FIRST_RULES.bots };

/** La carte d'où vient cette arène ; nulle pour une carte officielle */
export const craftOf = (room: Room): Craft | null => opened.get(room) ?? null;
