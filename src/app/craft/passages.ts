import { type Place, type Side, type Where, isDoorway } from "./blueprint";
import {
  type Axis,
  type Cell,
  type Edge,
  GROUND,
  type Lattice,
} from "./lattice";

/** Un passage à fermer : son milieu, et de quel côté regarde ce qui le ferme */
export type Passage = Place & { readonly to: Side };

/** On cherche une porte jusque-là (cases) */
const REACH = 2;

/** Ce côté-ci n'est pas l'intérieur d'une salle */
const outdoors = (lattice: Lattice, cell: Cell | null) =>
  !cell || cell.hall === GROUND || !!lattice.halls[cell.hall]?.roof;

/** Une porte regarde dehors ; entre deux salles, elle regarde celle où l'on n'est pas */
function facing(
  lattice: Lattice,
  axis: Axis,
  { a, b }: Edge,
  past: boolean,
): Side {
  const [before, after]: readonly [Side, Side] =
    axis === "x" ? ["n", "s"] : ["w", "e"];
  const [low, high] = [outdoors(lattice, a), outdoors(lattice, b)];
  return low === high ? (past ? before : after) : low ? before : after;
}

/** La porte, l'arche ou les battants les plus proches du doigt ; nul s'il n'y en a pas */
export function passageNear(
  lattice: Lattice,
  { x, z, level }: Where,
): Passage | null {
  const found: { spot: Passage; far: number }[] = [];
  const reach = REACH + 2;
  for (const axis of ["x", "z"] as const) {
    for (let j = Math.floor(z) - reach; j <= z + reach; j++) {
      for (let i = Math.floor(x) - reach; i <= x + reach; i++) {
        const edge = lattice.edge(level, axis, i, j);
        if (!isDoorway(edge.kind) || edge.part !== 0) {
          continue;
        }
        const spot = axis === "x" ? { x: i + 1, z: j } : { x: i, z: j + 1 };
        const far = Math.hypot(spot.x - x, spot.z - z);
        const past = axis === "x" ? z > spot.z : x > spot.x;
        if (far <= REACH) {
          const to = facing(lattice, axis, edge, past);
          found.push({
            spot: { ...spot, ...(level ? { level } : {}), to },
            far,
          });
        }
      }
    }
  }
  return found.sort((a, b) => a.far - b.far)[0]?.spot ?? null;
}

/** Il y a encore un passage ici, dans ce sens */
export function isPassage(
  lattice: Lattice,
  { x, z, level = 0, to = "n" }: Place & { readonly to?: Side },
): boolean {
  const across = to === "n" || to === "s";
  const { kind, part } = lattice.edge(
    level,
    across ? "x" : "z",
    across ? x - 1 : x,
    across ? z : z - 1,
  );
  return isDoorway(kind) && part === 0;
}
