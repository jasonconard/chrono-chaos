import type { Spot } from "./room";

/** Une cible ; `yaw` 0 regarde vers +z. `slide` : va-et-vient de part et d'autre */
export interface TargetSpot extends Spot {
  readonly slide?: {
    readonly x: number;
    readonly z: number;
    readonly period: number;
  };
}

export interface Target {
  readonly spot: TargetSpot;
  x: number;
  readonly y: number;
  z: number;
  readonly yaw: number;
  up: boolean;
  health: number;
  /** Temps dans l'état actuel, et temps de trajet (s) */
  since: number;
  travel: number;
  /** Un carton du stand de tir (drill.ts) : toute sa silhouette compte */
  readonly card?: Card;
}

export interface Card {
  /** Un passant : à ne pas toucher */
  friend: boolean;
  /** Lequel des dessins */
  look: number;
  /** Combien de temps il reste debout (s) */
  stay: number;
}

/** Un carton : sa demi-largeur et sa hauteur (m) */
export const CARD = { half: 0.4, high: 1.78 } as const;

/** Dimensions identiques au modèle (design/props/target.py), en mètres */
export const TARGET = {
  center: 1.07,
  radius: 0.42,
  /** La mouche : le disque rouge central et son cœur doré */
  bull: 0.155,
  health: 100,
  bullFactor: 2,
  downTime: 2.5,
  /** Place prise au sol */
  body: 0.3,
} as const;

export const createTarget = (spot: TargetSpot): Target => ({
  ...{ spot, x: spot.x, y: spot.y, z: spot.z, yaw: spot.yaw },
  ...{ up: true, health: TARGET.health, since: Infinity, travel: 0 },
});

/** Vrai si ce tir l'abat */
export function hitTarget(
  target: Target,
  damage: number,
  bull: boolean,
): boolean {
  target.health -= damage * (bull ? TARGET.bullFactor : 1);
  if (target.health > 0) {
    return false;
  }
  target.up = false;
  target.since = 0;
  return true;
}

export function stepTarget(target: Target, dt: number): void {
  target.since += dt;
  if (!target.up && target.since >= TARGET.downTime) {
    target.up = true;
    target.since = 0;
    target.health = TARGET.health;
  }
  const { slide } = target.spot;
  if (slide) {
    target.travel += dt;
    const k = Math.sin((target.travel / slide.period) * 2 * Math.PI);
    target.x = target.spot.x + slide.x * k;
    target.z = target.spot.z + slide.z * k;
  }
}
