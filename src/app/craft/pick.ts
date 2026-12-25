import { STOREY } from "./blueprint";

/** Un regard : d'où il part, et vers où, dans le repère de la carte (m) */
export interface Ray {
  readonly from: readonly [number, number, number];
  readonly way: readonly [number, number, number];
}

/** Le point du sol de cet étage que ce regard touche ; nul s'il passe au-dessus */
export function floorAt(
  { from, way }: Ray,
  level: number,
): { x: number; z: number } | null {
  const t = (level * STOREY - from[1]) / way[1];
  return way[1] < 0 && t > 0
    ? { x: from[0] + t * way[0], z: from[2] + t * way[2] }
    : null;
}
