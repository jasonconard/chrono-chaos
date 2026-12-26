import type { Chandelier } from "../../sim/chandelier";
import type { Fighter } from "../../sim/fighter";
import type { Turret } from "../../sim/turret";
import type { Works } from "../../sim/works";

/** Ce qu'une partie sait des mécanismes : tout cela est dans `World` */
export interface Play {
  readonly works: Works | null;
  /** Nulle si elle est hors service, en ligne */
  readonly turret?: Turret | null;
  readonly chandelier?: Chandelier | null;
  readonly me?: Fighter;
}

/** Ce que fait une pièce, image après image ; sans partie, elle est au repos */
export interface Act {
  /** Avant chaque pas de la simulation : l'image tombe entre deux */
  remember?(play: Play): void;
  update(dt: number, play: Play | null, alpha: number): void;
}
