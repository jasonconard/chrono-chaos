import { DECK, type Place, isDoorway } from "./blueprint";
import type { Lattice } from "./lattice";
import { stands } from "./stairs";

/** Sous une plateforme, le sol est plat à cela près (m) */
const FLAT = 0.35;

/** Les cases sous une plateforme, ou d'un de ses côtés */
type Cells = readonly (readonly [i: number, j: number])[];

const under = ({ x, z }: Place): Cells =>
  Array.from({ length: DECK.wide ** 2 }, (_, k) => [
    x - 1 + (k % DECK.wide),
    z - 1 + Math.floor(k / DECK.wide),
  ]);

/**
 * Une plateforme peut s'arrêter ici : posée à plat sur un sol, ou dans le vide, contre le
 * bord d'un sol où l'on descend.
 */
export function berths(lattice: Lattice, spot: Place): boolean {
  const { x, z, level = 0 } = spot;
  const { bounds } = lattice;
  const cells = under(spot);
  if (
    x - 1 < bounds.x ||
    z - 1 < bounds.z ||
    x + 1 > bounds.x + bounds.w ||
    z + 1 > bounds.z + bounds.d
  ) {
    return false;
  }
  if (cells.every(([i, j]) => stands(lattice, level, i, j))) {
    const steps = cells.map(
      ([i, j]) => lattice.stepAt(level, i + 0.5, j + 0.5) ?? 0,
    );
    return Math.max(...steps) - Math.min(...steps) <= FLAT;
  }
  const empty = cells.every(
    ([i, j]) =>
      lattice.houseAt(level, i, j) === null &&
      !lattice.cell(level, i, j)?.floor,
  );
  // (au rez-de-chaussée, sous le vide, il n'y a rien)
  return empty && landings(lattice, spot);
}

/** On descend d'au moins un côté : un sol, et rien entre les deux, ou une vitre à briser */
function landings(lattice: Lattice, { x, z, level = 0 }: Place): boolean {
  const passes = (axis: "x" | "z", i: number, j: number) => {
    const { kind } = lattice.edge(level, axis, i, j);
    const low = kind === "none" || kind === "rail" || kind === "parapet";
    return low || kind === "curtain" || isDoorway(kind);
  };
  return [-1, 0].some(
    (k) =>
      (stands(lattice, level, x + k, z - 2) && passes("x", x + k, z - 1)) ||
      (stands(lattice, level, x + k, z + 1) && passes("x", x + k, z + 1)) ||
      (stands(lattice, level, x - 2, z + k) && passes("z", x - 1, z + k)) ||
      (stands(lattice, level, x + 1, z + k) && passes("z", x + 1, z + k)),
  );
}
