import type { GaitId } from "../sim/gait";
import type { Measure, Mood, Pose, Slot } from "../sim/look";
import type { Dyed } from "./look-draft";

export const POSE_NAMES: Readonly<Record<Pose, string>> = {
  ...{ detendue: "Détendue", fiere: "Fière", bagarreuse: "Bagarreuse" },
  ...{ timide: "Timide", heroique: "Héroïque", nonchalante: "Nonchalante" },
};
export const MOOD_NAMES: Readonly<Record<Mood, string>> = {
  ...{ neutre: "Neutre", joie: "Joyeuse", colere: "Fâchée" },
  ...{ surprise: "Surprise", clin: "Complice", moue: "Boudeuse" },
};

export const GAIT_NAMES: Readonly<Record<GaitId, string>> = {
  ...{ balourd: "Balourd", gorille: "Gorille", patte: "Patte folle" },
  ...{ savant: "Savant fou", cour: "De cour", ninja: "Ninja" },
  ...{ danseur: "Danseur", militaire: "Militaire", robot: "Robot" },
  ...{ cowboy: "Cow-boy", marin: "Marin", trouillard: "Trouillard" },
  macabre: "Danse macabre",
};

export const MEASURE_NAMES: Readonly<Record<Measure, string>> = {
  ...{ taille: "Taille", corpulence: "Corpulence", tete: "Tête" },
  ...{ epaules: "Épaules", poitrine: "Poitrine", ventre: "Ventre" },
  ...{ hanches: "Hanches", bras: "Bras", cuisses: "Cuisses" },
  mollets: "Mollets",
};

const COLORS: Readonly<Record<Dyed, string>> = {
  ...{ peau: "Peau", cheveux: "Cheveux", iris: "Iris", levres: "Lèvres" },
  ...{ paupieres: "Paupières", tissu1: "Tissu", tissu2: "Détails" },
};

/** (le tissu d'une coiffure sert à ses mèches) */
export const colorNames = (slot: Slot): Readonly<Record<Dyed, string>> =>
  slot === "coiffure" ? { ...COLORS, tissu1: "Mèches" } : COLORS;

/** Pourquoi ce qu'on choisit là ne se voit pas */
export const SLOT_HINTS: Partial<Record<Slot, string>> = {
  haut: "Choisir un haut enlève la tenue complète.",
  bas: "Choisir un bas enlève la tenue complète.",
  jambes:
    "Cachées pour l’instant : il faut une jupe, un short ou une robe pour les voir.",
  chaussures: "Cachées pour l’instant : cette tenue a ses propres bottes.",
};
