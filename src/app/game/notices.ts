import type { Notice } from "./hud-state";

/** Le temps d'un message (s) : celui de son fondu (weapon-hud.component.scss) */
export const SHOWN = 2.4;
/** Une grosse annonce laisse lire le message d'avant, et le suivant la laisse lire (s) */
export const READ = 1.3;

/** Ce qui s'écrit au centre de l'écran, et pour combien de temps */
export class Notices {
  current: Notice | null = null;
  private left = 0;
  /** Le prochain, et ce qu'il attend encore (s) */
  private next: { notice: Notice; wait: number } | null = null;
  /** Une alerte, et ce qui la fait durer */
  private alert: { notice: Notice; lasts: () => boolean } | null = null;

  /** `lasts` : le message reste entier tant qu'elle répond oui */
  show(notice: Notice, lasts?: () => boolean): void {
    if (lasts) {
      this.alert = { notice: { ...notice, held: true }, lasts };
      this.current = this.alert.notice;
      return;
    }
    const { current } = this;
    const wait = this.left - (SHOWN - READ);
    if (current && !current.held && !current.big !== !notice.big && wait > 0) {
      this.next = { notice, wait };
      return;
    }
    this.put(notice);
  }

  private put(notice: Notice): void {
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
    if (this.next && (this.next.wait -= dt) <= 0) {
      this.put(this.next.notice);
      this.next = null;
    }
  }

  clear(): void {
    this.current = this.alert = this.next = null;
  }
}
