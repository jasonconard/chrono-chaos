import type { KitKind } from "../sim/kits";
import { Nav } from "../sim/nav";
import { type Blueprint, type Place, type Rect, STOREY } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { levelled, round } from "./contents";
import { GROUND, Lattice } from "./lattice";

/** Les départs sont à 4 m les uns des autres ; faute de place, les premiers se serrent */
const SPAWNS = { most: 8, apart: 4, least: 4, tight: 1.5 } as const;
const SLOTS = [2, 3, 4, 5] as const;
const MOST_ARMS = 12;
/** Un soin ou une armure pour autant de cases de 50 cm où l'on marche */
const KITS = { least: 2, most: 6, cells: 1000 } as const;
const GIVES: readonly KitKind[] = ["health", "armor"];
/** Deux choses posées ne se touchent pas, si la place le permet (m) */
const ROOMY = 1.5;
/** Dehors, on ne pose rien contre la clôture (m) */
const MARGIN = 1.5;

/** Une case où l'on tient debout, sur un vrai plancher */
interface Spot {
  readonly x: number;
  readonly z: number;
  readonly level: number;
  /** Le rang de sa salle dans l'appareil : une salle, une terrasse, ou le terrain */
  readonly hall: number;
  /** La distance de la chose posée la plus proche (m) */
  far: number;
}

const gap = (a: Place, b: Place): number =>
  Math.hypot(a.x - b.x, a.z - b.z, ((a.level ?? 0) - (b.level ?? 0)) * STOREY);
const middleOf = ({ x, z, w, d }: Rect) => ({ x: x + w / 2, z: z + d / 2 });
const placeOf = ({ x, z, level }: Spot): Place => ({
  ...{ x, z },
  ...(level ? levelled(level) : {}),
});

/** À moins de `margin` du bord de ce rectangle */
const fringe = ({ x, z, w, d }: Rect, spot: Place): boolean => {
  const margin = Math.min(MARGIN, w / 4, d / 4);
  return (
    Math.min(spot.x - x, spot.z - z, x + w - spot.x, z + d - spot.z) < margin
  );
};

/** Tout ce qui est relié à pied, et la distance de ce qu'on y a déjà posé */
class Floor {
  readonly spots: Spot[] = [];
  private readonly nav: Nav;
  private readonly shift: readonly [number, number];
  /** Un endroit d'où l'on va partout */
  private readonly heart: Spot | undefined;

  constructor(plan: Blueprint, lattice: Lattice) {
    const { blocks, leap, home } = buildRoom(plan, lattice);
    const [dx, dz] = (this.shift = shiftOf(lattice));
    const nav = (this.nav = new Nav(blocks, leap, home));
    nav.eachCell((at) => {
      const y = nav.height(at);
      const level = Math.round(y / STOREY);
      const [x, z] = [round(nav.x(at) - dx), round(nav.z(at) - dz)];
      const spot = { x, z, level };
      const cell = lattice.cell(level, Math.floor(x), Math.floor(z));
      const fenced =
        cell?.hall === GROUND && !!plan.ground && fringe(plan.ground, spot);
      // (ni sur une marche, ni sur un meuble)
      if (cell?.floor && Math.abs(y - level * STOREY) < 0.01 && !fenced) {
        this.spots.push({ ...spot, hall: cell.hall, far: Infinity });
      }
    });
    const middle = middleOf(lattice.bounds);
    const sorted = [...this.spots].sort(
      (a, b) => gap(a, middle) - gap(b, middle),
    );
    // (pas un recoin où l'on tombe sans pouvoir ressortir)
    const last = sorted.at(-1);
    this.heart = sorted.find((spot) => this.walks(spot, last!));
  }

  /** Repart de zéro : seules ces choses comptent */
  forget(places: readonly Place[]): void {
    this.spots.forEach((spot) => (spot.far = Infinity));
    places.forEach((place) => this.note(place));
  }

  /** L'endroit qui a la meilleure note, et qui la garde positive ; il est alors pris */
  take(score: (spot: Spot) => number): Spot | null {
    const refused = new Set<Spot>();
    for (;;) {
      let [best, top]: [Spot | null, number] = [null, 0];
      for (const spot of this.spots) {
        const value = refused.has(spot) ? 0 : score(spot);
        if (value > top) {
          [best, top] = [spot, value];
        }
      }
      const { heart } = this;
      if (!best || (this.walks(heart!, best) && this.walks(best, heart!))) {
        if (best) {
          this.note(best);
        }
        return best;
      }
      refused.add(best);
    }
  }

