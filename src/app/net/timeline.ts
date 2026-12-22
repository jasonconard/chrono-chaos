/** Retard voulu sur le dernier état reçu (s) : de quoi absorber une perte */
export const DELAY = 0.1;
/** Au-delà, on saute plutôt que de rattraper (s) */
const LOST = 0.5;

export interface Moment<T> {
  readonly from: T;
  readonly to: T;
  /** De 0 à 1 entre les deux */
  readonly k: number;
}

/**
 * Rejoue avec un léger retard des états reçus de travers : l'heure est celle de
 * l'émetteur, et avance sans à-coup même si les messages arrivent par paquets.
 */
export class Timeline<T> {
  private list: { at: number; state: T }[] = [];
  private clock = -Infinity;

  /** Heure de l'émetteur à l'écran en ce moment */
  get now(): number {
    return this.clock;
  }

  push(at: number, state: T): void {
    const last = this.list.at(-1);
    // (arrivé après un plus récent : inutile)
    if (!last || at > last.at) {
      this.list.push({ at, state });
    }
  }

  clear(): void {
    this.list = [];
    this.clock = -Infinity;
  }

  advance(dt: number): Moment<T> | null {
    const { list } = this;
    const last = list.at(-1);
    if (!last) {
      return null;
    }
    // (au premier état reçu, l'heure se cale dessus)
    this.clock = Math.max(this.clock + dt, last.at - DELAY - LOST * 2);
    const late = last.at - DELAY - this.clock;
    this.clock += Math.abs(late) < LOST ? late * Math.min(1, dt * 3) : late;
    while (list.length > 1 && list[1]!.at <= this.clock) {
      list.shift();
    }
    const first = list[0]!;
    const next = list[1] ?? first;
    const span = next.at - first.at;
    const k = span > 0 ? (this.clock - first.at) / span : 0;
    return {
      ...{ from: first.state, to: next.state },
      k: Math.min(1, Math.max(0, k)),
    };
  }
}
