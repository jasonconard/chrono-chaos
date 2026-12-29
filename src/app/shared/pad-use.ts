import { DOCUMENT, Injectable, inject } from "@angular/core";

/**
 * Tient-on la manette en ce moment ? Le doigt, la souris ou le clavier la font oublier.
 * `data-pad` sur la page montre les touches de la manette dans les menus.
 */
@Injectable({ providedIn: "root" })
export class PadUse {
  private readonly page = inject(DOCUMENT);
  on = false;

  constructor() {
    this.page.addEventListener("pointerdown", () => this.drop());
    this.page.addEventListener("mousemove", ({ movementX, movementY }) => {
      // (le navigateur en invente d'immobiles quand la page change)
      if (movementX || movementY) {
        this.drop();
      }
    });
  }

  take(): void {
    this.set(true);
  }

  drop(): void {
    this.set(false);
  }

  private set(on: boolean): void {
    if (on !== this.on) {
      this.on = on;
      this.page.documentElement.toggleAttribute("data-pad", on);
    }
  }
}
