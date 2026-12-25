import { DestroyRef, Injectable, Injector, inject } from "@angular/core";
import { NavigationEnd, Router } from "@angular/router";
import { fromBase64 } from "./base64";
import { nativeFeel } from "./native-feel";

/** Là où ouvrir une carte ferait perdre une partie, un salon ou un travail en cours */
const BUSY = /^\/(jeu|editeur|creation|en-ligne)\b|retour=en-ligne/;

/** Les cartes touchées dans une autre app (FeelPlugin.java) : elles s'ouvrent ici */
@Injectable({ providedIn: "root" })
export class IncomingFiles {
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private waiting = false;

  constructor() {
    if (!nativeFeel()?.takeFile) {
      return;
    }
    const take = () => void this.take();
    window.addEventListener("chrono-fichier", take);
    const moves = this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.show();
      }
    });
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener("chrono-fichier", take);
      moves.unsubscribe();
    });
    take();
  }

  private async take(): Promise<void> {
    const text = nativeFeel()?.takeFile?.();
    if (!text) {
      return;
    }
    // (l'accueil se passe de tout ce qui sait lire une carte)
    const { Inbox } = await import("../game/inbox");
    await this.injector.get(Inbox).open(fromBase64(text));
    this.waiting = true;
    this.show();
  }

  private show(): void {
    if (this.waiting && !BUSY.test(this.router.url)) {
      this.waiting = false;
      void this.router.navigateByUrl("/cartes/recue");
    }
  }
}
