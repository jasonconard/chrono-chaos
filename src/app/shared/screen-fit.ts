import { goImmersive } from "./immersive";
import { isInstalled } from "./installed";
import { isIos } from "./ios";

/**
 * Installé sur Android, le jeu demande tout l'écran, mais la barre d'état y reste parfois
 * affichée, et Chrome la compte quand même dans `dvh` : le bas de la page sort de l'écran.
 * On mesure donc la place réelle (`--dvh`, un centième), et le premier appui redemande le
 * plein écran. Il se redemande aussi au retour d'une autre app.
 */
export function fitScreen(root: HTMLElement): () => void {
  const measure = () => {
    const { height } = root.getBoundingClientRect();
    if (height) {
      document.documentElement.style.setProperty("--dvh", `${height / 100}px`);
    }
  };
  measure();
  const resize =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
  resize?.observe(root);

  // (un navigateur ordinaire ne passe en plein écran qu'au lancement d'une partie ; un
  // iPad y ajouterait un bouton pour en sortir)
  const wants = isInstalled() && !isIos();
  const ask = () => {
    if (!document.fullscreenElement) {
      void goImmersive();
    }
  };
  if (wants) {
    document.addEventListener("pointerup", ask, true);
  }
  return () => {
    resize?.disconnect();
    document.removeEventListener("pointerup", ask, true);
  };
}
