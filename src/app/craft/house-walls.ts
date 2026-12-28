import type { Block } from "../sim/room";
import {
  CLEAR,
  type House,
  STOREY,
  type Side,
  type Thing,
  type Where,
} from "./blueprint";
import { ceilingIn } from "./place-houses";
import { housed } from "./house-list";
import type { Lattice } from "./lattice";
import type { Corner, Pan } from "./pans";
import type { Box } from "./shapes";
import { overlaps, spun } from "./thing-box";
import { HOUSE_PICTURES } from "./house-pictures";

/** D'où à où (m) */
type Span = readonly [from: number, to: number];

/** Un mur d'un bout à l'autre, avec ses appuis et ses linteaux */
interface Line {
  /** L'axe qu'il suit : 0 pour x, 2 pour z */
  readonly along: 0 | 2;
  /** Ses deux faces, en travers */
  readonly low: number;
  readonly high: number;
  readonly blocks: readonly Block[];
}

/** Deux blocs du même mur ont les mêmes faces, à cela près (m) */
const SAME = 0.02;
/** Un chambranle dépasse d'autant autour d'une ouverture (m) */
const CASING = 0.1;
/** Un passage : rien à cette hauteur-ci, ni à celle d'un appui de fenêtre (m) */
const [KNEE, WAIST] = [0.5, 1];
/** Plus large, on ne parle plus d'une porte : la forge est ouverte sur la rue (m) */
const WIDEST = 3;

/** Le bâtiment qui couvre ce point ; nul s'il n'y en a pas */
export function houseOver(
  lattice: Lattice,
  { x, z, level }: Where,
): House | null {
  const at = lattice.houseAt(level, Math.floor(x), Math.floor(z));
  return at === null ? null : lattice.plan.houses![at]!;
}

const lines = new WeakMap<ReturnType<typeof housed>, Map<number, Line[]>>();

/** Les murs d'un étage */
function linesOf(house: House, level: number): readonly Line[] {
  const made = housed(house);
  let known = lines.get(made);
  if (!known) {
    lines.set(made, (known = new Map()));
  }
  let all = known.get(level);
  if (!all) {
    all = [];
    const floor = level * STOREY;
    for (const { level: up, side, block } of made.walls) {
      const { min, max } = made.blocks[block]!;
      const along = side === "n" || side === "s" || side === "x" ? 0 : 2;
      const [low, high] = [min[2 - along]!, max[2 - along]!];
      const near = (one: Pick<Line, "along" | "low" | "high">) =>
        one.along === along &&
        Math.abs(one.low - low) < SAME &&
        Math.abs(one.high - high) < SAME;
      if (up + (house.level ?? 0) !== level || all.some(near)) {
        continue;
      }
      const blocks = made.blocks.filter(
        (one) =>
          !one.open &&
          !one.rise &&
          Math.abs(one.min[2 - along]! - low) < SAME &&
          Math.abs(one.max[2 - along]! - high) < SAME &&
          one.min[1] < floor + CLEAR &&
          one.max[1] > floor,
      );
      all.push({ along, low, high, blocks });
    }
    known.set(level, all);
  }
  return all;
}

/** Les morceaux d'un mur pleins de cette hauteur-ci à celle-là (m, depuis l'étage 0) */
function solid({ along, blocks }: Line, low: number, high: number): Span[] {
  const cuts = [
    ...new Set(blocks.flatMap(({ min, max }) => [min[along]!, max[along]!])),
  ].sort((a, b) => a - b);
  const found: [number, number][] = [];
  cuts.slice(1).forEach((to, k) => {
    const from = cuts[k]!;
    const middle = (from + to) / 2;
    if (to - from < 1e-6) {
      return;
    }
    let [up, held] = [low, false];
    for (const { min, max } of [...blocks].sort(
      (a, b) => a.min[1] - b.min[1],
    )) {
      const here = min[along]! < middle && max[along]! > middle;
      if (here && min[1] <= up + SAME && max[1] >= up) {
        [up, held] = [max[1], true];
      }
    }
    if (!held || up < high - SAME) {
      return;
    }
    const last = found[found.length - 1];
    if (last && from - last[1] < SAME) {
      last[1] = to;
    } else {
      found.push([from, to]);
    }
  });
  return found;
}

