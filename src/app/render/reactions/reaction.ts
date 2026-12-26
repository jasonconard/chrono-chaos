import type { Color, Object3D } from "three/webgpu";

/** Un impact : où, vers où regarde ce qu'il touche, et la lumière qu'il y fait */
export interface Hurt {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly light: Color;
}

/**
 * Ce que montre une sorte d'objet quand une balle le touche. Tout est créé une fois, dessiné
 * une fois au départ pour que son programme soit prêt, puis seulement quand il se passe
 * quelque chose.
 */
export interface Reaction {
  readonly root: Object3D;
  /** `at` : son rang parmi tous ceux de la carte. Faux : il réagit déjà, ou il est cassé */
  start(at: number, hurt: Hurt): boolean;
  update(dt: number): void;
  /** Une nouvelle partie : tout est réparé */
  clear(): void;
}
