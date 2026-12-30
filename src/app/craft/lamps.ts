import { STOREY } from "./blueprint";
import type { Blueprint, Circuit, Thing } from "./blueprint";

/** Une source de lumière : sa place, sa couleur, sa force et jusqu'où elle porte */
export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly color: readonly [r: number, g: number, b: number];
  readonly power: number;
  readonly reach: number;
  /** Le circuit qui la commande */
  readonly circuit: Circuit;
}

interface LampSpec {
  /** Hauteur de la flamme au-dessus de l'origine de l'objet (m) */
  readonly up: number;
  readonly color: Lamp["color"];
  readonly power: number;
  readonly reach: number;
  /** Où s'accroche sa chaîne, pour ce qui pend */
  readonly hung?: number;
}

const FLAME = [1, 0.66, 0.34] as const;
/** Une vieille ampoule */
const WARM = [1, 0.76, 0.46] as const;
/** Un tube de laboratoire */
const GREENISH = [0.84, 1, 0.9] as const;
/** Un tube fluorescent */
const COLD = [0.84, 0.93, 1] as const;

/** Les objets qui éclairent */
export const LAMPS: Readonly<Record<string, LampSpec>> = {
  "lustre-roue": { up: 0.5, color: FLAME, power: 2.6, reach: 10, hung: 0.88 },
  lanterne: {
    ...{ up: -0.08, power: 1.5, reach: 7, hung: 0.16 },
    color: [1, 0.72, 0.4],
  },
  bougie: { up: 0.3, color: [1, 0.58, 0.26], power: 0.8, reach: 4.5 },
  lampe: { up: 0.34, color: [1, 0.78, 0.48], power: 0.9, reach: 5 },
  // La tour : au ras du plafond, ou au bout d'une chaîne
  "tower/neon": { up: -0.16, color: COLD, power: 2.2, reach: 9, hung: 0 },
  "tower/plafonnier": {
    ...{ up: -0.14, color: [0.92, 0.96, 1], power: 1.9, reach: 8 },
    hung: 0.08,
  },
  "tower/projecteur-chantier": {
    ...{ up: -0.86, color: [1, 0.92, 0.76], power: 3, reach: 12, hung: 0 },
  },
  "tower/guirlande": {
    ...{ up: -0.6, color: [1, 0.72, 0.5], power: 0.9, reach: 6, hung: 0.05 },
  },
  "tower/boule-facettes": {
    ...{ up: -0.3, color: [0.86, 0.72, 1], power: 1.3, reach: 7, hung: 0.44 },
  },
  "tower/lampe-bureau": {
    ...{ up: 0.32, color: [1, 0.82, 0.56], power: 0.8, reach: 4.5 },
  },
  // Le château : du feu, et une potion
  "castle/torche": { up: -0.08, color: FLAME, power: 1.6, reach: 7.5 },
  "castle/lustre": { up: -0.4, color: FLAME, power: 2.7, reach: 10.5, hung: 0 },
  "castle/cierges": { up: 1, color: FLAME, power: 1.1, reach: 5.5 },
  "castle/chandelle": { up: 0.3, color: FLAME, power: 0.8, reach: 4.5 },
  "castle/chaudron": {
    ...{ up: 1, color: [0.5, 1, 0.42], power: 0.9, reach: 4.5 },
  },
  // La villa : des ampoules jaunes, et le froid du laboratoire
  "manor/lustre": { up: -0.45, color: WARM, power: 2.7, reach: 10.5, hung: 0 },
  "manor/applique": { up: 0.08, color: WARM, power: 2, reach: 8.5 },
  "manor/chandelle-murale": { up: 0.24, color: FLAME, power: 1, reach: 5.5 },
  "manor/suspension": {
    ...{ up: -0.62, color: [1, 0.72, 0.42], power: 1.7, reach: 8, hung: 0 },
  },
  "manor/lampe-cave": {
    ...{ up: -0.16, color: [1, 0.78, 0.5], power: 1.8, reach: 8, hung: 0 },
  },
  "manor/neon": { up: -0.12, color: GREENISH, power: 2.1, reach: 9, hung: 0 },
  "manor/scialytique": {
    ...{ up: -1, color: [0.94, 1, 0.96], power: 1.9, reach: 7, hung: 0 },
  },
  // Bourbon Alley : la même ampoule partout, sous un abat-jour, au mur ou dans la rue
  "alley/lustre": { up: -0.6, color: WARM, power: 2.7, reach: 10.5, hung: 0 },
  "alley/suspension": {
    ...{ up: -0.98, color: WARM, power: 2, reach: 8.5, hung: 0 },
  },
  "alley/applique": { up: 0, color: WARM, power: 2, reach: 8.5 },
  "alley/reverbere": { up: 4.35, color: WARM, power: 2.4, reach: 10.5 },
  // La Planète K : les ampoules du bunker, la glande du vaisseau, les cristaux du désert
  "planet/lampe-cage": {
    ...{ up: -0.2, color: WARM, power: 2, reach: 8.5, hung: 0 },
  },
  "planet/lampe-alien": {
    ...{ up: -0.24, color: [0.55, 1, 0.86], power: 2, reach: 8.5, hung: 0 },
  },
  // (juste au-dessus d'eux : dedans, leurs propres blocs arrêteraient leur lumière)
  "planet/projecteur": {
    ...{ up: 0.95, color: [1, 0.94, 0.8], power: 2.4, reach: 10.5 },
  },
  "planet/cristaux": {
    ...{ up: 1.45, color: [0.76, 0.56, 1], power: 2, reach: 8 },
  },
  // Karaoké-chō : des tubes blancs, des lanternes, et les trois couleurs des néons
  "karaoke/plafonnier": {
    ...{ up: -0.16, color: COLD, power: 2.1, reach: 9, hung: 0 },
  },
  "karaoke/lanterne": {
    ...{ up: -0.26, color: [1, 0.5, 0.3], power: 1.7, reach: 7.5, hung: 0.02 },
  },
  "karaoke/lampion": {
    ...{ up: -0.66, color: [1, 0.86, 0.6], power: 2, reach: 8.5, hung: 0 },
  },
  "karaoke/boule": {
    ...{ up: -0.5, color: [0.9, 0.6, 1], power: 1.8, reach: 8.5, hung: 0 },
  },
  "karaoke/neon-rose": {
    ...{ up: 0, color: [1, 0.36, 0.76], power: 1.9, reach: 8.5 },
  },
  "karaoke/neon-bleu": {
    ...{ up: 0, color: [0.34, 0.6, 1], power: 1.9, reach: 8.5 },
  },
  "karaoke/neon-vert": {
    ...{ up: 0, color: [0.38, 1, 0.62], power: 1.8, reach: 8.5 },
  },
  "karaoke/lampe-papier": {
    ...{ up: 0.26, color: [1, 0.84, 0.56], power: 0.9, reach: 5 },
  },
  "karaoke/lampadaire": {
    ...{ up: 3.2, color: COLD, power: 2.4, reach: 11 },
  },
  "manor/lampadaire": { up: 2.9, color: WARM, power: 2, reach: 9.5 },
};

const flameOf = (thing: Thing): Lamp | null => {
  const spec = LAMPS[thing.piece];
  if (!spec) {
    return null;
  }
  const { x, z, y = 0, level = 0, scale = 1, circuit = 0 } = thing;
  const { up, color, power, reach } = spec;
  return {
    // (plus grande, elle éclaire plus fort, et plus loin)
    ...{ x, z, color, circuit, power: power * scale, reach: reach * scale },
    y: level * STOREY + y + up * scale,
  };
};

/** Les lampes d'une carte, dans le repère du monde */
export const lampsOf = (
  { things = [] }: Blueprint,
  [dx, dz]: readonly [number, number],
): Lamp[] =>
  things.flatMap((thing) => {
    const lamp = flameOf(thing);
    return lamp ? { ...lamp, x: lamp.x + dx, z: lamp.z + dz } : [];
  });
