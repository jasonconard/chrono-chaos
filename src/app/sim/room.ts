import type { TargetSpot } from "./targets";

/** Un bloc plein, aligné sur les axes. Mètres, y vers le haut. */
export interface Block {
  readonly min: readonly [x: number, y: number, z: number];
  readonly max: readonly [x: number, y: number, z: number];
  /** « hidden » : solide mais pas dessiné */
  readonly look: "floor" | "wall" | "crate" | "hidden";
  /** Une rampe : le dessus monte de min.y à max.y dans cette direction */
  readonly rise?: "x+" | "x-" | "z+" | "z-";
}

/** Un endroit où se tenir, et le regard (0 : vers -z) */
export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

export interface Room {
  readonly blocks: readonly Block[];
  readonly spawn: Spot;
  /** Où se tient le cow-boy de démonstration */
  readonly host: Spot;
  readonly targets: readonly TargetSpot[];
}

const box = (
  look: Block["look"],
  [x0, y0, z0]: [number, number, number],
  [x1, y1, z1]: [number, number, number],
  rise?: Block["rise"],
): Block => ({ look, min: [x0, y0, z0], max: [x1, y1, z1], rise });

/**
 * La salle d'essai. Le rendu en tire ses maillages et les collisions lisent les
 * mêmes blocs : ce qu'on voit est ce qu'on touche.
 */
export const ROOM: Room = {
  spawn: { x: 0, y: 0, z: 7.5, yaw: 0 },
  host: { x: 0, y: 0, z: -4, yaw: 0 },
  targets: [
    // Au fond, derrière le cow-boy, sur un rail
    { x: -1.5, y: 0, z: -7.6, yaw: 0, slide: { x: 3.2, z: 0, period: 6 } },
    { x: -10.4, y: 1.2, z: -7.4, yaw: 0.7 },
    { x: 8.6, y: 1.8, z: -7.8, yaw: -0.35 },
    { x: 11, y: 0, z: 3, yaw: -Math.PI / 2 },
    {
      ...{ x: -11, y: 0, z: -0.5, yaw: Math.PI / 2 },
      slide: { x: 0, z: 2, period: 4.5 },
    },
  ],
  blocks: [
    box("floor", [-12, -0.5, -9], [12, 0, 9]),
    box("wall", [-12.5, 0, -9.5], [12.5, 4, -9]),
    box("wall", [-12.5, 0, 9], [12.5, 4, 9.5]),
    box("wall", [-12.5, 0, -9], [-12, 4, 9]),
    box("wall", [12, 0, -9], [12.5, 4, 9]),
    // La porte devant le départ
    box("wall", [-3, 0, 4], [-1.2, 3.2, 4.6]),
    box("wall", [1.2, 0, 4], [3, 3.2, 4.6]),
    box("wall", [-1.2, 2.4, 4], [1.2, 3.2, 4.6]),
    // Une plateforme et sa rampe
    box("wall", [7, 0, -9], [12, 1.8, -4]),
    box("floor", [9, 0, -4], [11.5, 1.8, 0.5], "z-"),
    // Une plateforme et son escalier
    box("wall", [-12, 0, -9], [-8, 1.2, -5]),
    box("floor", [-8, 0, -8], [-7.4, 0.9, -6]),
    box("floor", [-7.4, 0, -8], [-6.8, 0.6, -6]),
    box("floor", [-6.8, 0, -8], [-6.2, 0.3, -6]),
    // Deux piliers
    box("wall", [-5, 0, -2], [-4, 4, -1]),
    box("wall", [4.6, 0, -6], [5.6, 4, -5]),
    // Des caisses : 1,2 m se grimpe d'un saut, la pile en deux
    box("crate", [2.6, 0, -1.2], [3.8, 1.2, 0]),
    box("crate", [-9.4, 0, 2.4], [-8.2, 1.2, 3.6]),
    box("crate", [-8.2, 0, 2.4], [-7, 1.2, 3.6]),
    box("crate", [-9.2, 1.2, 2.6], [-8.4, 2, 3.4]),
    box("crate", [6.4, 0, 5.4], [7.6, 1.2, 6.6]),
    // Le corps du cow-boy
    box("hidden", [-0.3, 0, -4.3], [0.3, 1.8, -3.7]),
  ],
};
