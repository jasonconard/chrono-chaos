/** Le jeu est ouvert depuis l'écran d'accueil, sans la barre du navigateur */
export const isInstalled = (): boolean =>
  !!window.matchMedia?.("(display-mode: standalone)").matches ||
  !!window.matchMedia?.("(display-mode: fullscreen)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
