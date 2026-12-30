export interface Walker {
  x: number;
  y: number;
  z: number;
  grounded: boolean;
  /** Accroupi, en glissade, à couvert, en plein passage d'obstacle : il ne fait pas de bruit */
  still: boolean;
}

export const STRIDE = {
  /** D'un pied à l'autre, en marchant et en courant (m) */
  short: 0.85,
  long: 1.95,
  /** Allures de ces deux foulées (m/s) ; en dessous de `least`, on piétine en silence */
  walk: 2,
  run: 6.5,
  least: 0.6,
  /** Force d'un pas en marchant ; 1 en courant */
  soft: 0.45,
  /** En l'air moins longtemps, ce n'est qu'une marche (s) ; à `hard`, la chute est la plus forte */
  hop: 0.16,
  hard: 0.6,
} as const;
/** Plus rapide que ça, ce n'est pas un pas : on l'a téléporté ou soufflé (m/s) */
const LEAP = 25;

interface Pace {
  x: number;
  z: number;
  /** Chemin depuis le dernier pied posé (m), et temps en l'air (s) */
  gone: number;
  aloft: number;
  speed: number;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Quand chacun pose le pied, et avec quelle force : d'après le chemin fait, seulement */
export class Footsteps {
  private readonly paces = new Map<number, Pace>();

  /** Force du pas posé à cet instant par `who` : de 0, aucun, à 1 */
  step(who: number, at: Walker, dt: number): number {
    const pace = this.paces.get(who);
    if (!pace) {
      this.paces.set(who, {
        ...{ x: at.x, z: at.z, gone: 0, aloft: 0, speed: 0 },
      });
      return 0;
    }
    const way = Math.hypot(at.x - pace.x, at.z - pace.z);
    [pace.x, pace.z] = [at.x, at.z];
    if (way > LEAP * dt) {
      [pace.gone, pace.aloft, pace.speed] = [0, 0, 0];
      return 0;
    }
    if (!at.grounded) {
      pace.aloft += dt;
      return 0;
    }
    const { aloft } = pace;
    pace.aloft = 0;
    if (aloft > STRIDE.hop) {
      pace.gone = 0;
      return at.still ? 0 : 0.7 + 0.5 * clamp(aloft / STRIDE.hard);
    }
    // (en ligne, un corps avance par à-coups : on lisse son allure)
    pace.speed += (way / dt - pace.speed) * Math.min(1, dt * 12);
    if (at.still || pace.speed < STRIDE.least) {
      pace.gone = 0;
      return 0;
    }
    const k = clamp((pace.speed - STRIDE.walk) / (STRIDE.run - STRIDE.walk));
    pace.gone += way;
    if (pace.gone < STRIDE.short + (STRIDE.long - STRIDE.short) * k) {
      return 0;
    }
    pace.gone = 0;
    return STRIDE.soft + (1 - STRIDE.soft) * k;
  }

  /** Il est parti, ou mort : le prochain pas repart de zéro */
  forget(who: number): void {
    this.paces.delete(who);
  }
}
