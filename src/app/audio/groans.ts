import { type Breed, type CastId, UNDEAD, YOKAI } from "../sim/cast";
import { type Clip, GROANS } from "./bank";

export type Throat = keyof typeof GROANS;
export type GroanKind =
  ("rale" | "gag" | "cri") | ("sanglot" | "masque" | "chute");

/** Au-delà, on ne l'entend plus râler (m) */
const REACH = 26;
/** Silence entre deux râles, tous ensemble, puis pour un même mort-vivant (s) */
const REST = { least: 1.5, more: 2.5, each: 5, look: 0.3 };
/** Un râle sur quatre finit en hoquet, en rot, en bâillement ou en rythme */
const GAG = 0.25;

const THROATS = Object.keys(GROANS) as Throat[];

/** Sa gorge : la sienne, ou celle d'un autre de son espèce s'il a été créé */
export function throatOf(voice: CastId, kind: Breed, id: number): Throat {
  const same = THROATS.filter((one) => (UNDEAD[one] ?? YOKAI[one]) === kind);
  return same.find((one) => one === voice) ?? same[id % same.length]!;
}

/** Qui n'a pas de cri râle avant d'attaquer */
export function groanOf(who: Throat, kind: GroanKind): Clip {
  const takes: Readonly<Partial<Record<GroanKind, Clip>>> = GROANS[who];
  return takes[kind] ?? GROANS[who].rale;
}

interface Near {
  readonly id: number;
  /** Sa distance (m) */
  readonly far: number;
}

/** Décide qui râle en marchant : un seul à la fois, et surtout le plus proche */
export class GroanPace {
  private now = 0;
  private wait = REST.least;
  private readonly each = new Map<number, number>();

  constructor(private readonly random: () => number = Math.random) {}

  /** `near` n'est demandé que lorsqu'un râle est dû */
  next(
    dt: number,
    near: () => readonly Near[],
  ): { id: number; gag: boolean } | null {
    this.now += dt;
    if ((this.wait -= dt) > 0) {
      return null;
    }
    const ready = near().filter(
      ({ id, far }) =>
        far < REACH && this.now - (this.each.get(id) ?? -Infinity) >= REST.each,
    );
    const weight = ({ far }: Near) => 1 / (2 + far);
    let left = this.random() * ready.reduce((sum, one) => sum + weight(one), 0);
    const one = ready.find((each) => (left -= weight(each)) <= 0) ?? ready[0];
    if (!one) {
      this.wait = REST.look;
      return null;
    }
    this.each.set(one.id, this.now);
    this.wait = REST.least + this.random() * REST.more;
    return { id: one.id, gag: this.random() < GAG };
  }

  /** Un cri vient de partir : les autres se taisent */
  hush(seconds: number): void {
    this.wait = Math.max(this.wait, seconds);
  }
}
