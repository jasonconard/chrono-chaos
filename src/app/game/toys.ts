import { THINGS } from "../sim/karaoke";
import type { SoundName } from "../audio/sounds";

/** Le tir s'arrête sur la vitre, au millimètre près (m) */
const SKIN = 0.06;

interface Answer {
  readonly sound: SoundName;
  /** Entre deux réponses du même objet : pas une avalanche à chaque balle (s) */
  readonly rest: number;
  /** Une pince fait aussi voler ses peluches, une vitrine ses faux plats */
  readonly prizes?: "plush" | "dishes";
}

const ANSWERS: Readonly<Record<string, Answer>> = {
  pinces: { sound: "squeak", rest: 1.6, prizes: "plush" },
  vitrine: { sound: "dishes", rest: 1.4, prizes: "dishes" },
  "chat-bonheur": { sound: "lucky", rest: 2.2 },
  tambour: { sound: "drum", rest: 0.7 },
  distributeurs: { sound: "coins", rest: 1.4 },
  caisse: { sound: "coins", rest: 1.4 },
  camionnette: { sound: "honk", rest: 1.8 },
  taxi: { sound: "honk", rest: 1.8 },
  bornes: { sound: "arcade", rest: 1.2 },
  danse: { sound: "arcade", rest: 1.2 },
};

export interface Hit {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
}

/** Ce qui répond quand une balle le touche, à Karaoké-chō. Rien que pour rire. */
export class Toys {
  private readonly things = THINGS.filter(({ kind }) => ANSWERS[kind]);
  private readonly rest = this.things.map(() => 0);

  /** `toss` : d'où partent les lots, vers où, et le sol devant la machine */
  constructor(
    private readonly toss: (
      from: Hit & { readonly floor: number },
      what: "plush" | "dishes",
    ) => void,
    private readonly say: (at: Hit, sound: SoundName, kind: string) => void,
  ) {}

  update(dt: number): void {
    this.rest.forEach((left, i) => (this.rest[i] = left - dt));
  }

  hit(hit: Hit): void {
    const { x, y, z, nx, nz } = hit;
    const at = this.things.findIndex(({ min, max }) =>
      [x, y, z].every((v, k) => v > min[k]! - SKIN && v < max[k]! + SKIN),
    );
    if (at < 0 || this.rest[at]! > 0) {
      return;
    }
    const { kind, min } = this.things[at]!;
    const { sound, rest, prizes } = ANSWERS[kind]!;
    this.rest[at] = rest;
    this.say(hit, sound, kind);
    if (prizes) {
      const out = 0.15;
      this.toss(
        { ...hit, x: x + nx * out, z: z + nz * out, floor: min[1] },
        prizes,
      );
    }
  }
}
