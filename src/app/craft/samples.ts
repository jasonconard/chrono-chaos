import type { Blueprint } from "./blueprint";
import { CONCESSION } from "./sample-large";
import { RELAIS } from "./sample-medium";
import { GUSTAVE } from "./sample-small";

/** Les cartes d'essai, écrites en code ; l'éditeur les remplacera */
export const SAMPLES = {
  petite: GUSTAVE,
  moyenne: RELAIS,
  grande: CONCESSION,
} as const satisfies Record<string, Blueprint>;

export type SampleId = keyof typeof SAMPLES;
