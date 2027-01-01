import type { SoundName } from "../audio/sounds";
import type { GuardLine } from "../audio/guards-bank";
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
  /** Il parle, et coupe ce qu'il disait ; nul : il se tait */
  readonly say: (
    who: Fighter,
    line: GuardLine | null,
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
/** Endormi, il ronfle à ce rythme, après un moment (s) ; et jusqu'où on l'entend (m) */
const SNORE = { first: 1.6, every: 3.4, reach: 7 } as const;
/** Tranquille, il fredonne ou fait son rapport de temps en temps (s) */
const ROUND = { least: 8, more: 9, reach: 10 } as const;
/** Jusqu'où porte sa voix (m) */
const VOICE = 30;
const RADIO = 25;

/** Ce qu'on entend des gardes : leurs doutes, leurs appels, et ceux qui s'endorment */
export class StealthShow {
  private rest = 0;
  private bound = false;
  /** Avant que chaque garde ronfle ou fredonne (s), et ce qu'il fait */
  private readonly waits = new Map<
    Fighter,
    { sleeps: boolean; left: number }
  >();

  constructor(
    private readonly world: World,
    private readonly senses: Senses,
    private readonly random: () => number = Math.random,
  ) {}

  update(dt: number): void {
    this.rest = Math.max(0, this.rest - dt);
    const bound = !!this.world.stealth?.lunge;
    if (bound && !this.bound) {
      this.senses.play("whoosh", 0.6);
    }
    this.bound = bound;
    this.murmur(dt);
  }

  /** Ceux qui dorment ronflent, ceux qui font leur ronde fredonnent */
  private murmur(dt: number): void {
    const { waits, senses } = this;
    for (const { fighter, mood } of this.world.watch?.guards ?? []) {
      const sleeps = fighter.asleep;
      if (!sleeps && (!fighter.alive || mood !== "calm")) {
        waits.delete(fighter);
        continue;
      }
      let wait = waits.get(fighter);
      if (wait?.sleeps !== sleeps) {
        // (jamais tous ensemble)
        wait = { sleeps, left: sleeps ? SNORE.first : this.pause() };
        waits.set(fighter, wait);
      }
      wait!.left -= dt;
      if (wait!.left > 0) {
        continue;
      }
      wait!.left = sleeps ? SNORE.every : this.pause();
      if (sleeps) {
        senses.say(fighter, "snore", 1, SNORE.reach);
      } else {
        senses.say(fighter, "round", 1, ROUND.reach);
      }
    }
  }

  private pause(): number {
    return ROUND.least + ROUND.more * this.random();
  }

  on(event: WorldEvent): void {
    const { senses } = this;
    switch (event.type) {
      case "mood":
        return this.mood(event);
      case "radio":
        senses.say(event.by, "radio", 1, RADIO);
        senses.play("alarm", 0.7);
        return senses.buzz("hurt");
      case "found":
        return senses.say(event.by, "radio", 1, RADIO);
      case "knock":
        senses.say(event.who, null, 0, 1);
        senses.play("thump");
        senses.buzz("strike");
        return senses.fall(event.who);
      case "wake":
        return senses.say(event.who, "wake", 1, 14);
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
        senses.play("spotted", 0.6);
        senses.say(who, "spotted", 1, VOICE);
        senses.buzz("land");
      }
      return;
    }
    if (this.rest > 0) {
      return;
    }
    this.rest = REST;
    const calmer = mood === "calm" || from === "alert";
    senses.say(
      who,
      calmer ? "relief" : mood === "search" ? "seek" : "doubt",
      1,
      VOICE,
    );
  }
}
