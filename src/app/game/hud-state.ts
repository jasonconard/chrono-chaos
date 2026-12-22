import type { Device } from "../input/actions";

/** Le dernier tir au but. Un nouvel objet à chaque fois. */
export interface HitMark {
  readonly id: number;
  readonly bull: boolean;
  readonly down: boolean;
}

/** Ce que le HUD sait du jeu. Envoyé seulement quand une valeur change. */
export interface HudState {
  readonly paused: boolean;
  readonly device: Device;
  /** Souris capturée par le jeu */
  readonly locked: boolean;
  readonly firing: boolean;
  readonly ammo: number;
  readonly magazine: number;
  readonly reloading: boolean;
  /** Cibles abattues */
  readonly downs: number;
  readonly mark: HitMark | null;
}

export const sameHud = (a: HudState, b: HudState): boolean =>
  (Object.keys(a) as (keyof HudState)[]).every((key) => a[key] === b[key]);
