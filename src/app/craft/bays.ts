import {
  type Blueprint,
  type Cut,
  type Hall,
  type Joint,
  type Side,
  isOpening,
} from "./blueprint";
import { type Cell, type Edge, type Lattice, cutsOf, sizeOf } from "./lattice";

/** Des cases d'un côté, comptées depuis l'ouest ou le nord */
export interface Span {
  readonly at: number;
  readonly long: number;
}

/** Un morceau de côté : une ouverture, ou deux cases de mur où en mettre une */
export interface Bay extends Span {
  readonly kind: Joint;
  /** Personne ne l'a choisi : l'appareil a ouvert, ou muré */
  readonly auto: boolean;
}

const BACK: Readonly<Record<Side, Side>> = { n: "s", s: "n", w: "e", e: "w" };
/** Entre deux ouvertures posées d'un coup sur tout un côté (cases) */
const STEP = 3;

/** Une case d'un côté : son raccord, et ce qu'il y a derrière */
interface Slice {
  readonly edge: Edge;
  readonly other: Cell | null;
  /** Le côté d'en face, s'il est à une salle : son rang, et l'étage où l'on est */
  readonly faced: { at: number; floor: "walls" | "upper" } | null;
}

/** Le côté d'une salle, case par case, à l'étage où elle est posée */
function slices(
  { halls }: Blueprint,
  lattice: Lattice,
  hall: Hall,
  side: Side,
): Slice[] {
  const { x, z, w, d, level = 0 } = hall;
  const across = side === "n" || side === "s";
  const line = { n: z, s: z + d, w: x, e: x + w }[side];
  return Array.from({ length: across ? w : d }, (_, k) => {
    const edge = across
      ? lattice.edge(level, "x", x + k, line)
      : lattice.edge(level, "z", line, z + k);
    const other = side === "n" || side === "w" ? edge.a : edge.b;
    const next = other && halls[other.hall];
    return {
      ...{ edge, other },
      faced: next
        ? {
            at: other.hall,
            floor: (next.level ?? 0) === level ? "walls" : "upper",
          }
        : null,
    };
  });
}

const wallOf = (
  { halls }: Blueprint,
  { at, floor }: NonNullable<Slice["faced"]>,
  side: Side,
) => halls[at]![floor]?.[side];

/** Ce qu'on peut choisir sur ce côté ; une ouverture ne s'étend pas sur deux voisines */
export function baysOf(
  plan: Blueprint,
  lattice: Lattice,
  at: number,
  side: Side,
): readonly Bay[] {
  const hall = plan.halls[at]!;
  const cells = slices(plan, lattice, hall, side);
  const bays: Bay[] = [];
  for (let k = 0; k < cells.length; k += bays.at(-1)!.long) {
    const { edge, other, faced } = cells[k]!;
    const next = cells[k + 1];
    const same =
      next?.edge.kind === edge.kind && next.other?.hall === other?.hall;
    bays.push({
      ...{ at: k, long: isOpening(edge.kind) || same ? 2 : 1, kind: edge.kind },
      auto:
        hall.walls?.[side] === undefined &&
        (!faced || wallOf(plan, faced, BACK[side]) === undefined),
    });
  }
  return bays;
}

/** Change une travée. Une ouverture demande deux cases : une seule reste comme elle est */
export function setBay(
  plan: Blueprint,
  lattice: Lattice,
  at: number,
  side: Side,
  bay: number,
  kind: Joint,
): Blueprint {
  const one = baysOf(plan, lattice, at, side)[bay];
  return one ? setSpan(plan, lattice, at, side, one, kind) : plan;
}

/** Change ces cases-là ; une ouverture en demande deux */
export function setSpan(
  plan: Blueprint,
  lattice: Lattice,
  at: number,
  side: Side,
  one: Span,
  kind: Joint,
): Blueprint {
  if (isOpening(kind) && one.long < 2) {
    return plan;
  }
  const hall = plan.halls[at]!;
  const wall = hall.walls?.[side];
  const long = side === "n" || side === "s" ? hall.w : hall.d;
  // (une porte demandée qui ne mène encore nulle part n'est pas oubliée)
  const cuts =
    wall === undefined ? baysOf(plan, lattice, at, side) : cutsOf(wall, long);
  return written(
    plan,
    lattice,
    at,
    side,
    [one.at, one.at + one.long],
    [
      ...without(cuts, one.at, one.at + one.long),
      cutOf(one.at, kind, one.long),
    ],
  );
}

