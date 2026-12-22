/** Un bloc plein, aligné sur les axes. Mètres, y vers le haut. */
export interface Block {
  readonly min: readonly [x: number, y: number, z: number];
  readonly max: readonly [x: number, y: number, z: number];
  readonly look: "floor" | "wall" | "crate";
}

const box = (
  look: Block["look"],
  [x0, y0, z0]: [number, number, number],
  [x1, y1, z1]: [number, number, number],
): Block => ({ look, min: [x0, y0, z0], max: [x1, y1, z1] });

/**
 * La salle d'essai. Le rendu en tire ses maillages, et les collisions (jalon 1)
 * liront les mêmes blocs : ce qu'on voit est ce qu'on touche.
 */
export const TEST_ROOM: readonly Block[] = [
  box("floor", [-8, -0.5, -7], [8, 0, 7]),
  box("wall", [-8.5, 0, -7.5], [8.5, 4, -7]),
  box("wall", [-8.5, 0, 7], [8.5, 4, 7.5]),
  box("wall", [-8.5, 0, -7], [-8, 4, 7]),
  box("wall", [8, 0, -7], [8.5, 4, 7]),
  box("wall", [-5.4, 0, -4.4], [-4.4, 4, -3.4]),
  box("wall", [4.4, 0, -4.4], [5.4, 4, -3.4]),
  box("crate", [-3.6, 0, -5.4], [-2.4, 1.2, -4.2]),
  box("crate", [-3.4, 1.2, -5.2], [-2.6, 2, -4.4]),
  box("crate", [2.6, 0, -5.8], [3.8, 1.2, -4.6]),
  box("crate", [5.6, 0, 1.4], [6.8, 1.2, 2.6]),
];
