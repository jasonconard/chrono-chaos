import {
  CLEAR,
  FREE_WALL,
  HALF,
  type Joint,
  OPENINGS,
  STOREY,
  type Side,
  type Where,
  isOpening,
} from "./blueprint";
import { type Axis, type Lattice, walled } from "./lattice";

/** Une face de mur d'un seul tenant, vue du côté où l'on est */
export interface Pan {
  /** De quel côté de l'objet est ce mur */
  readonly side: Side;
  /** Le nu du mur : son z pour un mur d'est en ouest, son x sinon (m) */
  readonly face: number;
  /** D'où à où il va, le long de l'autre axe (m) */
  readonly from: number;
  readonly to: number;
  /** Un autre mur ferme ce bout : il y a un coin */
  readonly closed: readonly [boolean, boolean];
  /** Sa hauteur, depuis le sol de l'étage (m) */
  readonly top: number;
}

/** Un chambranle dépasse d'autant autour d'une ouverture (m) */
const CASING = 0.1;

/** Ce mètre de raccord est plein entre ces deux hauteurs : on peut y accrocher */
export function solidAt(kind: Joint, low: number, high: number): boolean {
  if (!isOpening(kind)) {
    return kind === "wall";
  }
  const opening = OPENINGS[kind];
  return (
    low >= opening.high + CASING ||
    (opening.low > 0 && high <= opening.low - CASING)
  );
}

/** Le mur est plein derrière ce qu'on y accroche, de `from` à `to` et entre ces hauteurs */
export function backs(
  lattice: Lattice,
  level: number,
  { side, face }: Pick<Pan, "side" | "face">,
  [from, to]: readonly [number, number],
  [low, high]: readonly [number, number],
): boolean {
  const line = Math.round(face);
  for (let k = Math.floor(from + 1e-3); k < to - 1e-3; k++) {
    const { kind } =
      side === "n" || side === "s"
        ? lattice.edge(level, "x", k, line)
        : lattice.edge(level, "z", line, k);
    if (!solidAt(kind, low, high)) {
      return false;
    }
  }
  return true;
}

/** La case de ce côté-ci d'un raccord, puis celle de l'autre côté */
const cellsBy = (axis: Axis, line: number, near: boolean, k: number) => {
  const row = near ? line : line - 1;
  const other = near ? line - 1 : line;
  return axis === "x"
    ? ([k, row, k, other] as const)
    : ([row, k, other, k] as const);
};

/** Jusqu'où monte ce mètre de mur, vu de cette case (m) */
function topOf(
  lattice: Lattice,
  level: number,
  axis: Axis,
  line: number,
  near: boolean,
  k: number,
): number {
  const [i, j, oi, oj] = cellsBy(axis, line, near, k);
  const [ei, ej] = axis === "x" ? [k, line] : [line, k];
  for (let up = level; ; up++) {
    const base = (up - level) * STOREY;
    if (lattice.roofed(up, i, j)) {
      return base + CLEAR;
    }
    if (!walled(lattice.edge(up + 1, axis, ei, ej).kind)) {
      return base + (lattice.roofed(up, oi, oj) ? CLEAR : FREE_WALL);
    }
  }
}

/**
 * Les murs à portée de ce point, vus de la salle où il est : un pan s'arrête à un coin, à
 * une ouverture que `keep` refuse, et là où la salle s'arrête.
 */
export function pansNear(
  lattice: Lattice,
  { x, z, level }: Where,
  reach: number,
  keep: (kind: Joint) => boolean,
): Pan[] {
  const home = lattice.cell(level, Math.floor(x), Math.floor(z))?.hall;
  if (home === undefined) {
    return [];
  }
  const found: Pan[] = [];
  for (const axis of ["x", "z"] as const) {
    const [along, across] = axis === "x" ? [x, z] : [z, x];
    const edge = (line: number, k: number) =>
      axis === "x"
        ? lattice.edge(level, "x", k, line)
        : lattice.edge(level, "z", line, k);
    /** Un mur en travers, de ce côté-ci, au point `k` de la ligne */
    const barred = (line: number, near: boolean, k: number) => {
      const row = near ? line : line - 1;
      const { kind } =
        axis === "x"
          ? lattice.edge(level, "z", k, row)
          : lattice.edge(level, "x", row, k);
      return kind !== "none";
    };
    const [first, last] = [
      Math.ceil(across - reach - HALF),
      Math.floor(across + reach + HALF),
    ];
    for (let line = first; line <= last; line++) {
      const near = across >= line;
      const holds = (k: number) => {
        const [i, j] = cellsBy(axis, line, near, k);
        return (
          keep(edge(line, k).kind) && lattice.cell(level, i, j)?.hall === home
        );
      };
      const side: Side = axis === "x" ? (near ? "n" : "s") : near ? "w" : "e";
      const [start, stop] = [
        Math.floor(along - reach),
        Math.floor(along + reach),
      ];
      for (let k = start; k <= stop; k++) {
        if (!holds(k)) {
          continue;
        }
        let [from, to] = [k, k + 1];
        while (!barred(line, near, from) && holds(from - 1)) {
          from--;
        }
        while (!barred(line, near, to) && holds(to)) {
          to++;
        }
        const closed = [
          barred(line, near, from),
          barred(line, near, to),
        ] as const;
        let top = Infinity;
        for (let one = from; one < to; one++) {
          top = Math.min(top, topOf(lattice, level, axis, line, near, one));
        }
        found.push({
          ...{ side, closed, top },
          face: line + (near ? HALF : -HALF),
          from: from + (closed[0] ? HALF : 0),
          to: to - (closed[1] ? HALF : 0),
        });
        k = to - 1;
      }
    }
  }
  return found;
}

/** Un angle rentrant : ses deux murs, et leur hauteur */
export interface Corner {
  readonly x: number;
  readonly z: number;
  /** De combien tourner ce qui se pose, à 0, dans l'angle du nord et de l'ouest */
  readonly turn: number;
  readonly top: number;
}

/** Les angles à portée de ce point, le plus proche d'abord */
export function cornersNear(
  lattice: Lattice,
  { x, z, level }: Where,
  reach: number,
): Corner[] {
  const home = lattice.cell(level, Math.floor(x), Math.floor(z))?.hall;
  const found: (Corner & { readonly far: number })[] = [];
  for (let j = Math.ceil(z - reach); j <= z + reach; j++) {
    for (let i = Math.ceil(x - reach); i <= x + reach; i++) {
      const [east, south] = [x >= i, z >= j];
      const [ci, cj] = [east ? i : i - 1, south ? j : j - 1];
      if (
        home === undefined ||
        lattice.cell(level, ci, cj)?.hall !== home ||
        lattice.edge(level, "x", ci, j).kind !== "wall" ||
        lattice.edge(level, "z", i, cj).kind !== "wall"
      ) {
        continue;
      }
      const spot = {
        x: i + (east ? HALF : -HALF),
        z: j + (south ? HALF : -HALF),
      };
      const far = Math.hypot(x - spot.x, z - spot.z);
      if (far < reach) {
        found.push({
          ...{ ...spot, far },
          turn: east ? (south ? 0 : 90) : south ? 270 : 180,
          top: Math.min(
            topOf(lattice, level, "x", j, south, ci),
            topOf(lattice, level, "z", i, east, cj),
          ),
        });
      }
    }
  }
  return found.sort((a, b) => a.far - b.far);
}
