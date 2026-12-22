import { Injectable, computed, signal } from "@angular/core";

/** L'offre d'installation du navigateur (Chrome, Edge, Android) */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type InstallWindow = Window & { __installPrompt?: InstallPromptEvent | null };

/** Installer le jeu : l'offre du navigateur, ou les instructions sur iPhone et iPad */
@Injectable({ providedIn: "root" })
export class PwaInstallService {
  private readonly prompt = signal<InstallPromptEvent | null>(
    (window as InstallWindow).__installPrompt ?? null,
  );
  readonly installed = signal(standalone());
  /** Pas d'offre sur iOS : l'ajout se fait par le menu Partager */
  readonly ios =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  readonly canPrompt = computed(
    () => !this.installed() && this.prompt() !== null,
  );

  constructor() {
    window.addEventListener("installpromptready", () =>
      this.prompt.set((window as InstallWindow).__installPrompt ?? null),
    );
    window.addEventListener("appinstalled", () => this.installed.set(true));
  }

  async install(): Promise<void> {
    const event = this.prompt();
    if (!event) {
      return;
    }
    // (une offre ne sert qu'une fois)
    (window as InstallWindow).__installPrompt = null;
    this.prompt.set(null);
    await event.prompt();
    if ((await event.userChoice).outcome === "accepted") {
      this.installed.set(true);
    }
  }
}

function standalone(): boolean {
  return (
    !!window.matchMedia?.("(display-mode: standalone)").matches ||
    !!window.matchMedia?.("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
