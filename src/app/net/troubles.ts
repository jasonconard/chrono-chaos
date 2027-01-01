/** Ce qui empêche d'être en ligne, en clair */
export const TROUBLES = {
  taken: "Ce code est déjà pris. Réessayez.",
  full: "Ce groupe est complet : quatre joueurs au plus.",
  nobody: "Aucune partie avec ce code. Vérifiez-le auprès de votre ami.",
  network: "Le serveur des parties ne répond pas. Vérifiez votre connexion.",
  link: "Impossible de joindre l'autre joueur. Réessayez.",
  version: "Vous n'avez pas la même version du jeu. Mettez-le à jour.",
  left: "L'hôte a fermé la partie.",
  map: "La carte de l’hôte est arrivée abîmée : la partie est partie sans vous.",
} as const;
