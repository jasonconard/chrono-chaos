/** Attente avant la première respiration, puis temps pour prendre son ampleur (s) */
const REST = 0.6;
const SWELL = 1.5;

/** Ampleur (rad) et durée d'une respiration (s) */
const CALM = { sway: 0.01, period: 4.2 } as const;
const WEAK = { sway: 0.018, period: 2.2 } as const;

/** Au repos, le viseur monte et descend au rythme du souffle */
export class Breath {
  private still = 0;
  private phase = 0;
  private at = 0;

  /**
   * Avance de `dt` ; rend le mouvement du viseur vers le haut. Dès qu'on agit, il reste
   * où il est : rien ne le ramène sous le doigt.
   */
  step(dt: number, busy: boolean, weak: boolean): number {
    if (busy) {
      this.still = this.phase = this.at = 0;
      return 0;
    }
    this.still += dt;
    if (this.still < REST) {
      return 0;
    }
    const { sway, period } = weak ? WEAK : CALM;
    this.phase += (dt * Math.PI * 2) / period;
    const swell = Math.min(1, (this.still - REST) / SWELL);
    const next = sway * swell * Math.sin(this.phase);
    const go = next - this.at;
    this.at = next;
    return go;
  }
}
