import { FLIGHT, HALF, STOREY, flightRect } from "./blueprint";
import { nearBuilt } from "./build-room";
import { type Dress, dressOf } from "./dresses";
import {
  type Axis,
  type Built,
  type Cell,
  type Grid,
  sidesOf,
  walled,
} from "./lattice";
import type { Placed, Plane } from "./place-pieces";

/** Une face d'un mètre de mur : au sud ou à l'est de sa ligne (`near`), ou de l'autre côté */
interface Flank {
  readonly axis: Axis;
  readonly i: number;
  readonly j: number;
  readonly near: boolean;
}

/** Dans un angle rentrant, chacune s'arrête à la diagonale ; contre un mur plus haut, à son nu */
const BENDS: readonly Plane[] = [
  [-1, 0, 1, 0],
  [1, 0, 1, 1],
];
const STOPS: readonly Plane[] = [
  [-1, 0, 0, -HALF],
  [1, 0, 0, 1 - HALF],
];
const odd = (n: number) => Math.abs(n % 2);

/**
 * La corniche sous un toit plat (`Dress.cornice`) : elle court sur le dernier étage des
 * façades, tourne aux coins, et se ferme là où le mur continue plus haut sans elle. Une
 * pièce à part, car une façade ne sait pas ce qu'il y a au-dessus.
 */
export function cornicePieces(grid: Grid, cut: boolean): Placed[] {
  const { bounds, high, halls } = grid;
  const { x, z, w, d } = bounds;
  if (!halls.some((hall) => dressOf(hall).cornice)) {
    return [];
  }
  const near = nearBuilt(grid);
  const placed: Placed[] = [];
  for (let level = 0; level <= high; level++) {
    const crowns = new Crowns(grid, level);
    for (let j = z; j <= z + d; j++) {
      for (let i = x; i <= x + w; i++) {
        if (near(i, j)) {
          placed.push(...crowns.at(i, j, cut));
        }
      }
    }
  }
  return placed;
}

const lineOf = (axis: Axis, i: number, j: number) => [axis, i, j].join();

class Crowns {
  /** Les raccords où un escalier arrive : il y passe, elle non */
  private readonly landings: ReadonlySet<string>;

  constructor(
    private readonly grid: Grid,
    private readonly level: number,
  ) {
    const up = (grid.plan.flights ?? []).filter(
      (flight) => (flight.level ?? 0) === level,
    );
    this.landings = new Set(
      up.flatMap((flight) => {
        const { x, z, w, d } = flightRect(flight);
        const { to } = flight;
        return Array.from({ length: FLIGHT.wide }, (_, k) =>
          to === "n" || to === "s"
            ? lineOf("x", x + k, to === "s" ? z + d : z)
            : lineOf("z", to === "e" ? x + w : x, z + k),
        );
      }),
    );
  }

  /** Celles des deux raccords qui partent de ce point, et de ses coins */
  *at(i: number, j: number, cut: boolean): Generator<Placed> {
    const y = this.level * STOREY;
    for (const axis of ["x", "z"] as const) {
      const sides = cut
        ? sidesOf(axis, this.grid.edge(this.level, axis, i, j))
        : undefined;
      for (const near of [true, false]) {
        const flank = { axis, i, j, near };
        const dress = this.dress(flank);
        if (dress) {
          yield* this.run(flank, dress, y, sides);
        }
      }
    }
    for (const [turn, dx, dz] of [
      ...([
        [0, 0, 0],
        [90, 0, -1],
        [180, -1, -1],
        [270, -1, 0],
      ] as const),
    ]) {
      const [one, two] = [
        this.dress({ axis: "x", i: i - 1 - dx, j, near: dz === 0 }),
        this.dress({ axis: "z", i, j: j - 1 - dz, near: dx === 0 }),
      ];
      if (one && two) {
        yield { piece: "corniche-toit-angle", x: i, y, z: j, turn, dress: one };
      }
    }
  }

