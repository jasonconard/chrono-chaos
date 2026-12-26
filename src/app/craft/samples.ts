import type { Blueprint } from "./blueprint";
import { EMBOUTEILLAGE } from "./sample-ages";
import { FROIDECUISSE } from "./sample-castle";
import { CONCESSION } from "./sample-large";
import { RUE_NEUVE } from "./sample-houses";
import { RELAIS_ANIME } from "./sample-life";
import { SALOON_CIE } from "./sample-mix";
import { RELAIS } from "./sample-medium";
import { VALLONS } from "./sample-relief";
import { CHAT_TREMPE } from "./sample-ruelle";
import { GUSTAVE } from "./sample-small";
import { OPEN_SPACE } from "./sample-tower";
import { SEPULCRE } from "./sample-villa";
import { RESSORTS } from "./sample-works";

/** Les cartes d'essai, écrites en code ; l'éditeur les remplacera */
export const SAMPLES = {
  petite: GUSTAVE,
  moyenne: RELAIS,
  grande: CONCESSION,
  rue: RUE_NEUVE,
  vallons: VALLONS,
  ressorts: RESSORTS,
  tour: OPEN_SPACE,
  mixte: SALOON_CIE,
  vie: RELAIS_ANIME,
  chateau: FROIDECUISSE,
  epoques: EMBOUTEILLAGE,
  villa: SEPULCRE,
  ruelle: CHAT_TREMPE,
} as const satisfies Record<string, Blueprint>;

export type SampleId = keyof typeof SAMPLES;
