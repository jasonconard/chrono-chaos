import type { Fighter } from "../sim/fighter";
import { plungeOf } from "../sim/widow";

/** Entre deux bruits d'ongles : chacun en compte déjà trois (s) */
const TAPS = 0.24;

export interface WidowStage {
  /** Elle est pendue, elle va tomber */
  hang(who: Fighter): void;
  /** Ses ongles se plantent, là où elle est */
  tap(who: Fighter): void;
  /** Un ongle vient-il de se planter ? */
  tapped(who: Fighter): boolean;
}

/** Ce qu'on entend de Veuve Filandre, chez l'hôte comme chez un invité */
export class WidowShow {
  private readonly hung = new Set<number>();
  private readonly quiet = new Map<number, number>();

  constructor(private readonly stage: WidowStage) {}

  update(dt: number, fighters: readonly Fighter[]): void {
    for (const who of fighters) {
      if (who.stunt?.perk !== "web") {
        continue;
      }
      const { id } = who;
      const hangs = who.alive && plungeOf(who) === "hang";
      if (hangs && !this.hung.has(id)) {
        this.hung.add(id);
        this.stage.hang(who);
      } else if (!hangs) {
        this.hung.delete(id);
      }
      const left = (this.quiet.get(id) ?? 0) - dt;
      this.quiet.set(id, left);
      if (who.alive && left <= 0 && this.stage.tapped(who)) {
        this.quiet.set(id, TAPS);
        this.stage.tap(who);
      }
    }
  }
}
