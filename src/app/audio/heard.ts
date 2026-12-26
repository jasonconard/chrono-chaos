import { fade } from "./mix";

/** Celui qui écoute */
export interface Ear {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

/** Un étage compte plus que la même distance à plat : il y a un plancher entre les deux */
const FLOOR = 2.5;

/**
 * Un son placé dans l'espace : plus faible au loin, à gauche (-1) ou à droite (1). Sans
 * hauteur, il est au niveau de celui qui écoute.
 */
export function heardFrom(
  ear: Ear,
  at: { readonly x: number; readonly y?: number; readonly z: number },
  reach?: number,
): { volume: number; pan: number } {
  const x = at.x - ear.x;
  const z = at.z - ear.z;
  const up = ((at.y ?? ear.y) - ear.y) * FLOOR;
  const far = Math.hypot(x, z);
  const right = (x * Math.cos(ear.yaw) - z * Math.sin(ear.yaw)) / (far + 1);
  return { volume: fade(Math.hypot(far, up), reach), pan: right * 0.8 };
}
