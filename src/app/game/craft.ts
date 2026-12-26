import { fillPoints } from "../craft/auto";
import type { Blueprint } from "../craft/blueprint";
import { buildRoom } from "../craft/build-room";
import type { Lattice } from "../craft/lattice";
import { outlook } from "../craft/outlook";
import { SAMPLES, type SampleId } from "../craft/samples";
import type { Baked } from "../craft/workshop";
import type { Room } from "../sim/room";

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
  readonly power: [number, number, number, number];
  /** Déjà soudée et éclairée, pendant une visite : le jeu ne recalcule rien */
  baked?: Baked;
}

/** (rangées par leurs départs : une partie recopie l'arène, pas eux) */
const opened = new WeakMap<Room["spawns"], Craft>();

export const knownSample = (id: string | undefined): SampleId | null =>
  id !== undefined && Object.hasOwn(SAMPLES, id) ? (id as SampleId) : null;

/** Ouvre une carte pour y jouer : ce qui manque (départs, armes, soins) se place tout seul */
export const openCraft = (id: string, from: Blueprint): Craft =>
  showCraft(id, fillPoints(from).plan);

/** L'ouvre telle qu'elle est, pour la visiter : rien ne s'y place tout seul */
export function showCraft(
  id: string,
  plan: Blueprint,
  baked?: Baked,
  lattice?: Lattice,
): Craft {
  const start = performance.now();
  const bare = buildRoom(plan, lattice);
  // (personne ne commence le nez contre un mur)
  const spawns = bare.spawns.map((spot) => outlook(spot, bare.blocks));
  const room: Room = { ...bare, spawns, spawn: spawns[0] ?? bare.spawn };
  const report: CraftReport = { blocks: performance.now() - start };
  const craft: Craft = { id, plan, room, report, power: [1, 1, 1, 1], baked };
  opened.set(room.spawns, craft);
  return craft;
}

/** La carte d'où vient cette arène ; nulle pour une carte officielle */
export const craftOf = (room: Room): Craft | null =>
  opened.get(room.spawns) ?? null;