/** Sans ces morceaux */
const minus = (spans: readonly Span[], [a, b]: Span): Span[] =>
  spans.flatMap(([from, to]): Span[] =>
    b <= from || a >= to
      ? [[from, to]]
      : [
          ...(a > from ? [[from, a] as const] : []),
          ...(b < to ? [[b, to] as const] : []),
        ],
  );

/** Une affiche dépasse au plus d'autant de son mur, et on laisse un peu d'air autour (m) */
const [PROUD, AIR] = [0.12, 0.03];

/** Ce que couvrent les affiches peintes sur cette face d'un mur, entre ces hauteurs */
function pictures(
  house: House,
  along: 0 | 2,
  face: number,
  out: 1 | -1,
  [low, high]: readonly [number, number],
): Span[] {
  const { rect } = housed(house);
  const { id, level = 0, turn = 0 } = house;
  const [x, z] = [rect.x + rect.w / 2, rect.z + rect.d / 2];
  return (HOUSE_PICTURES[id] ?? []).flatMap((flat): Span[] => {
    const [x0, y0, z0, x1, y1, z1] = spun(flat, 360 - 90 * turn, 1);
    const [from, to, off] =
      along === 0 ? [x0 + x, x1 + x, z0 + z] : [z0 + z, z1 + z, x0 + x];
    const up = level * STOREY;
    const proud = (off - face) * out;
    const here = to - from > AIR && proud > -SAME && proud < PROUD;
    return here && y0 + up < high && y1 + up > low
      ? [[from - AIR, to + AIR]]
      : [];
  });
}

/** Un regard à plat, d'un point à un autre, passe par ce mur */
function hides(
  { along, low, high }: Line,
  spans: readonly Span[],
  from: readonly [number, number],
  to: readonly [number, number],
): boolean {
  const [u, v] = along === 0 ? [0, 1] : [1, 0];
  const [a, b] = [from[v]!, to[v]!];
  const middle = (low + high) / 2;
  if ((a - middle) * (b - middle) >= 0) {
    return false;
  }
  const at = from[u]! + ((to[u]! - from[u]!) * (middle - a)) / (b - a);
  return spans.some(([one, two]) => at > one && at < two);
}

/**
 * Les murs d'un bâtiment à portée de ce point, vus d'où il est : comme `pansNear`, pour ce
 * qui doit être plein entre ces deux hauteurs. Nul : n'importe où, même une ouverture.
 * `bare` : et sans affiche peinte, pour ce qu'on y accroche.
 */
