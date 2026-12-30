import type { Fighter } from "./fighter";
import { standUp } from "./stance";

/** Souffle d'une explosion : vitesse donnée tout près, et au bord (m/s) */
const PUSH = { near: 12, edge: 4.5 } as const;
/** Il décolle toujours un peu, et jamais plus vite que cela (m/s) */
const LIFT = { least: 2.5, most: 11 } as const;

/**
 * Le souffle emporte tout le monde, le lanceur compris. Chaque appareil pousse ceux
 * qu'il déplace. `k` : de 0 (au centre) à 1 (au bord) ; le sens est de longueur 1.
 */
export function shove(
  { body, remote }: Fighter,
  k: number,
  dx: number,
  dy: number,
  dz: number,
): void {
  // (par-dessus une rambarde, rien ne l'arrête ; agrippé, il lâche)
  const { mode, vault } = body.stance;
  if (remote || (mode === "vault" && !vault?.up)) {
    return;
  }
  const push = PUSH.near + (PUSH.edge - PUSH.near) * k;
  standUp(body.stance);
  body.vx += dx * push;
  body.vz += dz * push;
  const up = Math.max(LIFT.least, dy * push);
  body.vy = Math.min(LIFT.most, Math.max(0, body.vy) + up);
  body.grounded = false;
  // (soufflé, on ne saute pas en l'air)
  body.airTime = Infinity;
  body.flung = body.soft = true;
  body.bounding = false;
}
