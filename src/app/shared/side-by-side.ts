import { Injectable, computed, effect, inject, signal } from "@angular/core";
import { NavigationEnd, Router } from "@angular/router";
import { loadSettings } from "../game/settings";
import { Mirror } from "./mirror";

/**
 * L'écran coupé en deux pour une télé 3D : à gauche la page, serrée de moitié ; à droite sa
 * copie. Chaque œil voit donc le même menu et le même HUD, nets, à la surface de la télé. Le
 * jeu, lui, dessine une vraie image par œil (render/eyes.ts).
 */
@Injectable({ providedIn: "root" })
export class SideBySide {
  private readonly wanted = signal(loadSettings().stereo);
  private readonly editing = signal(false);
  /** Réglé, et possible ici : l'éditeur se dessine au doigt, sur toute la largeur */
  readonly on = computed(() => this.wanted() && !this.editing());
  private mirror: Mirror | null = null;

  constructor() {
    inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.editing.set(/^\/editeur\b/.test(event.urlAfterRedirects));
      }
    });
  }

  /** Coupe cette page en deux quand il le faut ; à appeler dans son constructeur */
  follow(page: HTMLElement): void {
    effect((onCleanup) => {
      if (!this.on()) {
        return;
      }
      const { classList } = document.documentElement;
      classList.add("side-by-side");
      this.mirror = new Mirror(page);
      onCleanup(() => {
        classList.remove("side-by-side");
        this.mirror?.dispose();
        this.mirror = null;
      });
    });
  }

  want(stereo: boolean): void {
    this.wanted.set(stereo);
  }
}
