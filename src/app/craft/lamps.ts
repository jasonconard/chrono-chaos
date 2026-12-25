import { STOREY } from "./blueprint";
import type { Blueprint, Thing } from "./blueprint";

/** Une source de lumière : sa place, sa couleur, sa force et jusqu'où elle porte */
export interface Lamp {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly color: readonly [r: number, g: number, b: number];
  readonly power: number;
  readonly reach: number;
  /** Le circuit qui la commande */
  readonly circuit: 0 | 1 | 2;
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

/** Les objets qui éclairent */
export const LAMPS: Readonly<Record<string, LampSpec>> = {
  "lustre-roue": { up: 0.5, color: FLAME, power: 2.6, reach: 10, hung: 0.88 },
  lanterne: {
    ...{ up: -0.08, power: 1.5, reach: 7, hung: 0.16 },
    color: [1, 0.72, 0.4],
  },
  bougie: { up: 0.3, color: [1, 0.58, 0.26], power: 0.8, reach: 4.5 },
  "bureau-sherif": { up: 1.5, color: [0.86, 1, 0.62], power: 0.7, reach: 4 },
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
