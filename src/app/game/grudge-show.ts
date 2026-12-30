import type { Fighter } from "../sim/fighter";
import { gloomAt, phaseOf } from "../sim/grudge";

/** Ce que le jeu en fait voir et entendre */
export interface GrudgeStage {
  /** De l'encre gicle là */
  ink(at: { x: number; y: number; z: number }): void;
  /** Elle surgit */
  surge(who: Fighter): void;
}

/** Ce qui s'éteint quand elle prépare son coup, par seconde */
const FADE = { down: 4, up: 1.4 } as const;

/** Suit les plongeons de Dame Rancune, chez l'hôte comme chez un invité */
export class GrudgeShow {
  /** Ce que les lumières perdent ici, de 0 à 1 */
  gloom = 0;
  private readonly seen = new Map<number, ReturnType<typeof phaseOf>>();
  private readonly left = new Map<
    number,
    { x: number; y: number; z: number }
  >();

  constructor(private readonly stage: GrudgeStage) {}

  update(dt: number, fighters: readonly Fighter[], ear: Fighter): void {
    for (const who of fighters) {
      if (who.stunt?.perk !== "sink") {
        continue;
      }
      const phase = who.alive ? phaseOf(who) : null;
      const before = this.seen.get(who.id) ?? null;
      this.seen.set(who.id, phase);
      if (phase !== before) {
        this.turn(who, before, phase);
      }
      // (sous l'encre, son corps est déjà ailleurs)
      if (phase !== "under") {
        const { x, y, z } = who.body;
        this.left.set(who.id, { x, y, z });
      }
    }
    const goal = gloomAt(fighters, ear.body);
    const step = (goal > this.gloom ? FADE.down : FADE.up) * dt;
    this.gloom +=
      Math.sign(goal - this.gloom) *
      Math.min(step, Math.abs(goal - this.gloom));
  }

  private turn(
    who: Fighter,
    before: ReturnType<typeof phaseOf>,
    phase: ReturnType<typeof phaseOf>,
  ): void {
    if (phase === "under") {
      this.stage.ink(this.left.get(who.id) ?? who.body);
    } else if (before === "under") {
      this.stage.ink(who.body);
      if (phase === "surge") {
        this.stage.surge(who);
      }
    }
  }
}
