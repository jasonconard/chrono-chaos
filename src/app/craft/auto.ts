import type { KitKind } from "../sim/kits";
import type { Nav } from "../sim/nav";
import { navIn } from "../sim/nav-in";
import { QUEST } from "../sim/quests";
import {
  type Blueprint,
  type Place,
  type Rect,
  STOREY,
  type Where,
} from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { round } from "./contents";
import { GROUND, Lattice, houseHome } from "./lattice";
import { houseVolume } from "./house-list";
import { placeAt, standingIn, withPoint } from "./points";

/** Les départs sont à 4 m les uns des autres ; faute de place, les premiers se serrent */
export const SPAWNS = { most: 8, apart: 4, least: 4, tight: 1.5 } as const;
export const SLOTS = [2, 3, 4, 5] as const;
const MOST_ARMS = 12;
/** Un soin ou une armure pour autant de cases de 50 cm où l'on marche */
const KITS = { least: 2, most: 6, cells: 1000 } as const;
export const GIVES: readonly KitKind[] = ["health", "armor"];
/** Deux choses posées ne se touchent pas, si la place le permet (m) */
const ROOMY = 1.5;
/** Dehors, on ne pose rien contre la clôture (m) */
const MARGIN = 1.5;
/** Le pas de la grille des chemins (m), et jusqu'où on ramasse sans y être tout à fait (m) */
export const PACE = 0.5;
const REACH = 0.9;
/** D'une falaise à son pied, on ne ramasse rien, et on ne tient pas la même zone (m) */
const RISE = { reach: 1.1, area: 1.8 } as const;
/** Une zone ou une base : à ces mètres du milieu, une place vaut deux fois moins */
const CENTRAL = 10;
/** Hors du rez-de-chaussée, les bots viennent moins : une part de sa valeur, ou des mètres */
const UPSTAIRS = { worth: 0.5, detour: 8 } as const;
/** Une zone libre à ce point a toute la place voulue ; une base serrée : autant de mètres */
const PLENTY = 0.8;
const TIGHT = 10;
/** Combien de places on compare deux à deux pour les bases */
const TRIED = 60;

/** Plus que de cases dans une largeur de carte, marge comprise */
const WIDE = 1024;
/** Combien de places d'une salle on essaie, pour savoir si l'on en ressort */
const TASTED = 4;

/** Une case où l'on tient debout, sur un vrai plancher */
export interface Spot {
  readonly x: number;
  readonly z: number;
  readonly level: number;
  /** Le rang de sa salle dans l'appareil : une salle, une terrasse, ou le terrain */
  readonly hall: number;
  /** De combien il est plus haut que le sol de son étage (m) */
  readonly step: number;
  /** La distance de la chose posée la plus proche (m) */
  far: number;
}

export const gap = (a: Place, b: Place): number =>
  Math.hypot(a.x - b.x, a.z - b.z, ((a.level ?? 0) - (b.level ?? 0)) * STOREY);
export const middleOf = ({ x, z, w, d }: Rect) => ({
  ...{ x: x + w / 2, z: z + d / 2 },
});

/** À moins de `margin` du bord de ce rectangle */
const fringe = ({ x, z, w, d }: Rect, spot: Place): boolean => {
  const margin = Math.min(MARGIN, w / 4, d / 4);
  return (
    Math.min(spot.x - x, spot.z - z, x + w - spot.x, z + d - spot.z) < margin
  );
};

/** Tout ce qui est relié à pied, et la distance de ce qu'on y a déjà posé */
export class Floor {
  readonly spots: Spot[] = [];
  /** Le nombre de cases de chaque salle où l'on arrive */
  readonly size = new Map<number, number>();
  /** Dit si un corps tient debout là, meubles compris */
  readonly stands: (at: Where) => boolean;
  /** Le milieu de la première case des chemins, dans la carte (m) */
  readonly origin: { readonly x: number; readonly z: number };
  private readonly nav: Nav;
  private readonly shift: readonly [number, number];
  /** Un endroit d'où l'on va partout */
  private readonly heart: Spot | undefined;
  private readonly sure = new Map<Spot, boolean>();
  /** Toutes les cases où l'on arrive, même le long de la clôture */
  private readonly grid = new Map<number, Spot>();

