import type { Device } from "../input/actions";

/** Ce que le HUD sait du jeu. Envoyé seulement quand une valeur change. */
export interface HudState {
  readonly paused: boolean;
  readonly device: Device;
  /** Souris capturée par le jeu */
  readonly locked: boolean;
  readonly firing: boolean;
}

export const sameHud = (a: HudState, b: HudState): boolean =>
  a.paused === b.paused &&
  a.device === b.device &&
  a.locked === b.locked &&
  a.firing === b.firing;
