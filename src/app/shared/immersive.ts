import { signal } from "@angular/core";
import { loadSettings } from "../game/settings";
import { isNativeApp } from "./native";

/** Un navigateur tactile qui sait passer en plein écran ; l'app Android y est toujours */
export const canImmerse = (): boolean =>
  !isNativeApp() &&
  !!window.matchMedia?.("(pointer: coarse)").matches &&
  "requestFullscreen" in document.documentElement;

/** Un ordinateur : on y choisit soi-même le plein écran, jamais au lancement d'une partie */
export const canFill = (): boolean =>
  !isNativeApp() &&
  !canImmerse() &&
  "requestFullscreen" in document.documentElement;

const filling = signal(!!document.fullscreenElement);
/** En plein écran en ce moment ; Échap en sort sans passer par le jeu */
export const isFilled = filling.asReadonly();
document.addEventListener("fullscreenchange", () =>
  filling.set(!!document.fullscreenElement),
);

export async function fillScreen(): Promise<void> {
  try {
    await document.documentElement.requestFullscreen();
  } catch {
    // (refusé : le navigateur veut un vrai clic ou une touche)
  }
}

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