  private *run(
    flank: Flank,
    dress: Dress,
    y: number,
    sides: number | undefined,
  ): Generator<Placed> {
    const { axis, i, j, near } = flank;
    const along = axis === "x";
    // Le repère de la pièce : vu de face, elle va de gauche à droite
    const forward = along === near;
    const turn = along ? (near ? 0 : 180) : near ? 90 : 270;
    const spot = (k: number) => {
      const at = forward ? k : 1 - k;
      return along ? { x: i + at, y, z: j } : { x: i, y, z: j + at };
    };
    const ends = [this.end(flank, !forward), this.end(flank, forward)] as const;
    const clip = ends.flatMap((end, k) =>
      end === "bend" ? [BENDS[k]!] : end === "stop" ? [STOPS[k]!] : [],
    );
    const { x, z } = spot(0);
    yield {
      ...{ piece: "corniche-toit", x, y, z, turn, dress, clip, sides },
      shift: [odd(along ? x : z), 0],
    };
    for (const k of [0, 1] as const) {
      if (ends[k] === "open") {
        yield {
          ...{ piece: "corniche-toit-bout", ...spot(k), turn, dress, sides },
          // (le même bout, retourné à droite)
          scale: k ? [-1, 1, 1] : [1, 1, 1],
        };
      }
    }
  }

  /** Comment elle finit d'un côté (`last` : à l'est ou au sud) */
  private end(
    { axis, i, j, near }: Flank,
    last: boolean,
  ): "on" | "bend" | "stop" | "open" {
    const along = axis === "x";
    const step = last ? 1 : 0;
    const [ni, nj] = along ? [i + step, j] : [i, j + step];
    // Le mur perpendiculaire, devant elle ou derrière
    const arm = (front: boolean, face: boolean): Flank => {
      const back = front === near ? 0 : -1;
      return along
        ? { axis: "z", i: ni, j: nj + back, near: face }
        : { axis: "x", i: ni + back, j: nj, near: face };
    };
    const before = arm(true, !last);
    if (this.dress(before)) {
      return "bend";
    }
    if (this.reaches(before)) {
      return "stop";
    }
    const next = last ? 1 : -1;
    const on = along ? { i: i + next, j } : { i, j: j + next };
    return this.dress({ axis, near, ...on }) || this.dress(arm(false, last))
      ? "on"
      : "open";
  }

  /** L'habillage dont elle vient, s'il y en a une sur cette face */
  private dress({ axis, i, j, near }: Flank): Dress | null {
    const { grid, level } = this;
    const { kind, a, b } = grid.edge(level, axis, i, j);
    if (
      !walled(kind) ||
      walled(grid.edge(level + 1, axis, i, j).kind) ||
      this.landings.has(lineOf(axis, i, j))
    ) {
      return null;
    }
    const [mine, other] = near ? [b, a] : [a, b];
    const owner = this.hall(other);
    if (this.indoors(mine) || !owner || !this.indoors(other)) {
      return null;
    }
    const [pi, pj] = axis === "x" ? [i, j - 1] : [i - 1, j];
    const [one, two] = [
      grid.roofed(level, i, j),
      grid.roofed(level, pi, pj),
    ] as const;
    const [over, under] = near ? [one, two] : [two, one];
    const dress = dressOf(owner);
    return !over && under && dress.cornice ? dress : null;
  }

  private hall(cell: Cell | null): Built | undefined {
    return cell ? this.grid.halls[cell.hall] : undefined;
  }

  private indoors(cell: Cell | null): boolean {
    const hall = this.hall(cell);
    return !!hall && !hall.roof && !dressOf(hall).outside;
  }

  /** Ce mur monte jusqu'à l'étage : elle bute contre lui */
  private reaches({ axis, i, j }: Flank): boolean {
    const { grid, level } = this;
    const [pi, pj] = axis === "x" ? [i, j - 1] : [i - 1, j];
    return (
      walled(grid.edge(level, axis, i, j).kind) &&
      (grid.roofed(level, i, j) ||
        grid.roofed(level, pi, pj) ||
        grid.edge(level + 1, axis, i, j).kind !== "none")
    );
  }
}
