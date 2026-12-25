import type { Blueprint } from "../craft/blueprint";
import { buildRoom } from "../craft/build-room";
import { SAMPLES, type SampleId } from "../craft/samples";
import type { Room } from "../sim/room";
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

/** Une carte d'essai ouverte : son plan, son arène, ses mesures et ses interrupteurs */
export interface Craft {
  readonly id: SampleId;
  readonly plan: Blueprint;
  readonly room: Room;
  readonly report: CraftReport;
  /** Le courant de chaque circuit de lampes, de 0 à 1 */
  readonly power: [number, number, number];
}

const opened = new WeakMap<Room, Craft>();

export const knownSample = (id: string | undefined): SampleId | null =>
  id !== undefined && id in SAMPLES ? (id as SampleId) : null;

export function openCraft(id: SampleId): Craft {
  const start = performance.now();
  const plan: Blueprint = SAMPLES[id];
  const room = buildRoom(plan);
  const report: CraftReport = { blocks: performance.now() - start };
  const craft: Craft = { id, plan, room, report, power: [1, 1, 1] };
  opened.set(room, craft);
  return craft;
}

/** Une carte d'essai n'a ni zones, ni bases, ni entrées de horde : chacun pour soi */
export const craftRules = (rules: MatchRules | null): MatchRules => ({
  ...FIRST_RULES,
  bots: rules?.bots ?? FIRST_RULES.bots,
});

/** La carte d'où vient cette arène ; nulle pour une carte officielle */
export const craftOf = (room: Room): Craft | null => opened.get(room) ?? null;
