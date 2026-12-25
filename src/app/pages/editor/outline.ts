import { STOREY, type Thing } from "../../craft/blueprint";
import type { Box } from "../../craft/shapes";
import type { Outline } from "../../render/marks";

/** Sa taille : en large, en profondeur, et jusqu'où il monte au-dessus de son origine (m) */
export const spanOf = ([x0, y0, z0, x1, y1, z1]: Box) => ({
  ...{ wide: x1 - x0, deep: z1 - z0, tall: y1 - y0, high: y1 },
});

/** La boîte d'un objet posé, tournée comme lui, dans le repère de la carte */
export function outlineOf(
  { x, z, y = 0, level = 0, turn = 0, scale = 1 }: Thing,
  [x0, y0, z0, x1, y1, z1]: Box,
): Outline {
  const angle = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle) * scale, Math.sin(angle) * scale];
  const at = (a: number, b: number) =>
    [x + a * cos + b * sin, z - a * sin + b * cos] as const;
  const floor = level * STOREY + y;
  return {
    floor: [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)],
    ...{ low: floor + y0 * scale, high: floor + y1 * scale },
  };
}
