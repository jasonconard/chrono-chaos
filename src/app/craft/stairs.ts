import { type Flight, type Hall, type Rect, flightRect } from "./blueprint";
import { type Lattice, crosses, each, inside } from "./lattice";

/** Ce qu'un escalier demande de libre à son pied et à son arrivée (cases) */
const LANDING = 2;

/** Les cases devant un escalier : à son pied, ou en haut */
export function landing(flight: Flight, top: boolean): Rect {
  const { x, z, w, d } = flightRect(flight);
  const { to } = flight;
  const after = (to === "s" || to === "e") === top;
  return to === "n" || to === "s"
    ? { x, w, z: after ? z + d : z - LANDING, d: LANDING }
    : { z, d, x: after ? x + w : x - LANDING, w: LANDING };
}

/** La salle de toutes ces cases ; indéfini s'il y en a plusieurs, nul s'il n'y a rien */
function hallOf(
  lattice: Lattice,
  level: number,
  rect: Rect,
): number | null | undefined {
  const found = new Set<number | null>();
  each(rect, (i, j) => found.add(lattice.cell(level, i, j)?.hall ?? null));
  return found.size === 1 ? [...found][0] : undefined;
}

/**
 * On peut emprunter cet escalier : il est tout entier dans une salle ou dehors, sans
 * plafond au-dessus, avec deux cases libres au pied et en haut.
 */
export function holds(lattice: Lattice, flight: Flight): boolean {
  const { level = 0 } = flight;
  const body = flightRect(flight);
  const [foot, top] = [landing(flight, false), landing(flight, true)];
  const free = (at: number, rect: Rect) => {
    let floor = true;
    each(rect, (i, j) => (floor &&= !!lattice.cell(at, i, j)?.floor));
    const others = lattice.plan.flights ?? [];
    return (
      floor &&
      !others.some(
        (one) =>
          one !== flight &&
          (one.level ?? 0) === at &&
          crosses(flightRect(one), rect),
      )
    );
  };
  let covered = false;
  each(body, (i, j) => (covered ||= lattice.roofed(level, i, j)));
  const own = hallOf(lattice, level, body);
  return (
    !covered &&
    own !== undefined &&
    own === hallOf(lattice, level, foot) &&
    hallOf(lattice, level + 1, body) !== undefined &&
    hallOf(lattice, level + 1, top) !== undefined &&
    [body, foot].every((rect) => free(level, rect)) &&
    free(level + 1, top)
  );
}

/** Un premier tri : en haut, rien ne coupe ses marches, et on a de quoi en descendre */
export function emerges(lattice: Lattice, flight: Flight): boolean {
  const above = (flight.level ?? 0) + 1;
  const top = landing(flight, true);
  let floor = true;
  each(top, (i, j) => (floor &&= !!lattice.cell(above, i, j)?.floor));
  return (
    floor &&
    hallOf(lattice, above, flightRect(flight)) !== undefined &&
    hallOf(lattice, above, top) !== undefined
  );
}

/** Donne une terrasse aux salles d'où part cet escalier, et où il arrive */
export function openRoofs(
  halls: readonly Hall[],
  flight: Flight,
): readonly Hall[] {
  const spots = [flightRect(flight), landing(flight, true)];
  return halls.map((hall) => {
    const { level = 0, tall = 1 } = hall;
    return level + tall - 1 === (flight.level ?? 0) &&
      spots.some((spot) => inside(spot, hall))
      ? { ...hall, top: "terrace" }
      : hall;
  });
}

/** On tient debout sur cette case : il y a un sol, et pas d'escalier dessus */
export function stands(
  lattice: Lattice,
  level: number,
  i: number,
  j: number,
): boolean {
  const spot: Rect = { x: i, z: j, w: 1, d: 1 };
  if (lattice.houseAt(level, i, j) !== null) {
    return lattice.stepAt(level, i + 0.5, j + 0.5) !== null;
  }
  if (level === 0 && lattice.earth(i, j) && lattice.relief.hostile(i, j)) {
    return false;
  }
  return (
    !!lattice.cell(level, i, j)?.floor &&
    !lattice.plan.flights?.some(
      (one) => (one.level ?? 0) === level && crosses(flightRect(one), spot),
    )
  );
}

/** Les escaliers que ce changement gêne : posés là où ils ne tiennent pas, ou bouchés */
export function fallen(before: Lattice, after: Lattice): readonly Flight[] {
  const old = before.plan.flights ?? [];
  return (after.plan.flights ?? []).filter(
    (one) => !holds(after, one) && (!old.includes(one) || holds(before, one)),
  );
}