  constructor(
    readonly plan: Blueprint,
    readonly lattice: Lattice = new Lattice(plan),
  ) {
    const room = buildRoom(plan, lattice);
    const [dx, dz] = (this.shift = shiftOf(lattice));
    this.stands = standingIn(room.blocks, lattice);
    const nav = (this.nav = navIn(room));
    this.origin = { x: nav.x(0) - dx, z: nav.z(0) - dz };
    nav.eachCell((at) => {
      const y = nav.height(at);
      const [x, z] = [round(nav.x(at) - dx), round(nav.z(at) - dz)];
      const level = lattice.levelAt(x, y, z);
      const [i, j] = [Math.floor(x), Math.floor(z)];
      const hall = lattice.homeAt(level, i, j);
      const step =
        hall === null || hall < GROUND || lattice.cell(level, i, j)?.floor
          ? lattice.stepAt(level, x, z)
          : null;
      // (ni sur une marche, ni sur un meuble)
      if (
        hall === null ||
        step === null ||
        Math.abs(y - level * STOREY - step) > 0.01
      ) {
        return;
      }
      const spot = { x, z, level, hall, step, far: Infinity };
      this.grid.set(this.key(spot), spot);
      this.size.set(hall, (this.size.get(hall) ?? 0) + 1);
      // (on ne pose rien au fond de l'eau, ni sur une pente trop raide)
      const bare = hall === GROUND && level === 0;
      if (bare && lattice.relief.hostile(i, j)) {
        return;
      }
      if (hall !== GROUND || !plan.ground || !fringe(plan.ground, spot)) {
        this.spots.push(spot);
      }
    });
    const middle = middleOf(lattice.bounds);
    const far = new Map(this.spots.map((spot) => [spot, gap(spot, middle)]));
    const end = (way: 1 | -1) =>
      this.spots.reduce<Spot | undefined>(
        (best, spot) =>
          best && way * far.get(spot)! >= way * far.get(best)! ? best : spot,
        undefined,
      );
    const [first, last] = [end(1), end(-1)];
    // (pas un recoin où l'on tombe sans pouvoir ressortir)
    this.heart =
      first && this.walks(first, last!)
        ? first
        : [...this.spots]
            .sort((a, b) => far.get(a)! - far.get(b)!)
            .find((spot) => this.walks(spot, last!));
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
      if (!best || this.sound(best)) {
        if (best) {
          this.note(best);
        }
        return best;
      }
      refused.add(best);
    }
  }

  /** On y va, et on en revient */
  sound(spot: Spot): boolean {
    const { heart, sure } = this;
    let known = sure.get(spot);
    if (known === undefined) {
      known = !!heart && this.walks(spot, heart) && this.walks(heart, spot);
      sure.set(spot, known);
    }
    return known;
  }

  /** On entre dans cette salle, et on en ressort */
  enters(hall: number): boolean {
    const own = this.spots.filter((spot) => spot.hall === hall);
    return Array.from({ length: Math.min(TASTED, own.length) }, (_, k) =>
      Math.floor(((k + 0.5) * own.length) / Math.min(TASTED, own.length)),
    ).some((k) => this.sound(own[k]!));
  }

  /** On arrive assez près de ce point pour s'en servir, dans la même salle */
  reaches(place: Place): boolean {
    const { x, z, level = 0 } = place;
    const home = this.lattice.homeAt(level, Math.floor(x), Math.floor(z));
    const step = this.lattice.stepAt(level, x, z) ?? 0;
    return this.around(place, REACH).some(
      (spot) =>
        spot.hall === home &&
        Math.abs(spot.step - step) <= RISE.reach &&
        this.sound(spot),
    );
  }

  /** Y a-t-il de la place autour d'ici, à portée d'une zone : 0 à 1 */
  openness(spot: Spot): number {
    const { radius } = QUEST;
    const whole = (Math.PI * radius ** 2) / PACE ** 2;
    const near = this.around(spot, radius).filter(
      ({ step }) => Math.abs(step - spot.step) < RISE.area,
    );
    return Math.min(1, near.length / whole / PLENTY);
  }

  /** La case où l'on marche, à cet endroit précis de la grille */
  at(place: Place): Spot | undefined {
    return this.grid.get(this.key(place));
  }

  /** Les cases du même étage à moins de `reach` */
  private around(place: Place, reach: number): Spot[] {
    const steps = Math.ceil(reach / PACE);
    const middle = this.key(place);
    const found: Spot[] = [];
    for (let di = -steps; di <= steps; di++) {
      for (let dj = -steps; dj <= steps; dj++) {
        const spot = this.grid.get(middle + di * WIDE + dj);
        if (spot && Math.hypot(spot.x - place.x, spot.z - place.z) <= reach) {
          found.push(spot);
        }
      }
    }
    return found;
  }

  private key({ x, z, level = 0 }: Place): number {
    const { origin } = this;
    const [i, j] = [x - origin.x, z - origin.z].map((v) =>
      Math.round(v / PACE),
    );
    return ((level + 2) * WIDE + i!) * WIDE + j!;
  }

  private note(place: Place): void {
    for (const spot of this.spots) {
      spot.far = Math.min(spot.far, gap(spot, place));
    }
  }

  private walks(from: Spot, to: Spot): boolean {
    const [dx, dz] = this.shift;
    const [a, b] = [from, to].map(({ x, z, level }) => ({
      ...{ x: x + dx, z: z + dz },
      y: level * STOREY + (this.lattice.stepAt(level, x, z) ?? 0),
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

/** Les départs qui tiennent encore sur la carte, ceux du plan compris */
export function moreSpawns(floor: Floor): readonly Place[] {
  const { lattice, plan } = floor;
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
    spawns.push(placeAt(spot));
  }
  return spawns;
}

/** Une arme de chaque emplacement, puis un soin et une armure ; chaque salle a les siens */
function supplies(floor: Floor, plan: Blueprint, what: Lacks): Blueprint {
  const { spots, size, lattice } = floor;
  const [arms, kits] = [[...plan.arms], [...(plan.kits ?? [])]];
  floor.forget([...plan.spawns, ...arms, ...kits]);
  const taken = new Set(
    [...arms, ...kits].map(({ x, z, level = 0 }) =>
      lattice.homeAt(level, Math.floor(x), Math.floor(z)),
    ),
  );
  // (les plus grandes salles d'abord)
  const homes = new Map<number, Rect & { readonly level?: number }>([
    ...plan.halls.map((hall, k) => [k, hall] as const),
    ...(plan.houses ?? []).map(
      (house, k) => [houseHome(k), houseVolume(house)] as const,
    ),
  ]);
  const bare = [...homes.keys()]
    .filter((k) => size.has(k) && !taken.has(k))
    .sort((a, b) => size.get(b)! - size.get(a)!);
  const inHall = (): Spot | null => {
    const hall = bare.shift();
    if (hall === undefined) {
      return null;
    }
    const { level = 0, ...rect } = homes.get(hall)!;
    const heart = { ...middleOf(rect), level };
    return floor.take((spot) =>
      spot.hall === hall ? central(spot, heart) : 0,
    );
  };
  const outside = () =>
    floor.take(({ hall, far }) => (homes.has(hall) || far < ROOMY ? 0 : far));
  const anywhere = () => floor.take(({ far }) => far);

  for (const slot of !what.includes("arms")
    ? []
    : arms.length > 0
      ? SLOTS.filter((one) => !arms.some((arm) => arm.slot === one))
      : turns(SLOTS, between(SLOTS.length, bare.length, MOST_ARMS))) {
    const spot = inHall() ?? anywhere();
    if (spot) {
      arms.push({ ...placeAt(spot), slot });
    }
  }
  const { least, most, cells } = KITS;
  for (const gives of !what.includes("kits")
    ? []
    : kits.length > 0
      ? GIVES.filter((one) => !kits.some((kit) => kit.gives === one))
      : turns(GIVES, between(least, Math.round(spots.length / cells), most))) {
    const spot = inHall() ?? outside() ?? anywhere();
    if (spot) {
      kits.push({ ...placeAt(spot), gives });
    }
  }
  return {
    ...{ ...plan, arms },
    ...(what.includes("kits") ? { kits } : {}),
  };
}

/** Une place sur quatre, avec la part de sol libre autour : de quoi choisir une zone */
function roomy(floor: Floor): Map<Spot, number> {
  const { origin } = floor;
  const even = (v: number) => Math.round(v / PACE) % 2 === 0;
  const some = floor.spots.filter(
    ({ x, z }) => even(x - origin.x) && even(z - origin.z),
  );
  return new Map(
    (some.length > 0 ? some : floor.spots).map((spot): [Spot, number] => [
      spot,
      floor.openness(spot),
    ]),
  );
}

/** A au centre, là où l'on tient à plusieurs ; B et C loin d'elle et l'une de l'autre */
function areas(floor: Floor, plan: Blueprint): Blueprint {
  const open = roomy(floor);
  const { bounds } = floor.lattice;
  const middle = middleOf(bounds);
  // (à une demi-carte l'une de l'autre ; plus loin, elles finiraient dans les coins)
  const enough = Math.min(bounds.w, bounds.d) / 2;
  let next = plan;
  floor.forget(plan.areas ?? []);
  for (let left = 3 - (plan.areas?.length ?? 0); left > 0; left--) {
    const first = !next.areas?.some(({ rank }) => rank === 0);
    const spot = floor.take((one) => {
      const free = open.get(one) ?? 0;
      const worth = one.level === 0 ? 1 : UPSTAIRS.worth;
      const near = 1 / (1 + gap(one, middle) / CENTRAL);
      return first
        ? free ** 2 * worth * Math.min(1, one.far) * near
        : (0.2 + free) * worth * (Math.min(one.far, enough) + near);
    });
    if (!spot) {
      break;
    }
    next = withPoint(next, { kind: "area" }, placeAt(spot));
  }
  return next;
}

/** Aux deux bouts de la carte, chacune à la même distance des départs de son camp */
function bases(floor: Floor, plan: Blueprint): Blueprint {
  const { bases: placed = [] } = plan;
  // (il en manque ? ceux qu'on placera)
  const spawns =
    plan.spawns.length < SPAWNS.least ? moreSpawns(floor) : plan.spawns;
  const open = roomy(floor);
  // (des places éparpillées : la plus loin de celles qu'on a déjà, à chaque fois)
  const tried: Spot[] = [];
  floor.forget(placed);
  while (tried.length < TRIED) {
    const spot = floor.take(
      (one) => (0.2 + (open.get(one) ?? -0.2)) * Math.min(one.far, 100),
    );
    if (!spot) {
      break;
    }
    tried.push(spot);
  }
  const cost = (spot: Place) => {
    const free = open.get(spot as Spot) ?? 1;
    return TIGHT * (1 - free) + (spot.level ? UPSTAIRS.detour : 0);
  };
  const worth = (a: Place, b: Place): number => {
    const lead = (spot: Place) => gap(spot, a) - gap(spot, b);
    const sorted = [...spawns].sort((one, two) => lead(one) - lead(two));
    const half = Math.ceil(sorted.length / 2);
    const mean = (own: readonly Place[], base: Place) =>
      own.reduce((sum, spot) => sum + gap(spot, base), 0) / (half || 1);
    const uneven = Math.abs(
      mean(sorted.slice(0, half), a) - mean(sorted.slice(-half), b),
    );
    return gap(a, b) - 2 * uneven - cost(a) - cost(b);
  };
  const pairs = placed.length > 0 ? placed.slice(0, 1) : tried;
  let [best, top]: [readonly Spot[], number] = [[], -Infinity];
  pairs.forEach((a, k) => {
    for (const b of placed.length > 0 ? tried : tried.slice(k + 1)) {
      const value = worth(a, b);
      if (value > top) {
        [best, top] = [placed.length > 0 ? [b] : [tried[k]!, b], value];
      }
    }
  });
  return best
    .slice(0, 2 - placed.length)
    .reduce(
      (next, spot) => withPoint(next, { kind: "base" }, placeAt(spot)),
      plan,
    );
}

/** Ce qui peut manquer à une carte, et se placer tout seul */
export type Lack = "spawns" | "arms" | "kits" | "areas" | "bases";
type Lacks = readonly Lack[];

/**
 * Place ce qui manque de ces sortes, sans toucher à ce qui est posé. Tout est relié à
 * pied, et chaque salle reçoit une arme ou un soin : les bots vont là où il y a à
 * prendre, c'est ce qui leur fait visiter la carte.
 */
export function fill(floor: Floor, what: Lacks): Blueprint {
  let next = floor.plan;
  if (what.includes("spawns")) {
    next = { ...next, spawns: moreSpawns(floor) };
  }
  if (what.includes("arms") || what.includes("kits")) {
    next = supplies(floor, next, what);
  }
  if (what.includes("areas")) {
    next = areas(floor, next);
  }
  return what.includes("bases") ? bases(floor, next) : next;
}

/** Les salles où l'on n'entre pas */
export const lonelyIn = (floor: Floor): readonly number[] =>
  floor.plan.halls.map((_, k) => k).filter((k) => !floor.enters(k));

/**
 * De quoi jouer chacun pour soi sur cette carte, même sans aucun point posé ; `lonely` :
 * les salles où l'on n'entre pas.
 */
export function fillPoints(plan: Blueprint): {
  readonly plan: Blueprint;
  readonly lonely: readonly number[];
} {
  if (!plan.ground && plan.halls.length === 0) {
    return { plan, lonely: [] };
  }
  const floor = new Floor(plan);
  return {
    plan: fill(floor, ["spawns", "arms", "kits"]),
    lonely: lonelyIn(floor),
  };
}
