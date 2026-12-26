import type { Blueprint } from "./blueprint";
import { CONCESSION } from "./sample-large";
import { RUE_NEUVE } from "./sample-houses";
import { RELAIS } from "./sample-medium";
import { VALLONS } from "./sample-relief";
import { GUSTAVE } from "./sample-small";
import { RESSORTS } from "./sample-works";

/** Les cartes d'essai, écrites en code ; l'éditeur les remplacera */
export const SAMPLES = {
  petite: GUSTAVE,
  moyenne: RELAIS,
  grande: CONCESSION,
  rue: RUE_NEUVE,
  vallons: VALLONS,
  ressorts: RESSORTS,
} as const satisfies Record<string, Blueprint>;

export type SampleId = keyof typeof SAMPLES;
