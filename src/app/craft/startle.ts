import type { Extra } from "./extras-at";

type Point = { readonly x: number; readonly y: number; readonly z: number };

/** Jusqu'où un tir qui passe ou qui tombe effraie, et une explosion (m) */
export const REACH = { shot: 3, blast: 8 } as const;

/** Combien de temps on a peur après le dernier tir, et ce qu'il faut pour y être ou s'en remettre (s) */
interface Temper {
  readonly hold: number;
  readonly rise: number;
  readonly fall: number;
}
export const TEMPERS = {
  person: { hold: 2.5, rise: 0.25, fall: 0.6 },
  beast: { hold: 2.5, rise: 0.12, fall: 0.7 },
  // (le temps de s'envoler, de tourner un peu, et de revenir)
  bird: { hold: 6.4, rise: 1.6, fall: 2.6 },
} as const satisfies Record<string, Temper>;

const BIRDS: readonly string[] = ["corbeau", "pigeon"];
/** (une poule ne vole pas assez pour ça) */
export const isBird = ({ id }: Pick<Extra, "id">): boolean =>
  BIRDS.includes(id);
const temperOf = (one: Extra): Temper =>
  TEMPERS[one.kind === "person" ? "person" : isBird(one) ? "bird" : "beast"];

/** À quelle hauteur on mesure, au milieu du corps (m) */
const MIDDLE = { person: 0.9, beast: 0.2 } as const;
/** Chacun s'en aperçoit un peu plus tôt ou un peu plus tard (s) */
const LAG = 0.2;

/** Ce point est-il à moins de `reach` d'un tir ? Sans `from` (une flèche), seul compte l'impact */
export function brushes(
  from: Point | null,
  to: Point,
  { x, y, z }: Point,
  reach: number,
): boolean {
  const start = from ?? to;
  const dx = to.x - start.x;
  const dy = to.y - start.y;
  const dz = to.z - start.z;
  const along =
    ((x - start.x) * dx + (y - start.y) * dy + (z - start.z) * dz) /
    (dx * dx + dy * dy + dz * dz || 1);
  const t = Math.min(1, Math.max(0, along));
  const gx = start.x + dx * t - x;
  const gy = start.y + dy * t - y;
  const gz = start.z + dz * t - z;
  const gap = Math.sqrt(gx * gx + gy * gy + gz * gz);
  return gap < reach;
}

/**
 * Les nerfs de tous les figurants d'une carte. Un tir tout près fait peur, le suivant fait
 * durer la peur sans la recommencer. Rien n'en passe par le réseau : chaque appareil a les siens.
 */
export class Nerves {
  private readonly tempers: readonly Temper[];
  private readonly spots: readonly Point[];
  /** Ce qu'il reste avant de s'en apercevoir, puis de peur, et depuis quand (s) */
  private readonly lag: Float32Array;
  private readonly left: Float32Array;
  private readonly age: Float32Array;
  /** De 0, tranquille, à 1 */
  private readonly level: Float32Array;

  constructor(all: readonly Extra[]) {
    this.tempers = all.map(temperOf);
    this.spots = all.map(({ kind, x, y, z, scale }) => ({
      ...{ x, y: y + MIDDLE[kind] * scale, z },
    }));
    this.lag = new Float32Array(all.length);
    this.left = new Float32Array(all.length);
    this.age = new Float32Array(all.length);
    this.level = new Float32Array(all.length);
    this.calm();
  }

  /** Un tir, de là à là */
  shot(from: Point | null, to: Point): void {
    this.scare(from, to, REACH.shot);
  }

  blast(at: Point): void {
    this.scare(null, at, REACH.blast);
  }

  step(dt: number): void {
    const { lag, left, age, level, tempers } = this;
    for (let i = 0; i < tempers.length; i++) {
      const { hold, rise, fall } = tempers[i]!;
      if (lag[i]! > 0) {
        lag[i]! -= dt;
        if (lag[i]! <= 0) {
          lag[i] = 0;
          left[i] = hold;
          age[i] = 0;
        }
      } else if (left[i]! > 0) {
        left[i] = Math.max(0, left[i]! - dt);
      }
      age[i]! += dt;
      level[i] =
        left[i]! > 0
          ? Math.min(1, level[i]! + dt / rise)
          : Math.max(0, level[i]! - dt / fall);
    }
  }

  isScared(i: number): boolean {
    return this.left[i]! > 0;
  }

  /** De 0, tranquille, à 1, en douceur */
  fear(i: number): number {
    const t = this.level[i]!;
    return t * t * (3 - 2 * t);
  }

  /** Depuis quand il a peur (s) ; infini s'il n'a encore rien entendu */
  since(i: number): number {
    return this.age[i]!;
  }

  /** Tout le monde a oublié */
  calm(): void {
    this.lag.fill(0);
    this.left.fill(0);
    this.level.fill(0);
    this.age.fill(Infinity);
  }

  private scare(from: Point | null, to: Point, reach: number): void {
    const { spots, lag, left, tempers } = this;
    for (let i = 0; i < spots.length; i++) {
      if (!brushes(from, to, spots[i]!, reach)) {
        continue;
      }
      if (left[i]! > 0) {
        left[i] = tempers[i]!.hold;
      } else if (lag[i] === 0) {
        lag[i] = 0.02 + LAG * ((i * 0.618) % 1);
      }
    }
  }
}
