import type { CastId } from "../sim/cast";
import type { Fighter } from "../sim/fighter";
import { NECK, type Knot } from "../sim/neck";
import type { Perk } from "../sim/perks";
import { PERKS } from "../sim/perks";
import { createStunt } from "../sim/stunt";
import { type Face, faceOf } from "./faceless";
import { outOf } from "./long-neck";

/** Son animation (design/roster/yokai.py), sa durée (s), et l'atout dont elle a les effets */
const FLAIRS: Readonly<
  Partial<Record<CastId, readonly [string, number, Perk | null]>>
> = {
  personne: ["Wipe", 1.5, "wipe"],
  pepin: ["Loom", 1.8, null],
  glouglou: ["Salut", 2.1, "spout"],
  etirette: ["Stretch", 2.2, "stretch"],
  rancune: ["Loom", 4, null],
  filandre: ["Weave", 1.7, "web"],
};

/** Entre deux fois, il danse (s) : deux tours de sa danse */
const REST = 3.2;
/** Il se penche assez pour que l'eau tombe (s) : « Salut » */
const SPILL = 0.9;
/** Pépin tire la langue à ces moments (s) */
const LASHES = [0.15, 0.75, 1.3] as const;

const ramp = (from: number, to: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

type Place = Knot & { readonly yaw: number };

/**
 * Le geste qui n'est qu'à lui, pour une victoire ou dans un menu : Personne s'essuie le
 * visage, Pépin tire la langue… Il emprunte les gestes de la Horde, sans rien attaquer :
 * `who` se lit comme un combattant, mais les règles n'en savent rien.
 */
export class Flair {
  static of(cast: CastId, body: Place): Flair | null {
    const own = FLAIRS[cast];
    return own ? new Flair(cast, body, ...own) : null;
  }

  readonly who: Pick<Fighter, "stunt" | "cast" | "alive" | "since"> & {
    readonly body: Place;
    readonly feral: boolean;
  };
  /** Pépin : un coup de langue part à cet instant */
  lash = false;
  private t = -1;

  private constructor(
    cast: CastId,
    body: Place,
    readonly clip: string,
    readonly time: number,
    perk: Perk | null,
  ) {
    const stunt = perk && createStunt(perk, 0);
    if (stunt && perk === "web") {
      stunt.trick = "silk";
    }
    this.who = { cast, body, stunt, alive: true, since: 99, feral: true };
  }

  /** Il est en train de le faire */
  get playing(): boolean {
    return this.t >= 0 && this.t < this.time;
  }

  /** Il commence, il continue, ou il se repose avant la fois d'après */
  step(dt: number): "start" | "on" | "rest" {
    const before = this.t;
    if (before < 0 || before >= this.time + REST) {
      this.at(0);
      return "start";
    }
    this.at(before + dt);
    const { cast } = this.who;
    this.lash =
      cast === "pepin" && LASHES.some((at) => before < at && this.t >= at);
    return this.playing ? "on" : "rest";
  }

  /** Il s'arrête là, et reprendra du début */
  stop(): void {
    this.at(-1);
  }

  private at(t: number): void {
    this.t = t;
    this.lash = false;
    const { stunt } = this.who;
    if (stunt) {
      const { playing } = this;
      stunt.since = playing ? t : null;
      stunt.done = playing && t > PERKS.wipe.windup;
      stunt.bow = stunt.dry = playing && t > SPILL;
    }
  }

  /** Son visage reste lisse : il n'essuie plus rien */
  get face(): Face {
    return { face: 0, cloth: this.playing ? faceOf(this.who).cloth : 0 };
  }

  /** De combien ses cheveux se dressent, de 0 à 1 */
  get lift(): number {
    const { t, time } = this;
    return this.who.cast === "rancune" && this.playing
      ? ramp(0.2, 1.4, t) * (1 - ramp(time - 1, time, t))
      : 0;
  }

  /** Ce qu'il prend de haut en plus (m) */
  get tall(): number {
    return outOf(this.who) * NECK.high;
  }
}
