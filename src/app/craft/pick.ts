import {
  CLEAR,
  FLIGHT,
  FREE_WALL,
  type Blueprint,
  type Flight,
  type Hall,
  type Pick,
  type Rect,
  type Side,
  STOREY,
  flightRect,
} from "./blueprint";
import { type Ray as Beam, castRay } from "../sim/ray";
import { LOW } from "./caps";
import { houseVolume, housed } from "./house-list";
import { type Axis, type Lattice, sidesOf, walled } from "./lattice";
import type { Volume } from "./stamp";

/** Un regard : d'où il part, et vers où, dans le repère de la carte (m) */
export interface Ray {
  readonly from: readonly [number, number, number];
  readonly way: readonly [number, number, number];
}

/** Un point du sol (m) */
export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** À quelle distance d'un côté on le touche encore (m) */
const REACH = 0.75;
/** Le pas du doigt le long de son regard, en hauteur (m) */
const STEP = 0.1;
/** Le pied d'un mur, juste à l'intérieur de la salle (m) */
const FOOT = 0.05;

const inside = ({ x, z, w, d }: Rect, at: Spot): boolean =>
  at.x >= x && at.x < x + w && at.z >= z && at.z < z + d;

/** Le point du sol de cet étage que ce regard touche ; nul s'il passe au-dessus */
export function floorAt({ from, way }: Ray, level: number): Spot | null {
  const t = (level * STOREY - from[1]) / way[1];
  return way[1] < 0 && t > 0
    ? { x: from[0] + t * way[0], z: from[2] + t * way[2] }
    : null;
}

/**
 * Le point du sol que le doigt désigne à l'écran : s'il touche d'abord un mur ou un
 * escalier, le pied du mur, du côté de la salle, ou l'endroit des marches. `ahead` dit
 * quels murs sont coupés (Orbit.ahead).
 */
export function touchAt(
  lattice: Lattice,
  ray: Ray,
  level: number,
  ahead: number,
): Spot | null {
  const floor = floorAt(ray, level);
  if (!floor) {
    return null;
  }
  const [dx, dy, dz] = ray.way;
  const at = (high: number): Spot => ({
    x: floor.x + (high / dy) * dx,
    z: floor.z + (high / dy) * dz,
  });
  const steps = lattice.plan.flights?.filter(
    (flight) => (flight.level ?? 0) === level,
  );
  const home = homeUnder(lattice, ray, level);
  let before = at(STOREY);
  for (let high = STOREY - STEP; high > 0; high -= STEP) {
    const now = at(high);
    if (steps?.some((flight) => high <= climb(flight, now))) {
      return now;
    }
    const foot = high <= FREE_WALL && crossed(lattice, level, before, now);
    if (foot && high <= (foot.sides & ahead ? LOW : FREE_WALL)) {
      return foot.spot;
    }
    if (home && high <= home.high) {
      return home.spot;
    }
    before = now;
  }
  return home?.spot ?? floor;
}

/** Un mur de bâtiment, un plancher ou une marche : ce que le regard y touche d'abord */
function homeUnder({ plan }: Lattice, { from, way }: Ray, level: number) {
  const [low, high] = [level * STOREY, level * STOREY + CLEAR];
  const long = Math.hypot(...way);
  const [dx, dy, dz] = way.map((v) => v / long);
  // (il part de sous le plafond : l'étage du dessus ne se voit pas)
  const start = Math.max(0, (high - from[1]) / dy!);
  const beam: Beam = {
    x: from[0] + start * dx!,
    y: from[1] + start * dy!,
    z: from[2] + start * dz!,
    ...{ dx: dx!, dy: dy!, dz: dz! },
  };
  let best: { readonly spot: Spot; readonly high: number } | null = null;
  for (const house of plan.houses ?? []) {
    const blocks = housed(house).blocks.filter(
      ({ min, max }) => min[1] < high && max[1] > low - 0.01,
    );
    const hit = castRay(beam, blocks, [], (high - low + 1) / -dy!);
    if (hit && (!best || hit.y - low > best.high)) {
      // (juste derrière la face touchée : dans l'emprise, même au ras du mur)
      const spot = { x: hit.x + FOOT * dx!, z: hit.z + FOOT * dz! };
      best = { spot, high: hit.y - low };
    }
  }
  return best;
}

/** La hauteur de la marche qui est là ; -1 à côté de l'escalier */
function climb(flight: Flight, at: Spot): number {
  const rect = flightRect(flight);
  if (!inside(rect, at)) {
    return -1;
  }
  const run = {
    ...{ n: rect.z + rect.d - at.z, s: at.z - rect.z },
    ...{ w: rect.x + rect.w - at.x, e: at.x - rect.x },
  }[flight.to];
  return (run / FLIGHT.long) * STOREY;
}

/** Le mur qu'il y a entre ces deux points voisins, et son pied */
function crossed(lattice: Lattice, level: number, from: Spot, to: Spot) {
  for (const axis of ["x", "z"] as const) {
    const [one, two] = [across(axis, from), across(axis, to)];
    if (one === two) {
      continue;
    }
    const line = Math.max(one, two);
    const along = axis === "x" ? to.x : to.z;
    const edge =
      axis === "x"
        ? lattice.edge(level, axis, Math.floor(along), line)
        : lattice.edge(level, axis, line, Math.floor(along));
    if (!walled(edge.kind)) {
      continue;
    }
    const sides = sidesOf(axis, edge);
    const [first, second] = axis === "x" ? [1, 2] : [4, 8];
    // (d'une salle à l'autre, on reste dans celle d'où l'on vient)
    const back = one < two ? sides & first : !(sides & second);
    const foot = line + (back ? -FOOT : FOOT);
    const spot = axis === "x" ? { x: along, z: foot } : { x: foot, z: along };
    return { sides, spot };
  }
  return null;
}

const across = (axis: Axis, { x, z }: Spot): number =>
  Math.floor(axis === "x" ? z : x);

/**
 * Ce qu'il y a à cet endroit : l'escalier avant la salle, celui qui part d'ici d'abord,
 * puis le bâtiment
 */
export function pickAt(
  { halls, flights = [], houses = [] }: Blueprint,
  spot: Spot,
  level: number,
): Pick | { readonly kind: "house"; readonly at: number } | null {
  for (const from of [level, level - 1]) {
    const at = flights.findIndex(
      (flight) =>
        (flight.level ?? 0) === from && inside(flightRect(flight), spot),
    );
    if (at >= 0) {
      return { kind: "flight", at };
    }
  }
  const here = ({ level: low = 0, tall = 1, ...rect }: Volume) =>
    level >= low && level < low + tall && inside(rect, spot);
  const at = halls.findIndex(here);
  if (at >= 0) {
    return { kind: "hall", at };
  }
  const home = houses.findIndex((house) => here(houseVolume(house)));
  return home >= 0 ? { kind: "house", at: home } : null;
}

/** Le côté de cette salle qu'on touche ; nul au milieu, ou trop loin */
export function sideAt({ x, z, w, d }: Hall, spot: Spot): Side | null {
  const [along, down] = [spot.x - x, spot.z - z];
  if (
    Math.min(along, w - along) < -REACH ||
    Math.min(down, d - down) < -REACH
  ) {
    return null;
  }
  const [side, far] = Object.entries({
    ...{ n: down, s: d - down, w: along, e: w - along },
  })
    .map(([one, gap]) => [one as Side, Math.abs(gap)] as const)
    .reduce((best, one) => (one[1] < best[1] ? one : best));
  return far <= REACH ? side : null;
}
