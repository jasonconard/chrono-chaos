import type { Fighter } from "./fighter";
import type { Ray } from "./ray";
import { Scene, ShotHit, trace } from "./trace";
import type { WeaponDef } from "./weapon";

type Turn = readonly [side: number, up: number];

/** Où regarder autour de la visée, en part de l'ouverture de l'arme */
const BLOW: readonly Turn[] = [
  ...([
    [0, -0.6],
    [0, 0],
    [-0.5, -0.6],
    [0.5, -0.6],
  ] as const),
  ...([
    [-1, -0.6],
    [1, -0.6],
    [-1, 0],
    [1, 0],
  ] as const),
];
const SPRAY: readonly Turn[] = [
  ...([
    [0, 0],
    [-0.5, 0],
    [0.5, 0],
    [0, -0.5],
    [0, 0.5],
  ] as const),
  ...([
    [-1, -0.4],
    [1, -0.4],
    [0, -1],
    [0, 1],
  ] as const),
  ...([
    [-0.6, -0.9],
    [0.6, -0.9],
  ] as const),
];

/**
 * Ce que touche un tir ou un coup. Une arme à large ouverture pardonne : elle touche
 * le plus proche de ceux qui sont dans son cône.
 */
export function aimed(
  scene: Scene,
  by: Fighter,
  eye: Ray,
  { range, wide, melee, stuns }: WeaponDef,
): ShotHit | null {
  const straight = trace(scene, by, eye, range);
  // (un poing va où l'on regarde : la tête, si c'est elle qu'on vise)
  if (!wide || (stuns && straight?.fighter)) {
    return straight;
  }
  let best: ShotHit | null = null;
  for (const [side, up] of melee ? BLOW : SPRAY) {
    const hit = trace(scene, by, turned(eye, side * wide, up * wide), range);
    const other = hit?.fighter ?? hit?.target;
    // (au même, le premier regard compte : c'est le plus proche de la visée)
    const same = other === (best?.fighter ?? best?.target);
    if (hit && other && !same && hit.t < (best?.t ?? Infinity)) {
      best = hit;
    }
  }
  return best ?? straight;
}

function turned(ray: Ray, side: number, up: number): Ray {
  const { x, y, z, dx, dy, dz } = ray;
  const yaw = Math.atan2(-dx, -dz) - side;
  const pitch = Math.max(-1.5, Math.min(1.5, Math.asin(dy) + up));
  const flat = Math.cos(pitch);
  return {
    ...{ x, y, z, dy: Math.sin(pitch) },
    ...{ dx: -Math.sin(yaw) * flat, dz: -Math.cos(yaw) * flat },
  };
}