export function pansIn(
  house: House,
  { x, z, level }: Where,
  reach: number,
  range: readonly [low: number, high: number] | null,
  bare = false,
): Pan[] {
  const floor = level * STOREY;
  const all = linesOf(house, level);
  const tall = new Map(
    all.map((line) => [line, solid(line, floor + WAIST, floor + WAIST)]),
  );
  return all.flatMap((line): Pan[] => {
    const { along, low, high, blocks } = line;
    const [finger, across] = along === 0 ? [x, z] : [z, x];
    const near = across >= (low + high) / 2;
    const face = near ? high : low;
    if (Math.abs(across - face) > reach) {
      return [];
    }
    const ends: Span = [
      Math.min(...blocks.map(({ min }) => min[along]!)),
      Math.max(...blocks.map(({ max }) => max[along]!)),
    ];
    const full = range
      ? solid(line, floor + range[0], floor + range[1])
      : [ends];
    // Les autres murs coupent celui-ci : chaque pièce a son pan
    const row = near ? face + SAME : face - SAME;
    const bars = all.flatMap((other): Span[] =>
      other.along === along ||
      !other.blocks.some(
        ({ min, max }) => min[2 - along]! < row && max[2 - along]! > row,
      )
        ? []
        : [[other.low, other.high]],
    );
    const papers =
      bare && range
        ? pictures(house, along, face, near ? 1 : -1, [
            ...[floor + range[0], floor + range[1]],
          ] as [number, number])
        : [];
    const spans = [...bars, ...papers].reduce(
      (left, bar) => minus(left, bar),
      [...full],
    );
    const side: Side = along === 0 ? (near ? "n" : "s") : near ? "w" : "e";
    return spans.flatMap(([from, to]): Pan[] => {
      const shut = (at: number) =>
        bars.some((bar) => bar.some((end) => Math.abs(end - at) < SAME));
      const edge = (at: number) =>
        [...ends, ...papers.flat()].some((end) => Math.abs(end - at) < SAME) ||
        shut(at);
      const closed = [shut(from), shut(to)] as const;
      // (à côté d'une ouverture, on laisse la place de son cadre)
      const [a, b] = [
        from + (range && !edge(from) ? CASING : 0),
        to - (range && !edge(to) ? CASING : 0),
      ];
      const spot = Math.max(a, Math.min(b, finger));
      const [eye, target] =
        along === 0
          ? ([
              [x, z],
              [spot, row],
            ] as const)
          : ([
              [x, z],
              [row, spot],
            ] as const);
      const hidden =
        a >= b ||
        all.some(
          (other) =>
            other !== line && hides(other, tall.get(other)!, eye, target),
        );
      return hidden
        ? []
        : [
            {
              ...{ side, face, from: a, to: b, closed },
              top: Math.min(
                CLEAR,
                ...blocks
                  .filter(({ min, max }) => min[along]! < b && max[along]! > a)
                  .map(({ max }) => max[1] - floor)
                  .filter((up) => up > WAIST + KNEE),
              ),
            },
          ];
    });
  });
}

/** Ce mur est plein derrière ce qu'on y accroche (comme `backs`, dans pans.ts) */
export const backsIn = (
  house: House,
  level: number,
  { side, face }: Pick<Pan, "side" | "face">,
  [from, to]: Span,
  [low, high]: Span,
): boolean => {
  const floor = level * STOREY;
  const along = side === "n" || side === "s" ? 0 : 2;
  return linesOf(house, level).some(
    (line) =>
      line.along === along &&
      [line.low, line.high].some((one) => Math.abs(one - face) < SAME) &&
      solid(line, floor + low, floor + high).some(
        ([a, b]) => a <= from + SAME && b >= to - SAME,
      ),
  );
};

/** Les angles rentrants d'un bâtiment, vus de ce point ; le plus proche d'abord */
export function cornersIn(house: House, at: Where, reach: number): Corner[] {
  const pans = pansIn(house, at, reach, [WAIST, CLEAR - 0.5]);
  const across = pans.filter(({ side }) => side === "n" || side === "s");
  const along = pans.filter(({ side }) => side === "w" || side === "e");
  const found = across.flatMap((one) =>
    along.flatMap((two) => {
      const [x, z] = [two.face, one.face];
      const meets =
        Math.abs((two.side === "w" ? one.from : one.to) - x) < SAME &&
        Math.abs((one.side === "n" ? two.from : two.to) - z) < SAME;
      const far = Math.hypot(at.x - x, at.z - z);
      const [north, west] = [one.side === "n", two.side === "w"];
      return meets && far < reach
        ? [
            {
              ...{ x, z, far },
              turn: west ? (north ? 0 : 90) : north ? 270 : 180,
              top: Math.min(one.top, two.top),
            },
          ]
        : [];
    }),
  );
  return found.sort((a, b) => a.far - b.far);
}

/** Le plafond au-dessus de ce point, depuis le sol de l'étage (m) ; nul : le ciel */
export function roofIn(house: House, { x, z, level }: Where): number | null {
  const floor = level * STOREY;
  const high = ceilingIn(house, x, floor + WAIST, z);
  return high === null ? null : high - floor;
}

