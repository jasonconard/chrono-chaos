import { STRIDE, type Samples, TONE } from "./bake";
import { type Blueprint, STOREY, type Thing } from "./blueprint";
import { shiftOf } from "./build-room";
import { Lattice } from "./lattice";
import { refitted } from "./obstacles";
import { storeyAt } from "./storeys";
import { ZONE, type Zone } from "./weld";

/** Ce qui se soude et ne se retouche pas pendant une visite */
const SHELL = [
  ...(["ground", "edges", "halls", "houses"] as const),
  ...(["flights", "signs", "mood"] as const),
  ...(["mounds", "ramps", "soft", "pools"] as const),
  // (une plateforme ouvre les balustrades où elle s'arrête)
  ...(["paint", "grass", "fences", "gadgets"] as const),
] as const;

/**
 * Mêmes salles, terrain, escaliers, enseignes et ciel : seuls les objets ont pu changer.
 * Par référence : les cartes partagent ce qui ne change pas.
 */
export const sameShell = (a: Blueprint, b: Blueprint): boolean =>
  SHELL.every((part) => a[part] === b[part]);

/** La grille de cette carte : celle d'avant, si les salles n'ont pas bougé */
export function latticeFor(plan: Blueprint, last: Lattice | null): Lattice {
  if (last?.plan === plan) {
    return last;
  }
  return last && sameShell(plan, last.plan)
    ? refitted(last, plan)
    : new Lattice(plan);
}

/** Ce qui disparaît (rangs dans `from.things`), et ce qui est neuf (objets de `to`) */
export function changesOf(
  { things: before = [] }: Blueprint,
  { things: after = [] }: Blueprint,
): { readonly gone: readonly number[]; readonly fresh: readonly Thing[] } {
  const [old, now] = [new Set(before), new Set(after)];
  return {
    gone: before.flatMap((thing, at) => (now.has(thing) ? [] : [at])),
    fresh: after.filter((thing) => !old.has(thing)),
  };
}

/**
 * Dans quel ordre remplacer les carrés : d'abord ceux où quelque chose a changé, puis de
 * proche en proche, comme la lumière. Ce qui n'est pas un carré (le terrain, l'ombre) passe
 * avec les voisins.
 */
export function orderOf(
  squares: Iterable<string>,
  changed: readonly { readonly x: number; readonly z: number }[],
): string[] {
  const far = (square: string): number => {
    const [i, j] = square.split(",").map((v) => (Number(v) + 0.5) * ZONE);
    return j === undefined
      ? ZONE
      : Math.min(...changed.map(({ x, z }) => Math.hypot(x - i!, z - j)));
  };
  return [...squares]
    .map((square) => ({ square, far: far(square) }))
    .sort((a, b) => a.far - b.far)
    .map(({ square }) => square);
}

/**
 * Cache des objets d'un maillage soudé : leurs triangles s'écrasent sur un point, sans rien
 * changer d'autre. L'original reste intact, une autre vue peut s'en servir.
 */
export class Veil {
  /** Ce qu'il faut donner à la carte graphique */
  index: Uint32Array;
  private readonly hidden: Uint8Array;

  constructor(private readonly zone: Pick<Zone, "index" | "spans">) {
    this.index = zone.index;
    this.hidden = new Uint8Array(zone.spans.length / 3);
  }

  /** Cache ces rangs et remontre tous les autres ; `touch` reçoit chaque morceau changé */
  hide(
    gone: ReadonlySet<number>,
    touch: (first: number, count: number) => void,
  ): void {
    const { hidden } = this;
    const { index, spans } = this.zone;
    for (let k = 0; k < hidden.length; k++) {
      const [rank, first] = [spans[3 * k]!, spans[3 * k + 1]!];
      const count = spans[3 * k + 2]!;
      const next = gone.has(rank) ? 1 : 0;
      if (hidden[k] === next) {
        continue;
      }
      hidden[k] = next;
      if (this.index === index) {
        this.index = index.slice();
      }
      if (next) {
        this.index.fill(index[first]!, first, first + count);
      } else {
        this.index.set(index.subarray(first, first + count), first);
      }
      touch(first, count);
    }
  }
}

/** On cherche d'abord à deux cases, puis plus loin (cases) */
const AROUND = [2, 5, 9] as const;
/** Un point tout près ne décide pas seul (m²) */
const SOFT = 0.3;

/**
 * La lumière déjà calculée autour d'un point : une moyenne des points de la même salle qui
 * le regardent. Une salle est un rectangle : rien n'y passe donc à travers un mur. Un bâtiment compte pour une salle.
 */
