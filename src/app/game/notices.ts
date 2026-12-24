import type { Notice } from "./hud-state";

/** Le temps d'un message (s) : celui de son fondu (weapon-hud.component.scss) */
export const SHOWN = 2.4;

/** Ce qui s'écrit au centre de l'écran, et pour combien de temps */
export class Notices {
  current: Notice | null = null;
  private left = 0;
  /** Une alerte, et ce qui la fait durer */
  private alert: { notice: Notice; lasts: () => boolean } | null = null;

  /** `lasts` : le message reste entier tant qu'elle répond oui */
  show(notice: Notice, lasts?: () => boolean): void {
    if (lasts) {
      this.alert = { notice: { ...notice, held: true }, lasts };
      this.current = this.alert.notice;
      return;
    }
    this.current = notice;
    this.left = SHOWN;
  }

  update(dt: number): void {
    if (this.alert && !this.alert.lasts()) {
      this.current = this.current?.held ? null : this.current;
      this.alert = null;
    }
    if (this.current && !this.current.held && (this.left -= dt) <= 0) {
      this.current = this.alert?.notice ?? null;
    }
  }

  clear(): void {
    this.current = this.alert = null;
  }
}
