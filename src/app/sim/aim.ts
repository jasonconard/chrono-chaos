import { hidden } from "./boosts";
import type { Fighter } from "./fighter";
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
  /** Les adversaires debout comptent aussi */
  fighters: readonly Fighter[] = [],
): number {
  const { x, y, z } = eye;
  const dx = -Math.sin(yaw) * Math.cos(pitch);
  const dy = Math.sin(pitch);
  const dz = -Math.cos(yaw) * Math.cos(pitch);
  let slow = 1;
  const near = (px: number, py: number, pz: number, radius: number): void => {
    const tx = px - x;
    const ty = py - y;
    const tz = pz - z;
    const ahead = tx * dx + ty * dy + tz * dz;
    if (ahead <= 0) {
      return;
    }
    // Écart entre la cible et la ligne de mire, à la distance de la cible
    const off = Math.hypot(tx - dx * ahead, ty - dy * ahead, tz - dz * ahead);
    const k = off / (radius * REACH);
    if (k >= 1) {
      return;
    }
    const far = Math.hypot(tx, ty, tz);
    const ray = { x, y, z, dx: tx / far, dy: ty / far, dz: tz / far };
    if (!castRay(ray, blocks, [], far)) {
      slow = Math.min(slow, SLOWEST + (1 - SLOWEST) * k * k);
    }
  };
  for (const target of targets) {
    // (rien n'aide à viser un passant)
    if (target.up && !target.card?.friend) {
      near(target.x, target.y + TARGET.center, target.z, TARGET.radius);
    }
  }
  for (const one of fighters) {
    const { alive, body } = one;
    // (rien n'aide à trouver un invisible)
    if (alive && !hidden(one)) {
      near(body.x, body.y + 1.15, body.z, 0.42);
    }
  }
  return slow;
}
