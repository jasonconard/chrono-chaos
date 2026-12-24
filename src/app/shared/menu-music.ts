import { DOCUMENT, Injectable, inject } from "@angular/core";
import { NavigationStart, Router } from "@angular/router";
import { Music } from "../audio/music";
import { loadSettings } from "../game/settings";
import { nativeFeel } from "./native-feel";

/** Les pages sans musique : le jeu, et l'écoute des voix */
const QUIET = /^\/(jeu|troupe)\b/;

export const hasMusic = (url: string): boolean => !QUIET.test(url);

/** La musique des menus : elle passe d'un écran à l'autre, et s'efface en partie */
@Injectable({ providedIn: "root" })
export class MenuMusic {
  private readonly music = new Music("assets/music/menu.mp3");
  private readonly page = inject(DOCUMENT);
  private url = "/";
  /** Un navigateur attend un appui ; l'app Android joue tout de suite */
  private allowed = nativeFeel() !== null;

  constructor() {
    const { page } = this;
    const router = inject(Router);
    this.url = router.url;
    router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.url = event.url;
        this.refresh();
      }
    });
    // (après le bouton ou la jauge : un volume changé compte déjà)
    for (const type of ["click", "keyup", "input", "visibilitychange"]) {
      page.addEventListener(type, () => {
        this.allowed ||= type !== "visibilitychange";
        this.refresh();
      });
    }
  }

  private refresh(): void {
    this.music.level(loadSettings());
    this.music.play(this.allowed && hasMusic(this.url) && !this.page.hidden);
  }
}
