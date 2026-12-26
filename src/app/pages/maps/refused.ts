import type { Question } from "../../shared/question.component";

export const REFUSED: Question = {
  title: "Pas enregistré",
  text: "Cet appareil a refusé l’enregistrement : son stockage est plein ou bloqué.",
  yes: "Compris",
};

export const UNREACHED: Question = {
  title: "Pas chargée",
  text: "Cette carte n’a pas pu se télécharger. Vérifiez la connexion, puis réessayez.",
  yes: "Compris",
};