export class Nearby {
  private readonly shift: readonly [number, number];
  /** Les points de chaque case : où commencent les siens dans `items` */
  private readonly start: Int32Array;
  private readonly items: Int32Array;

  constructor(
    private readonly lattice: Lattice,
    private readonly samples: Samples,
    private readonly light: Float32Array,
  ) {
    this.shift = shiftOf(lattice);
    const { count, places } = samples;
    const { bounds, low, high } = lattice;
    const cells = bounds.w * bounds.d * (high - low + 1);
    const [dx, dz] = this.shift;
    // (cent mille points, entre deux images : une seule passe les range par case)
    const cellOf = new Int32Array(count);
    this.start = new Int32Array(cells + 1);
    for (let s = 0; s < count; s++) {
      const [x, z] = [places[3 * s]! - dx, places[3 * s + 2]! - dz];
      const level = this.level(x, places[3 * s + 1]!, z);
      const cell = this.slot(level, Math.floor(x), Math.floor(z));
      cellOf[s] = cell;
      if (cell >= 0) {
        this.start[cell + 1]!++;
      }
    }
    for (let i = 0; i < cells; i++) {
      this.start[i + 1]! += this.start[i]!;
    }
    const fill = this.start.slice();
    this.items = new Int32Array(this.start[cells]!);
    for (let s = 0; s < count; s++) {
      const cell = cellOf[s]!;
      if (cell >= 0) {
        this.items[fill[cell]!++] = s;
      }
    }
  }

  /** Écrit dans `out` ce qui arrive à ce point du monde, rangé comme dans `light` */
  at(x: number, y: number, z: number, out: Float32Array): void {
    const { lattice, shift } = this;
    const level = this.level(x - shift[0], y, z - shift[1]);
    const [i, j] = [Math.floor(x - shift[0]), Math.floor(z - shift[1])];
    const home = lattice.homeAt(level, i, j);
    out.fill(0);
    let sum = 0;
    for (const reach of AROUND) {
      // (un hall de deux étages : on regarde en haut et en bas)
      for (let up = level - 1; up <= level + 1; up++) {
        if (home !== null && lattice.homeAt(up, i, j) === home) {
          for (let b = j - reach; b <= j + reach; b++) {
            for (let a = i - reach; a <= i + reach; a++) {
              if (lattice.homeAt(up, a, b) === home) {
                sum += this.gather(this.slot(up, a, b), x, y, z, out);
              }
            }
          }
        }
      }
      if (sum > 0) {
        break;
      }
    }
    if (sum === 0) {
      // Rien autour : le plein air
      out[0] = 1;
      out.fill(1, TONE, TONE + 3);
      return;
    }
    const strongest = Math.max(1e-6, ...out.subarray(TONE, TONE + 3));
    for (let k = 0; k < STRIDE; k++) {
      out[k]! /= k >= TONE ? strongest : sum;
    }
  }

  /** Ajoute les points de cette case qui regardent par ici ; rend leur poids */
  private gather(
    cell: number,
    x: number,
    y: number,
    z: number,
    out: Float32Array,
  ): number {
    const { start, items, light } = this;
    const { places, normals } = this.samples;
    let sum = 0;
    for (let n = start[cell]!; n < start[cell + 1]!; n++) {
      const p = 3 * items[n]!;
      const [dx, dy] = [x - places[p]!, y - places[p + 1]!];
      const dz = z - places[p + 2]!;
      const facing =
        normals[p]! * dx + normals[p + 1]! * dy + normals[p + 2]! * dz;
      if (facing <= 0) {
        continue;
      }
      const near = 1 / (dx * dx + dy * dy + dz * dz + SOFT);
      const weight = near * near;
      const s = STRIDE * items[n]!;
      sum += weight;
      let lamps = 0;
      for (let k = 0; k < TONE; k++) {
        out[k]! += weight * light[s + k]!;
        lamps += k > 0 ? light[s + k]! : 0;
      }
      // (la couleur est celle du plus éclairé)
      for (let k = TONE; k < TONE + 3; k++) {
        out[k]! += weight * lamps * light[s + k]!;
      }
    }
    return sum;
  }

  /** Au fond d'une fosse, on est encore au rez-de-chaussée */
  private level(x: number, y: number, z: number): number {
    return this.lattice.relief.flat
      ? Math.floor(y / STOREY)
      : storeyAt(this.lattice, x, y, z);
  }

  /** Le rang d'une case ; -1 hors de la carte */
  private slot(level: number, i: number, j: number): number {
    const { bounds, low, high } = this.lattice;
    const { x, z, w, d } = bounds;
    const off =
      i < x || j < z || i >= x + w || j >= z + d || level < low || level > high;
    return off ? -1 : ((level - low) * d + j - z) * w + i - x;
  }
}
