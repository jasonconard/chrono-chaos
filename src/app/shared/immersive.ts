import { loadSettings } from "../game/settings";
import { isNativeApp } from "./native";

/** Un navigateur tactile qui sait passer en plein écran ; l'app Android y est toujours */
export const canImmerse = (): boolean =>
  !isNativeApp() &&
  !!window.matchMedia?.("(pointer: coarse)").matches &&
  "requestFullscreen" in document.documentElement;

export async function leaveImmersive(): Promise<void> {
  try {
    await document.exitFullscreen();
  } catch {
    // (il n'y était pas)
  }
}

/**
 * Plein écran et paysage, demandés pendant un appui, sauf réglage contraire. Tout est facultatif : iPhone
 * et ordinateurs refusent, le jeu continue sans.
 */
export async function goImmersive(): Promise<void> {
  if (!canImmerse() || !loadSettings().fullscreen) {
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
