/** Vitesse de la secousse, puis du retour (1/s) */
const RISE = 45;
const BACK = 4;

/** Une secousse sur un axe : elle part vite, puis revient d'elle-même */
class Shake {
  /** Ce qui reste à parcourir, et ce qui reste à rendre (rad) */
  private ahead = 0;
  private owed = 0;

  push(angle: number): void {
    this.ahead += angle;
  }

  /**
   * Avance de `dt` ; rend le mouvement du viseur. `hand` : celui de la main. Ce qu'elle
   * a déjà corrigé n'est pas rendu une seconde fois.
   */
  step(dt: number, hand: number): number {
    if (hand * this.owed < 0) {
      const fixed = Math.min(Math.abs(hand), Math.abs(this.owed));
      this.owed -= Math.sign(this.owed) * fixed;
    }
    const go = this.ahead * (1 - Math.exp(-RISE * dt));
    this.ahead -= go;
    const back = this.owed * (1 - Math.exp(-BACK * dt));
    this.owed += go - back;
    return go - back;
  }

  clear(): void {
    this.ahead = this.owed = 0;
  }
}

/** Ce qui déplace le viseur malgré la main : le recul, et les coups reçus */
export class AimKick {
  readonly yaw = new Shake();
  readonly pitch = new Shake();

  clear(): void {
    this.yaw.clear();
    this.pitch.clear();
  }
}