/** Les passages d'un étage, d'un côté à l'autre du mur, avec `margin` libre devant (m) */
export function doorsIn(house: House, level: number, margin: number): Box[] {
  const floor = level * STOREY;
  return linesOf(house, level).flatMap((line): Box[] => {
    const { along, low, high, blocks } = line;
    const parts = solid(line, floor + KNEE, floor + WAIST);
    return parts.slice(1).flatMap(([to], k): Box[] => {
      const from = parts[k]![1];
      const middle = (from + to) / 2;
      const top = Math.min(
        ...blocks
          .filter(
            ({ min, max }) => min[along]! < middle && max[along]! > middle,
          )
          .map(({ min }) => min[1])
          .filter((y) => y > floor + WAIST),
        floor + CLEAR,
      );
      const [a, b] = [low - margin, high + margin];
      return to - from > WIDEST
        ? []
        : [
            along === 0
              ? [from, floor, a, to, top, b]
              : [a, floor, from, b, top, to],
          ];
    });
  });
}

/**
 * Les marches d'un bâtiment et leur trémie, avec `margin` libre à leur pied, et en haut (m)
 */
export const stairsIn = (house: House, margin: number): Box[] =>
  housed(house).blocks.flatMap(({ min, max, rise }): Box[] => {
    // (une pente de toit n'est pas un escalier)
    const { levels } = housed(house).spec;
    if (!rise || min[1] > ((house.level ?? 0) + levels - 1) * STOREY) {
      return [];
    }
    const along = rise.startsWith("x") ? 0 : 2;
    const after = rise.endsWith("+");
    /** De part et d'autre des marches, à cette hauteur */
    const beside = (end: boolean, y: number): Box => {
      const [from, to] = [[...min], [...max]];
      from[along] = end ? max[along]! : min[along]! - margin;
      to[along] = end ? max[along]! + margin : min[along]!;
      return [from[0]!, y, from[2]!, to[0]!, y + CLEAR, to[2]!];
    };
    return [
      [...min, max[0], max[1] + CLEAR, max[2]],
      beside(!after, min[1]),
      beside(after, max[1]),
    ];
  });

/** Ce point est sur ses marches, ou au-dessus de leur trémie */
export const onSteps = (house: House, { x, z, level }: Where): boolean =>
  stairsIn(house, 0).some(
    ([x0, y0, z0, x1, y1, z1]) =>
      [x > x0, x < x1, z > z0, z < z1].every(Boolean) &&
      level * STOREY >= y0 - KNEE &&
      level * STOREY < y1,
  );

/** Les meubles d'origine entrent d'autant dans les murs, sans que ça se voie (m) */
const GIVE = 0.08;

/** Un bloc de ce bâtiment touche une de ces boîtes ; les barreaux aussi */
export function hits(house: House, boxes: readonly Box[]): boolean {
  const tight = boxes.map(([x0, y0, z0, x1, y1, z1]): Box => {
    const [a, b] = [
      Math.min(GIVE, (x1 - x0) / 4),
      Math.min(GIVE, (z1 - z0) / 4),
    ];
    const c = Math.min(GIVE, (y1 - y0) / 4);
    return [x0 + a, y0 + c, z0 + b, x1 - a, y1, z1 - b];
  });
  return housed(house).blocks.some(({ min, max }) =>
    tight.some((box) => overlaps([...min, ...max], box)),
  );
}

/** Le plancher sous cet objet : le plus haut sous son milieu et ses coins (m) */
export function stepUnder(
  lattice: Lattice,
  { x, z, level = 0 }: Pick<Thing, "x" | "z" | "level">,
  [x0, , z0, x1, , z1]: Box,
): number {
  if (!lattice.plan.houses?.length) {
    return 0;
  }
  return Math.max(
    0,
    ...[
      [x, z],
      ...[x0 + SAME, x1 - SAME].flatMap((dx) =>
        [z0 + SAME, z1 - SAME].map((dz) => [x + dx, z + dz]),
      ),
    ].map(([i, j]) => lattice.stepAt(level, i!, j!) ?? 0),
  );
}
