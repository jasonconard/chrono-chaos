import { type Rng, createRng } from "../../sim/rng";

/** Des tirages reproductibles : la même graine, les mêmes choix */
export class Dice {
  private readonly rng: Rng;

  constructor(seed: number) {
    this.rng = createRng(seed);
  }

  /** De 0 à 1 */
  next(): number {
    return this.rng();
  }

  /** Un entier, bornes comprises */
  int(low: number, high: number): number {
    return low + Math.floor(this.rng() * (Math.max(low, high) - low + 1));
  }

  chance(odds: number): boolean {
    return this.rng() < odds;
  }

  pick<T>(all: readonly T[]): T {
    return all[Math.floor(this.rng() * all.length)]!;
  }

  shuffled<T>(all: readonly T[]): T[] {
    return all
      .map((one) => ({ one, rank: this.rng() }))
      .sort((a, b) => a.rank - b.rank)
      .map(({ one }) => one);
  }
}
