import type { Block } from "../sim/room";
import { type Ray, castRay } from "../sim/ray";
import { STOREY, type Where } from "./blueprint";
import { shiftOf } from "./build-room";
import type { Lattice } from "./lattice";
import type { Box } from "./shapes";
import { storeyAt } from "./storeys";
import { enters, touchable } from "./things";

/** On retouche ce qui est à portée de voix, et on tient à bout de bras (m) */
const [FAR, ARM] = [8, 6];
/** Un objet accroché affleure son mur : à cela près, il est devant (m) */
const FLUSH = 0.08;
/** Ce qu'on tient reste devant le mur qu'on regarde (m) */
const BEFORE = 0.2;

/** L'étage où l'on a les pieds, ou que l'on regarde */
export const levelOf = (y: number): number => Math.floor(y / STOREY + 0.05);

/** Ce qu'on vise pendant la visite. Les regards sont dans le monde du jeu. */
export class Sight {
  private readonly shift: readonly [number, number];
  /** Les morceaux exacts de chaque objet, puis sa boîte : de quoi viser entre des pieds */
  private readonly fine: readonly (readonly Box[])[];
  private readonly whole: readonly (readonly Box[])[];

  constructor(
    private readonly lattice: Lattice,
    private readonly blocks: readonly Block[],
  ) {
    const { things = [] } = lattice.plan;
    this.shift = shiftOf(lattice);
    this.fine = things.map((thing) => touchable(thing, false));
    this.whole = things.map((thing) => touchable(thing, true));
  }

  /** L'objet visé : son rang, et à combien de mètres. Jamais à travers un mur. */
  aim(ray: Ray): { readonly at: number; readonly far: number } | null {
    const wall = castRay(ray, this.blocks, [], FAR)?.t ?? FAR;
    const straight = this.onGrid(ray);
    for (const boxes of [this.fine, this.whole]) {
      let [at, far] = [-1, wall + FLUSH];
      boxes.forEach((some, k) => {
        for (const box of some) {
          const t = enters(straight, box);
          if (t < far) {
            [at, far] = [k, t];
          }
        }
      });
      if (at >= 0) {
        return { at, far };
      }
    }
    return null;
  }

  /**
   * Où se poserait ce qu'on tient : ce qu'on regarde, à bout de bras, devant les murs.
   * `far` : jusqu'où rien ne l'arrête (m, à plat) ; `up` : la hauteur qu'on regarde,
   * depuis le sol de cet étage (m).
   */
  reach(ray: Ray): Where & { readonly far: number; readonly up: number } {
    const hit = castRay(ray, this.blocks, [], 4 * ARM);
    const flat = Math.hypot(ray.dx, ray.dz);
    const floor = !!hit && hit.ny > 0.5;
    const gone = hit ? hit.t * flat - (floor ? 0 : BEFORE) : ARM;
    const far = Math.max(0, Math.min(ARM, gone));
    // (à la verticale, on ne sait plus vers où : sous ses pieds)
    const [ux, uz] = flat > 1e-6 ? [ray.dx / flat, ray.dz / flat] : [0, 0];
    const level = floor
      ? this.level(hit.x, hit.y + 0.1, hit.z)
      : this.level(ray.x, ray.y - 1, ray.z);
    // (au-delà du bras : là où passe le regard)
    const y = hit && gone <= ARM ? hit.y : ray.y + (ray.dy / flat) * far;
    return {
      x: ray.x + ux * far - this.shift[0],
      z: ray.z + uz * far - this.shift[1],
      ...{ level, far, up: y - level * STOREY },
    };
  }

  /** L'étage de ce point du monde ; dehors, celui du terrain dessous */
  private level(x: number, y: number, z: number): number {
    const { lattice, shift } = this;
    const [gx, gz] = [x - shift[0], z - shift[1]];
    return lattice.soilAt(Math.floor(gx), Math.floor(gz)) === null
      ? levelOf(y)
      : storeyAt(lattice, gx, y, gz);
  }

  /** Ce regard, dans le repère de la carte */
  onGrid({ x, y, z, dx, dy, dz }: Ray) {
    const [sx, sz] = this.shift;
    return {
      from: [x - sx, y, z - sz] as const,
      way: [dx, dy, dz] as const,
    };
  }
}
