import type { Nav } from "./nav";
import type { Rng } from "./rng";
import type { MoverSpot } from "./works";

/** Côté d'un coin, et hauteur au-delà de laquelle c'est un autre étage (m) */
const SIDE = 4;
const STOREY = 3;
/** Parmi combien de coins tirés au hasard on garde le plus tranquille */
const DRAWN = 5;
/** Au-delà, un coin est oublié ; ce que vaut un autre étage (s) */
const FORGOTTEN = 60;
const ELSEWHERE = 30;

/** Derrière une porte secrète : d'où à où on est dedans, et de part et d'autre du passage (m) */
const [PAST, DEEP, ASIDE] = [0.7, 3.5, 1.5];
/** Celui qui passe à cette distance y jette un œil ; de plus loin, un combat l'arrête (m) */
const CLOSE = 16;
/** Celui qui y part y va seul : les autres attendent autant qu'il arrive (s) */
const TRUSTED = 40;

/** Un côté d'une porte secrète */
interface Hidden {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly inside: (x: number, y: number, z: number) => boolean;
  readonly cells: number[];
  last: number;
}

interface Nook {
  readonly cells: number[];
  readonly y: number;
  last: number;
}

/**
 * Les coins d'une carte, et depuis quand personne n'y est passé : un robot sans rien à
 * faire va voir ceux que tout le monde oublie. Un petit toit compte autant qu'un bout de
 * rue : au hasard des cases, on n'y monterait presque jamais. Un cabinet secret n'a que
 * quelques cases : un robot curieux y passe de temps en temps.
 */
export class Nooks {
  private readonly nooks = new Map<number, Nook>();
  private readonly list: Nook[] = [];
  private readonly hidden: readonly Hidden[];
  private now = 0;

  constructor(nav: Nav, movers: readonly MoverSpot[] = []) {
    this.hidden = movers
      .filter(({ kind }) => kind === "secret")
      .flatMap((door) => [-1, 1].map((way) => sideOf(door, way)));
    nav.eachCell((cell) => {
      const spot = [nav.x(cell), nav.height(cell), nav.z(cell)] as const;
      this.hidden.forEach(({ inside, cells }) => {
        if (inside(...spot)) {
          cells.push(cell);
        }
      });
      const key = keyOf(...spot);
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
    for (const side of this.hidden) {
      if (side.inside(x, y, z)) {
        side.last = now;
      }
    }
  }

  /** Une case derrière une porte secrète toute proche, où personne ne va plus ; ou -1 */
  peek(rng: Rng, x: number, y: number, z: number): number {
    const { hidden, now } = this;
    // (de ses deux côtés, celui de la salle vient d'être vu : reste le cabinet)
    let best: Hidden | null = null;
    for (const side of hidden) {
      const old = side.cells.length > 0 && now - side.last > FORGOTTEN;
      const near = Math.hypot(side.x - x, side.z - z) < CLOSE;
      if (
        old &&
        near &&
        Math.abs(side.y - y) < 1 &&
        (!best || side.last < best.last)
      ) {
        best = side;
      }
    }
    if (!best) {
      return -1;
    }
    best.last = now - FORGOTTEN + TRUSTED;
    return best.cells[Math.floor(rng() * best.cells.length)]!;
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

function sideOf({ min, max, along }: MoverSpot, way: number): Hidden {
  const [across, beside] =
    along === "x" ? ([2, 0] as const) : ([0, 2] as const);
  const [face, middle] = [across, beside].map(
    (axis) => (min[axis]! + max[axis]!) / 2,
  ) as [number, number];
  const [x, z] = across === 0 ? [face, middle] : [middle, face];
  return {
    ...{ x, y: min[1], z },
    inside: (x, y, z) => {
      const [deep, off] = across === 0 ? [x, z] : [z, x];
      const far = (deep - face) * way;
      const facing = far > PAST && far < DEEP && Math.abs(off - middle) < ASIDE;
      return facing && Math.abs(y - min[1]) < 1;
    },
    ...{ cells: [], last: -Infinity },
  };
}

const keyOf = (x: number, y: number, z: number): number =>
  (Math.floor(x / SIDE) + 512) * 1048576 +
  (Math.floor(z / SIDE) + 512) * 1024 +
  Math.floor((y + 0.7) / STOREY) +
  512;
