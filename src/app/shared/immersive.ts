import { isNativeApp } from "./native";

/**
 * Plein écran et paysage, demandés pendant un appui. Tout est facultatif : iPhone
 * et ordinateurs refusent, le jeu continue sans.
 */
export async function goImmersive(): Promise<void> {
  if (isNativeApp() || !window.matchMedia("(pointer: coarse)").matches) {
    return;
  }
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await (
      screen.orientation as ScreenOrientation & {
        lock?: (to: string) => Promise<void>;
      }
    ).lock?.("landscape");
  } catch {
    // (refusé : l'écran « tournez votre téléphone » prend le relais)
  }
}