/** Change tout un côté : le même genre partout, ou des ouvertures régulières */
export function setSide(
  plan: Blueprint,
  lattice: Lattice,
  at: number,
  side: Side,
  kind: Joint,
): Blueprint {
  const cells = slices(plan, lattice, plan.halls[at]!, side);
  const cuts: Cut[] = [];
  for (let from = 0, to = 0; from < cells.length; from = to) {
    const { other } = cells[from]!;
    while (cells[to] && cells[to]!.other?.hall === other?.hall) {
      to++;
    }
    const long = to - from;
    // (des baies se touchent : c'est toute une façade)
    const gap = kind === "curtain" ? 0 : STEP - 2;
    const step = 2 + gap;
    const count = isOpening(kind) ? Math.floor((long + gap) / step) : 1;
    const first = from + Math.floor((long - (count * step - gap)) / 2);
    for (let n = 0; n < count; n++) {
      cuts.push(
        isOpening(kind)
          ? { at: first + n * step, kind }
          : cutOf(from, kind, long),
      );
    }
  }
  return written(plan, lattice, at, side, [0, cells.length], cuts);
}

const cutOf = (at: number, kind: Joint, long: number): Cut =>
  isOpening(kind) ? { at, kind } : { at, kind, long };

/** Ces ouvertures, sauf ce qui touche les cases de `from` à `to` */
function without(cuts: readonly Cut[], from: number, to: number): Cut[] {
  return cuts.flatMap((cut) => {
    const { at, kind } = cut;
    const end = at + sizeOf(cut);
    if (end <= from || at >= to) {
      return [cut];
    }
    return isOpening(kind)
      ? []
      : [
          ...(at < from ? [cutOf(at, kind, from - at)] : []),
          ...(end > to ? [cutOf(to, kind, end - to)] : []),
        ];
  });
}

/** Dans l'ordre, sans les murs, et les morceaux qui se suivent réunis */
function tidy(cuts: readonly Cut[]): Cut[] {
  const done: Cut[] = [];
  for (const cut of [...cuts].sort((a, b) => a.at - b.at)) {
    const { at, kind } = cut;
    const last = done.at(-1);
    if (kind === "wall") {
      continue;
    }
    if (
      last?.kind === kind &&
      !isOpening(kind) &&
      last.at + sizeOf(last) === at
    ) {
      done[done.length - 1] = cutOf(last.at, kind, sizeOf(last) + sizeOf(cut));
    } else {
      done.push(cutOf(at, kind, sizeOf(cut)));
    }
  }
  return done;
}

/**
 * Écrit un côté en entier, et retire ce que les voisines demandaient aux cases changées :
 * murer mure vraiment.
 */
function written(
  plan: Blueprint,
  lattice: Lattice,
  at: number,
  side: Side,
  [from, to]: readonly [number, number],
  cuts: readonly Cut[],
): Blueprint {
  const halls = [...plan.halls];
  const mine = halls[at]!;
  const across = side === "n" || side === "s";
  halls[at] = { ...mine, walls: { ...mine.walls, [side]: tidy(cuts) } };
  slices(plan, lattice, mine, side).forEach(({ faced }, k) => {
    if (!faced || k < from || k >= to) {
      return;
    }
    const next = halls[faced.at]!;
    const wall = next[faced.floor]?.[BACK[side]];
    if (wall === undefined || wall === "wall") {
      return;
    }
    const cell = across ? mine.x + k - next.x : mine.z + k - next.z;
    const old = cutsOf(wall, across ? next.w : next.d);
    const left = without(old, cell, cell + 1);
    if (left.length !== old.length || left.some((one, n) => one !== old[n])) {
      halls[faced.at] = {
        ...next,
        [faced.floor]: { ...next[faced.floor], [BACK[side]]: tidy(left) },
      };
    }
  });
  return { ...plan, halls };
}
