/** Durée d'un pas de simulation (s) : 60 par seconde, quel que soit l'écran */
export const STEP = 1 / 60;

/**
 * Découpe le temps réel en pas fixes. Le reste (0 à 1) sert au rendu pour
 * interpoler entre les deux derniers pas.
 */
export class FixedLoop {
  private rest = 0;

  constructor(
    private readonly tick: (step: number) => void,
    private readonly step = STEP,
    /** Au-delà, le retard est abandonné : onglet caché, gros à-coup */
    private readonly maxSteps = 6,
  ) {}

  /** Avance de `elapsed` secondes ; rend la fraction du pas en cours */
  advance(elapsed: number): number {
    this.rest += Math.max(0, elapsed);
    let steps = Math.floor(this.rest / this.step + 1e-9);
    if (steps > this.maxSteps) {
      steps = this.maxSteps;
      this.rest = steps * this.step;
    }
    this.rest = Math.max(0, this.rest - steps * this.step);
    for (let i = 0; i < steps; i++) {
      this.tick(this.step);
    }
    return Math.min(1, this.rest / this.step);
  }
}
