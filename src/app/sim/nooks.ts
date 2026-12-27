import type { Nav } from "./nav";
import type { Rng } from "./rng";

/** Côté d'un coin, et hauteur au-delà de laquelle c'est un autre étage (m) */
const SIDE = 4;
const STOREY = 3;
/** Parmi combien de coins tirés au hasard on garde le plus tranquille */
const DRAWN = 5;
/** Au-delà, un coin est oublié ; ce que vaut un autre étage (s) */
const FORGOTTEN = 60;
const ELSEWHERE = 30;

interface Nook {
  readonly cells: number[];
  readonly y: number;
  last: number;
}

/**
 * Les coins d'une carte, et depuis quand personne n'y est passé : un robot sans rien à
 * faire va voir ceux que tout le monde oublie. Un petit toit compte autant qu'un bout de
 * rue : au hasard des cases, on n'y monterait presque jamais.
 */
export class Nooks {
  private readonly nooks = new Map<number, Nook>();
  private readonly list: Nook[] = [];
  private now = 0;

  constructor(nav: Nav) {
    nav.eachCell((cell) => {
      const key = keyOf(nav.x(cell), nav.height(cell), nav.z(cell));
      let nook = this.nooks.get(key);
      if (!nook) {
        nook = { cells: [], y: nav.height(cell), last: -Infinity };
        this.nooks.set(key, nook);
        this.list.push(nook);
      }
      nook.cells.push(cell);
    });
  }

  /** Quelqu'un est là, maintenant (s) */
  tread(x: number, y: number, z: number, now: number): void {
    const nook = this.nooks.get(keyOf(x, y, z));
    this.now = now;
    if (nook) {
      nook.last = now;
    }
  }

  /** Une case dans un coin oublié, plutôt à un autre étage que `y` */
  quiet(rng: Rng, y: number): number {
    const any = <T>(all: readonly T[]) => all[Math.floor(rng() * all.length)]!;
    let best = any(this.list);
    let most = -1;
    for (let i = 0; i < DRAWN; i++) {
      const nook = any(this.list);
      const other = Math.abs(nook.y - y) > STOREY / 2;
      const calm =
        Math.min(this.now - nook.last, FORGOTTEN) + (other ? ELSEWHERE : 0);
      if (calm > most) {
        [best, most] = [nook, calm];
      }
    }
    return any(best.cells);
  }
}

const keyOf = (x: number, y: number, z: number): number =>
  (Math.floor(x / SIDE) + 512) * 1048576 +
  (Math.floor(z / SIDE) + 512) * 1024 +
  Math.floor((y + 0.7) / STOREY) +
  512;
