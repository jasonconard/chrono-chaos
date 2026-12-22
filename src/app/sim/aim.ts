import { castRay } from "./ray";
import type { Block } from "./room";
import { TARGET, Target } from "./targets";

/** Vitesse du regard en plein sur une cible (1 : normale) */
const SLOWEST = 0.5;
/** Rayon d'effet, en rayons de cible */
const REACH = 1.5;

/**
 * Aide à la visée légère, au doigt et à la manette : le regard ralentit sur une
 * cible visible. Il n'est jamais déplacé à la place du joueur.
 */
export function aimSlowdown(
  eye: { readonly x: number; readonly y: number; readonly z: number },
  yaw: number,
  pitch: number,
  targets: readonly Target[],
  blocks: readonly Block[],
): number {
  const { x, y, z } = eye;
  const dx = -Math.sin(yaw) * Math.cos(pitch);
  const dy = Math.sin(pitch);
  const dz = -Math.cos(yaw) * Math.cos(pitch);
  let slow = 1;
  for (const target of targets) {
    const tx = target.x - x;
    const ty = target.y + TARGET.center - y;
    const tz = target.z - z;
    const ahead = tx * dx + ty * dy + tz * dz;
    if (!target.up || ahead <= 0) {
      continue;
    }
    // Écart entre la cible et la ligne de mire, à la distance de la cible
    const off = Math.hypot(tx - dx * ahead, ty - dy * ahead, tz - dz * ahead);
    const k = off / (TARGET.radius * REACH);
    if (k >= 1) {
      continue;
    }
    const far = Math.hypot(tx, ty, tz);
    const ray = { x, y, z, dx: tx / far, dy: ty / far, dz: tz / far };
    if (!castRay(ray, blocks, [], far)) {
      slow = Math.min(slow, SLOWEST + (1 - SLOWEST) * k * k);
    }
  }
  return slow;
}