  private note(place: Place): void {
    for (const spot of this.spots) {
      spot.far = Math.min(spot.far, gap(spot, place));
    }
  }

  private walks(from: Spot, to: Spot): boolean {
    const [dx, dz] = this.shift;
    const [a, b] = [from, to].map(({ x, z, level }) => ({
      ...{ x: x + dx, y: level * STOREY, z: z + dz },
    }));
    return this.nav.path(a!, b!, []);
  }
}

/** De quoi donner une chose de chaque, et davantage selon la carte ; `count` au plus */
const turns = <T>(kinds: readonly T[], count: number): readonly T[] =>
  Array.from({ length: count }, (_, k) => kinds[k % kinds.length]!);
const between = (low: number, value: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** Au milieu, sauf si une autre chose y est déjà */
const central = (spot: Spot, middle: Place): number =>
  spot.far < ROOMY ? spot.far / ROOMY : 1 + 1 / (1 + gap(spot, middle));

/**
 * Complète ce qui manque pour jouer, sans toucher à ce qui est posé ; `lonely` : les
 * salles où l'on n'entre pas. Tout est relié à pied, et chaque salle reçoit quelque
 * chose : les bots vont là où il y a à prendre, c'est ce qui leur fait visiter la carte.
 */
export function fillPoints(plan: Blueprint): {
  readonly plan: Blueprint;
  readonly lonely: readonly number[];
} {
  if (!plan.ground && plan.halls.length === 0) {
    return { plan, lonely: [] };
  }
  const lattice = new Lattice(plan);
  const floor = new Floor(plan, lattice);
  const size = new Map<number, number>();
  floor.spots.forEach(({ hall }) => size.set(hall, (size.get(hall) ?? 0) + 1));
  const ranks = plan.halls.map((_, k) => k);

  const spawns = [...plan.spawns];
  const middle = middleOf(lattice.bounds);
  const apart = (least: number) => (spot: Spot) =>
    spot.far === Infinity
      ? 1 / (1 + gap(spot, middle))
      : spot.far < least
        ? 0
        : spot.far;
  floor.forget(spawns);
  while (spawns.length < SPAWNS.most) {
    const spot =
      floor.take(apart(SPAWNS.apart)) ??
      (spawns.length < SPAWNS.least ? floor.take(apart(SPAWNS.tight)) : null);
    if (!spot) {
      break;
    }
    spawns.push(placeOf(spot));
  }

  const [arms, kits] = [[...plan.arms], [...(plan.kits ?? [])]];
  floor.forget([...spawns, ...arms, ...kits]);
  const taken = new Set(
    [...arms, ...kits].map(
      ({ x, z, level = 0 }) =>
        lattice.cell(level, Math.floor(x), Math.floor(z))?.hall,
    ),
  );
  // (les plus grandes salles d'abord)
  const bare = ranks
    .filter((k) => size.has(k) && !taken.has(k))
    .sort((a, b) => size.get(b)! - size.get(a)!);
  const inHall = (): Spot | null => {
    const hall = bare.shift();
    if (hall === undefined) {
      return null;
    }
    const { level = 0, ...rect } = plan.halls[hall]!;
    const heart = { ...middleOf(rect), level };
    return floor.take((spot) =>
      spot.hall === hall ? central(spot, heart) : 0,
    );
  };
  const outside = () =>
    floor.take(({ hall, far }) =>
      hall in plan.halls || far < ROOMY ? 0 : far,
    );
  const anywhere = () => floor.take(({ far }) => far);

  for (const slot of arms.length > 0
    ? SLOTS.filter((one) => !arms.some((arm) => arm.slot === one))
    : turns(SLOTS, between(SLOTS.length, bare.length, MOST_ARMS))) {
    const spot = inHall() ?? anywhere();
    if (spot) {
      arms.push({ ...placeOf(spot), slot });
    }
  }
  const { least, most, cells } = KITS;
  for (const gives of kits.length > 0
    ? GIVES.filter((one) => !kits.some((kit) => kit.gives === one))
    : turns(
        GIVES,
        between(least, Math.round(floor.spots.length / cells), most),
      )) {
    const spot = inHall() ?? outside() ?? anywhere();
    if (spot) {
      kits.push({ ...placeOf(spot), gives });
    }
  }
  return {
    plan: { ...plan, spawns, arms, kits },
    lonely: ranks.filter((k) => !size.has(k)),
  };
}
