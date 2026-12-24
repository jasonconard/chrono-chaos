import { DOCUMENT, Injectable, inject } from "@angular/core";
import { UiSounds } from "../audio/ui-sounds";
import { loadSettings } from "../game/settings";
import { HapticName, Haptics } from "../haptics/haptics";

/** Ce que l'interface fait sentir et entendre : un son et une vibration chacun */
const CUES = {
  move: "move",
  tap: "press",
  pick: "choose",
  back: "back",
  go: "go",
  notch: "notch",
  rumble: "rumble",
  medal: "pick",
  secret: "rumble",
} as const satisfies Record<string, HapticName>;

export type Cue = keyof typeof CUES;

/** Le retour d'un appui, d'après le bouton touché. `data-cue` l'impose. */
export function cueOf(target: Element | null): Cue | null {
  const button = target?.closest<HTMLElement>("button, a[href]");
  // (les boutons tactiles du jeu ont leurs propres vibrations)
  if (!button || button.dataset["touch"]) {
    return null;
  }
  const { cue } = button.dataset;
  if (cue && cue in CUES) {
    return cue as Cue;
  }
  if (button.classList.contains("button-main")) {
    return "go";
  }
  if (button.querySelector('app-icon[name="back"]')) {
    return "back";
  }
  return button.hasAttribute("aria-pressed") ? "pick" : "tap";
}

/**
 * Les vibrations et les sons des menus. Écoute toute la page : un nouveau bouton
 * répond sans rien ajouter.
 */
@Injectable({ providedIn: "root" })
export class UiFeel {
  haptics = new Haptics();
  private readonly sounds = new UiSounds();

  constructor() {
    const page = inject(DOCUMENT);
    // (après le bouton lui-même : un réglage qu'il change compte déjà)
    page.addEventListener("click", ({ target }) => {
      const cue = cueOf(target as Element | null);
      if (cue) {
        this.play(cue);
      }
    });
    page.addEventListener("input", ({ target }) => {
      const gauge = target as HTMLInputElement;
      if (gauge.type === "range") {
        const [min, max] = [+gauge.min, +gauge.max];
        this.play("notch", (gauge.valueAsNumber - min) / (max - min));
      }
    });
  }

  /** Une vibration seule, sans son */
  buzz(name: HapticName): void {
    this.haptics.on = loadSettings().haptics;
    this.haptics.play(name);
  }

  play(cue: Cue, height?: number): void {
    this.buzz(CUES[cue]);
    this.sounds.play(cue, height);
  }
}
