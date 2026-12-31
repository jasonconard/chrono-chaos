import { type Ray, castRay } from "../sim/ray";
import type { Block } from "../sim/room";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const reach: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

/**
 * D'où part la balle, et vers où : du canon, là où il pointe. Le canon passé dans un mur, elle
 * part de l'œil vers lui : elle s'arrête sur ce mur, au lieu de tirer de l'autre côté.
 */
export function lineOfFire(
  eye: Point,
  muzzle: Point,
  way: Point,
  blocks: readonly Block[],
): Ray {
  const [dx, dy, dz] = [muzzle.x - eye.x, muzzle.y - eye.y, muzzle.z - eye.z];
  const far = Math.hypot(dx, dy, dz);
  if (far > 1e-3) {
    Object.assign(reach, { x: eye.x, y: eye.y, z: eye.z });
    Object.assign(reach, { dx: dx / far, dy: dy / far, dz: dz / far });
    if (castRay(reach, blocks, [], far)) {
      return { ...reach };
    }
  }
  const { x, y, z } = muzzle;
  return { x, y, z, dx: way.x, dy: way.y, dz: way.z };
}
