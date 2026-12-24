import { type Catalog, piecesFor } from "../../render/look/catalog";
import { FEATURES, type Slot } from "../../sim/look";

/** Une rubrique de l'écran : l'identité, l'attitude, ou une famille de pièces */
export type Step = Slot | "identite" | "attitude";

export interface Section {
  readonly id: Step;
  readonly name: string;
}

const TABS: readonly Section[] = [
  { id: "identite", name: "Identité" },
  { id: "visage", name: "Visage" },
  { id: "coiffure", name: "Coiffure" },
  { id: "chapeau", name: "Chapeau" },
  { id: "haut", name: "Haut" },
  { id: "bas", name: "Bas" },
  { id: "chaussures", name: "Chaussures" },
  { id: "attitude", name: "Attitude" },
];

/** Ce qu'ouvre l'onglet « Visage », dans une seconde rangée */
const FACE: readonly Section[] = [
  { id: "visage", name: "Forme" },
  { id: "yeux", name: "Yeux" },
  { id: "sourcils", name: "Sourcils" },
  { id: "nez", name: "Nez" },
  { id: "bouche", name: "Bouche" },
  { id: "barbe", name: "Barbe" },
];

/** La famille de pièces que montre une rubrique */
export const slotOf = (step: Step): Slot | null =>
  step === "identite" || step === "attitude" ? null : step;

export const isFace = (step: Step): boolean =>
  FACE.some(({ id }) => id === step);

/** Un trait se choisit de tout près */
export const isFeature = (step: Step): boolean =>
  FEATURES.some((one) => one === step);

/** Là où l'on regarde le visage de près */
export const isHead = (step: Step): boolean =>
  isFace(step) || step === "coiffure" || step === "chapeau";

/** (une famille sans pièce ne se montre pas) */
const filled = (sections: readonly Section[], catalog: Catalog) =>
  sections.filter(({ id }) => {
    const slot = slotOf(id);
    return !slot || piecesFor(catalog, slot).length > 0;
  });

export const tabsOf = (catalog: Catalog) => filled(TABS, catalog);
export const faceOf = (catalog: Catalog) => filled(FACE, catalog);

/** Toutes les rubriques, dans l'ordre où L1 et R1 les ouvrent */
export const stepsOf = (catalog: Catalog): readonly Step[] =>
  tabsOf(catalog)
    .flatMap((tab) => (tab.id === "visage" ? faceOf(catalog) : tab))
    .map(({ id }) => id);
