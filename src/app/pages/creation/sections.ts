import { type Catalog, piecesFor } from "../../render/look/catalog";
import { FEATURES, type Slot } from "../../sim/look";

/** Une rubrique de l'écran : l'identité, la silhouette, l'attitude, ou une famille de pièces */
export type Step = Slot | "identite" | "silhouette" | "attitude";

export interface Section {
  readonly id: Step;
  readonly name: string;
  /** Ce qu'ouvre cet onglet, dans une seconde rangée ; il porte le nom de sa première rubrique */
  readonly parts?: readonly Section[];
}

const FACE: readonly Section[] = [
  { id: "visage", name: "Forme" },
  { id: "yeux", name: "Yeux" },
  { id: "sourcils", name: "Sourcils" },
  { id: "nez", name: "Nez" },
  { id: "bouche", name: "Bouche" },
  { id: "barbe", name: "Barbe" },
];
const CLOTHES: readonly Section[] = [
  { id: "tenue", name: "Tenue complète" },
  { id: "haut", name: "Haut" },
  { id: "bas", name: "Bas" },
  { id: "jambes", name: "Jambes" },
  { id: "chaussures", name: "Chaussures" },
];

const TABS: readonly Section[] = [
  { id: "identite", name: "Identité" },
  { id: "silhouette", name: "Silhouette" },
  { id: "visage", name: "Visage", parts: FACE },
  { id: "coiffure", name: "Coiffure" },
  { id: "chapeau", name: "Chapeau" },
  { id: "tenue", name: "Vêtements", parts: CLOTHES },
  { id: "attitude", name: "Attitude" },
];

/** La famille de pièces que montre une rubrique */
export const slotOf = (step: Step): Slot | null =>
  step === "identite" || step === "silhouette" || step === "attitude"
    ? null
    : step;

const includes = (sections: readonly Section[], step: Step): boolean =>
  sections.some(({ id }) => id === step);

export const isFace = (step: Step): boolean => includes(FACE, step);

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

/** Les onglets de ce corps ; un onglet ouvre la première rubrique qui a des pièces */
export const tabsOf = (catalog: Catalog): readonly Section[] =>
  TABS.flatMap((tab) => {
    if (!tab.parts) {
      return filled([tab], catalog);
    }
    const parts = filled(tab.parts, catalog);
    return parts[0] ? [{ ...tab, id: parts[0].id, parts }] : [];
  });

/** L'onglet où se trouve cette rubrique */
export const isIn = ({ id, parts }: Section, step: Step): boolean =>
  id === step || includes(parts ?? [], step);

/** Toutes les rubriques, dans l'ordre où L1 et R1 les ouvrent */
export const stepsOf = (catalog: Catalog): readonly Step[] =>
  tabsOf(catalog).flatMap(({ id, parts }) =>
    parts ? parts.map((part) => part.id) : [id],
  );
