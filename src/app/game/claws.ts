import { THINGS } from "../sim/karaoke";

/** Une pince vidée se recharge : pas une avalanche à chaque balle (s) */
const REST = 1.6;
/** Le tir s'arrête sur la vitre, au millimètre près (m) */
const SKIN = 0.06;

interface Hit {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
}

/** Une balle dans une pince à peluches fait voler les lots. Rien que pour rire. */
export class Claws {
  private readonly boxes = THINGS.filter(({ kind }) => kind === "pinces");
  private readonly rest = this.boxes.map(() => 0);

  /** `toss` : d'où partent les lots, vers où, et le sol devant la machine */
  constructor(
    private readonly toss: (from: Hit & { readonly floor: number }) => void,
  ) {}

  update(dt: number): void {
    this.rest.forEach((left, i) => (this.rest[i] = left - dt));
  }

  hit({ x, y, z, nx, ny, nz }: Hit): void {
    const at = this.boxes.findIndex(({ min, max }) =>
      [x, y, z].every((v, k) => v > min[k]! - SKIN && v < max[k]! + SKIN),
    );
    if (at < 0 || this.rest[at]! > 0) {
      return;
    }
    this.rest[at] = REST;
    const out = 0.15;
    const floor = this.boxes[at]!.min[1];
    this.toss({ x: x + nx * out, y, z: z + nz * out, nx, ny, nz, floor });
  }
}
