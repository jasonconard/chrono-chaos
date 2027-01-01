import type { SoundName } from "../audio/sounds";
import type { HapticName } from "../haptics/haptics";
import type { Fighter } from "../sim/fighter";
import type { World, WorldEvent } from "../sim/world";

/** De quoi le faire entendre et sentir */
export interface Senses {
  /** Depuis ce garde, jusqu'à cette distance (m) */
  readonly from: (
    who: Fighter,
    name: SoundName,
    loud: number,
    reach: number,
  ) => void;
  /** Depuis cette caméra */
  readonly lens: (at: number, name: SoundName, loud: number) => void;
  readonly play: (name: SoundName, loud?: number) => void;
  readonly buzz: (name: HapticName) => void;
  readonly fall: (who: Fighter) => void;
}

const LENSES = {
  sees: "spying",
  red: "tattle",
  blind: "dazed",
  back: "awake",
} as const satisfies Record<string, SoundName>;

/** Entre deux doutes, le temps de les distinguer (s) */
const REST = 0.5;

/** Ce qu'on entend des gardes : leurs doutes, leurs appels, et ceux qui s'endorment */
export class StealthShow {
  private rest = 0;
  private bound = false;

  constructor(
    private readonly world: World,
    private readonly senses: Senses,
  ) {}

  update(dt: number): void {
    this.rest = Math.max(0, this.rest - dt);
    const bound = !!this.world.stealth?.lunge;
    if (bound && !this.bound) {
      this.senses.play("whoosh", 0.6);
    }
    this.bound = bound;
  }

  on(event: WorldEvent): void {
    const { senses } = this;
    switch (event.type) {
      case "mood":
        return this.mood(event);
      case "radio":
        senses.from(event.by, "squelch", 1.2, 25);
        senses.play("alarm", 0.7);
        return senses.buzz("hurt");
      case "found":
        return senses.from(event.by, "squelch", 1.2, 25);
      case "knock":
        senses.play("thump");
        senses.buzz("strike");
        return senses.fall(event.who);
      case "wake":
        return senses.from(event.who, "relief", 1.2, 14);
      case "helmet":
        senses.from(event.who, "clonk", 1.4, 40);
        return senses.buzz("hit");
      case "lens":
        senses.lens(event.at, LENSES[event.now], event.now === "red" ? 1.5 : 1);
        return event.now === "red" ? senses.buzz("hurt") : undefined;
      case "can":
        senses.play("pick");
        return senses.buzz("tap");
    }
  }

  private mood({
    who,
    mood,
    from,
  }: Extract<WorldEvent, { type: "mood" }>): void {
    const { senses, world } = this;
    if (mood === "alert") {
      // (ceux qu'on appelle arrivent sans rien dire)
      const caught = !world.stealth?.alarm;
      if (caught) {
        senses.play("spotted", 0.9);
        senses.buzz("land");
      }
      return;
    }
    if (this.rest > 0) {
      return;
    }
    this.rest = REST;
    const calmer = mood === "calm" || from === "alert";
    senses.from(
      who,
      calmer ? "relief" : mood === "search" ? "seek" : "doubt",
      calmer ? 0.8 : 1.3,
      30,
    );
  }
}
