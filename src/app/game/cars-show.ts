import { CAR, type Car, type CarEvent, engineOf } from "../sim/cars";
import type { Fire } from "../render/flames";

type Spot = Record<"x" | "y" | "z", number>;
export type CarSound =
  "dent" | "vapour" | "kindle" | "wreck" | "scrap" | "embers";

/** Ce que le spectacle demande au reste du jeu */
export interface CarStage {
  hear(at: Spot, sound: CarSound, loud: number, reach?: number): void;
  smoke(at: Spot, pale: boolean): void;
}

/** Flammes par moteur */
export const TONGUES = 6;
/** Temps pour prendre (s), puis ce que dure le feu de l'épave et sa fumée */
const CATCH = 0.5;
const [SMOULDER, FUME] = [9, 26];
/** Bouffées par seconde : elle fume, elle brûle, elle refroidit */
const PUFFS = { whole: 0, smoke: 9, burn: 16, wreck: 7 } as const;
/** Après l'explosion (s) : le capot retombe, puis la tôle craque */
const AFTER = [
  [0.45, "scrap", 1.1, 26],
  [2.2, "embers", 0.7, 12],
] as const;
/** Entre deux balles qui sonnent (s) : une rafale ne doit pas tout couvrir */
const REST = 0.07;
const TURN = 2.39996;

/** Les voitures se font entendre : la tôle, la fumée, le feu, l'explosion et l'épave */
export class CarsShow {
  /** Les flammes de chaque moteur, à suivre des yeux ; taille 0 si éteintes */
  readonly flames: readonly { -readonly [K in keyof Fire]: Fire[K] }[];
  /** Ce qu'il reste à entendre de chaque épave */
  private readonly next: number[];
  private readonly due: number[];
  private rest = 0;
  private time = 0;

  constructor(
    private readonly cars: readonly Car[],
    private readonly stage: CarStage,
    private readonly random: () => number = Math.random,
  ) {
    this.flames = cars.flatMap(() =>
      Array.from({ length: TONGUES }, () => ({ x: 0, y: 0, z: 0, size: 0 })),
    );
    // (une épave déjà là à l'arrivée se tait)
    this.next = cars.map(({ mode }) => (mode === "wreck" ? AFTER.length : 0));
    this.due = cars.map(() => 0);
  }

  get lit(): boolean {
    return this.flames.some(({ size }) => size > 0);
  }

  on({ at, state }: CarEvent): void {
    const from = engineOf(this.cars[at]!.spot);
    if (state === "smoke") {
      this.stage.hear(from, "vapour", 1);
    } else if (state === "burn") {
      this.stage.hear(from, "kindle", 1.4);
    } else {
      this.stage.hear(from, "wreck", 1.6);
      this.next[at] = 0;
    }
  }

  /** Une balle a touché quelque chose : la tôle sonne */
  hit({ x, y, z }: Spot): void {
    if (this.rest > 0) {
      return;
    }
    const ease = CAR.ease;
    const struck = this.cars.some(({ spot: { body } }) =>
      [x, y, z].every(
        (v, k) => v > body.min[k]! - ease && v < body.max[k]! + ease,
      ),
    );
    if (struck) {
      this.rest = REST;
      this.stage.hear({ x, y, z }, "dent", 1);
    }
  }

  update(dt: number): void {
    this.time += dt;
    this.rest -= dt;
    this.cars.forEach((car, i) => {
      const from = engineOf(car.spot);
      this.burn(car, i, from);
      this.fume(car, i, from, dt);
      const then = AFTER[this.next[i]!];
      if (car.mode === "wreck" && then && car.since >= then[0]) {
        this.next[i]!++;
        this.stage.hear(from, then[1], then[2], then[3]);
      }
    });
  }

  private burn({ mode, since }: Car, i: number, from: Spot): void {
    const force =
      mode === "burn"
        ? Math.min(1, since / CATCH)
        : mode === "wreck"
          ? Math.max(0, 1 - since / SMOULDER) * 0.7
          : 0;
    for (let n = 0; n < TONGUES; n++) {
      const tongue = this.flames[i * TONGUES + n]!;
      const far = 0.16 + Math.sqrt(n / TONGUES) * 0.5;
      const beat = 1 + 0.2 * Math.sin(this.time * 9 + n * 2.1 + i);
      tongue.x = from.x + Math.cos(n * TURN) * far;
      tongue.z = from.z + Math.sin(n * TURN) * far;
      tongue.y = from.y - 0.12;
      tongue.size = force * beat * (2.4 - far * 1.4);
    }
  }

  private fume({ mode, since }: Car, i: number, from: Spot, dt: number): void {
    const fades = mode === "wreck" ? Math.max(0, 1 - since / FUME) : 1;
    this.due[i]! += PUFFS[mode] * fades * dt;
    while (this.due[i]! >= 1) {
      this.due[i]!--;
      const off = () => (this.random() - 0.5) * 0.9;
      const at = { x: from.x + off(), y: from.y + 0.1, z: from.z + off() };
      this.stage.smoke(at, mode === "smoke");
    }
  }
}
