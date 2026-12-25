import { STOREY } from "./blueprint";
import type { Grid } from "./lattice";

/**
 * L'étage d'un point (en mètres sur la grille). Dehors, sur un terrain sculpté, c'est celui
 * du sol qu'il surplombe : le fond d'une fosse n'est pas une cave, ni une butte un étage.
 */
export function storeyAt(
  grid: Pick<Grid, "cell" | "soilAt" | "relief">,
  x: number,
  y: number,
  z: number,
): number {
  const level = Math.floor(y / STOREY + 1e-3);
  if (level === 0 || grid.relief.flat) {
    return level;
  }
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const soil = grid.soilAt(i, j);
  // (une cave dessous, ou une salle au-dessus, garde son étage)
  if (soil === null || soil === level || grid.cell(level, i, j)) {
    return level;
  }
  const above = y - grid.relief.heightAt(x, z);
  return level < soil || above < STOREY ? soil : level;
}
