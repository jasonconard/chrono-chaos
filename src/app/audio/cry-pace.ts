/** Une blessure sur deux seulement fait crier */
const CHANCE = 0.5;
/** Silence entre deux cris de blessure, puis pour une même personne (s) */
const REST = 1.5;
const REST_EACH = 3;

/** Décide qui crie, pour que les cris restent rares. Une chute s'entend toujours. */
export class CryPace {
  private last = -Infinity;
  private readonly each = new Map<number, number>();

  constructor(private readonly random: () => number = Math.random) {}

  /** `mine` : le joueur tire ou est touché. `now` et le reste en secondes. */
  allows(
    now: number,
    who: number,
    { dead, mine }: { dead: boolean; mine: boolean },
  ): boolean {
    const rested =
      now - this.last >= REST &&
      now - (this.each.get(who) ?? -Infinity) >= REST_EACH;
    if (!dead && (!mine || !rested || this.random() >= CHANCE)) {
      return false;
    }
    this.last = now;
    this.each.set(who, now);
    return true;
  }
}
