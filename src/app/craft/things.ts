import type { PropSpot } from "../sim/props";
import { type Blueprint, type Choice, STOREY, type Thing } from "./blueprint";
import { round, storey } from "./contents";
import type { Lattice } from "./lattice";
import { objectOf, tableOf } from "./objects";
import type { Ray, Spot } from "./pick";
import { type Settled, settleOwn } from "./settle-thing";
import type { Box } from "./shapes";
import { degrees, placed, shapesOf, sideOf, spin, turnTo } from "./thing-box";

/** Ce qui est posé là est à la hauteur du dessus, à peu près (m) */
const RESTS = 0.12;

/** Le dessus d'un meuble : sa hauteur depuis le sol de l'étage 0, et ce qu'il porte */
function topOf(thing: Thing) {
  const spec = objectOf(thing.piece);
  const table = spec && tableOf(spec);
  if (!table) {
    return null;
  }
  const { x, z, y = 0, level = 0, turn = 0, scale = 1 } = thing;
  const [x0, up, z0, x1, , z1] = table;
  return {
    high: level * STOREY + y + up * scale,
    carries: (at: Spot) => {
      const [u, v] = spin((at.x - x) / scale, (at.z - z) / scale, -turn);
      return u >= x0 && u <= x1 && v >= z0 && v <= z1;
    },
  };
}

/** Ce qui se tient debout, et de quelle hauteur il part ; nul s'il est accroché */
function footOf(thing: Thing): number | null {
  const { hold, box } = objectOf(thing.piece) ?? {};
  const { y = 0, level = 0, scale = 1 } = thing;
  // (une selle a son origine au-dessus de ses pieds, un oiseau sa queue en dessous)
  const under = box && box[1] < -0.2 ? box[1] * scale : 0;
  return hold === "floor" || hold === "top" ? level * STOREY + y + under : null;
}

/** Ce qui est posé dessus : objets et choses à casser, pour les emporter avec lui */
export function ridersOf(
  { things = [], props = [] }: Blueprint,
  at: number,
): { things: readonly number[]; props: readonly number[] } {
  const found = new Set<number>();
  const broken = new Set<number>();
  const look = (from: number) => {
    const top = topOf(things[from]!);
    if (!top) {
      return;
    }
    const rests = (foot: number | null, spot: Spot) =>
      foot !== null && Math.abs(foot - top.high) < RESTS && top.carries(spot);
    things.forEach((one, k) => {
      if (k !== at && !found.has(k) && rests(footOf(one), one)) {
        found.add(k);
        look(k);
      }
    });
    props.forEach((one, k) => {
      if (rests(one.y - one.size[1] / 2, one)) {
        broken.add(k);
      }
    });
  };
  look(at);
  const sorted = (all: ReadonlySet<number>) => [...all].sort((a, b) => a - b);
  return { things: sorted(found), props: sorted(broken) };
}

export function addThing(
  plan: Blueprint,
  thing: Thing,
): { plan: Blueprint; picked: Choice } {
  const { things = [] } = plan;
  return {
    plan: { ...plan, things: [...things, thing] },
    picked: { kind: "thing", at: things.length },
  };
}

/** Ceux qui n'ont plus rien sous eux, et ce qui est posé sur ceux-là */
function fallen(
  plan: Blueprint,
  riders: ReturnType<typeof ridersOf>,
  holds: (one: Spot) => boolean,
): ReturnType<typeof ridersOf> {
  const [things, props] = [new Set<number>(), new Set<number>()];
  for (const k of riders.things) {
    if (!holds(plan.things![k]!)) {
      const over = ridersOf(plan, k);
      [k, ...over.things].forEach((one) => things.add(one));
      over.props.forEach((one) => props.add(one));
    }
  }
  for (const k of riders.props) {
    if (!holds(plan.props![k]!)) {
      props.add(k);
    }
  }
  return { things: [...things], props: [...props] };
}

/**
 * Met cet objet à cette place, ou un autre à la sienne ; ce qui est dessus le suit et tourne
 * avec lui, et tombe par terre si le nouveau meuble ne le porte pas. Aucun objet ne change
 * de rang.
 */
export function moveThing(plan: Blueprint, at: number, to: Thing): Blueprint {
  const { things = [], props } = plan;
  const from = things[at]!;
  const { circuit } = from;
  const next = {
    ...to,
    ...(to.circuit === undefined && circuit !== undefined ? { circuit } : {}),
  };
  const same = next.piece === from.piece;
  const [old, now] = [topOf(from), topOf(next)];
  const riders = ridersOf(plan, at);
  // (un autre meuble a peut-être son dos d'un autre côté)
  const turn = same
    ? degrees((next.turn ?? 0) - (from.turn ?? 0))
    : turnTo(behind(from), behind(next));
  const grown = (next.scale ?? 1) / (from.scale ?? 1);
  const floors = (next.level ?? 0) - (from.level ?? 0);
  const rise = old && now ? now.high - old.high : 0;
  const spot = ({ x, z }: Spot): Spot => {
    const size = same ? grown : 1;
    const [dx, dz] = spin((x - from.x) * size, (z - from.z) * size, turn);
    return { x: round(next.x + dx), z: round(next.z + dz) };
  };
  const down = fallen(plan, riders, (one) => same || !!now?.carries(spot(one)));
  /** De combien monte ce qui avait ses pieds à cette hauteur */
  const lifted = (foot: number, falls: boolean) =>
    falls ? (next.level ?? 0) * STOREY - foot : rise;
  return {
    ...plan,
    things: things.map((one, k): Thing => {
      if (k === at) {
        return next;
      }
      if (!riders.things.includes(k)) {
        return one;
      }
      const up = lifted(footOf(one)!, down.things.includes(k));
      return {
        ...{ ...one, ...spot(one) },
        level: (one.level ?? 0) + floors || undefined,
        y: round((one.y ?? 0) + up - floors * STOREY),
        turn: degrees((one.turn ?? 0) + turn) || undefined,
      };
    }),
    props: props?.map((one, k): PropSpot => {
      if (!riders.props.includes(k)) {
        return one;
      }
      const [a, b, c] = one.size;
      const aside = Math.round(turn / 90) % 2 === 1;
      const up = lifted(one.y - b / 2, down.props.includes(k));
      return {
        ...{ ...one, ...spot(one), y: round(one.y + up) },
        size: aside ? [c, b, a] : one.size,
        ...(turn ? { turn: (one.turn ?? 0) + (turn * Math.PI) / 180 } : {}),
      };
    }),
  };
}

/** De quel côté est son dos, là où il est */
const behind = ({ piece, turn = 0 }: Thing) =>
  sideOf(objectOf(piece)?.back ?? "n", turn);

/** Sans ces objets ni ces choses à casser */
const without = (
  plan: Blueprint,
  gone: ReturnType<typeof ridersOf>,
): Blueprint => ({
  ...plan,
  things: plan.things?.filter((_, k) => !gone.things.includes(k)),
  props: plan.props?.filter((_, k) => !gone.props.includes(k)),
});

/** Retire cet objet, et ce qui est dessus */
export function removeThing(plan: Blueprint, at: number): Blueprint {
  const { things, props } = ridersOf(plan, at);
  return without(plan, { things: [...things, at], props });
}

/**
 * Un autre objet à la place de celui-ci, dos au même mur s'il y en avait un ; à donner à
 * `moveThing` pour l'écrire dans la carte.
 */
export function swapThing(
  plan: Blueprint,
  lattice: Lattice,
  at: number,
  piece: string,
): Settled {
  const { x, z, level = 0, turn = 0, ...old } = plan.things![at]!;
  const back = objectOf(old.piece)?.back ?? "n";
  const own = objectOf(piece)?.back ?? "n";
  // (son dos reste du côté où était celui de l'autre)
  const same = degrees(turn + turnTo(own, back));
  const tried = [true, false].map((magnet) =>
    settleOwn(...([lattice, at, piece, { x, z, level }] as const), {
      magnet,
      turn: same,
      lift: 0,
    }),
  ) as [Settled, Settled];
  const [pulled, still] = tried;
  const free = pulled.snap === "grid" ? [still, pulled] : tried;
  return free.find(({ refused }) => refused === null) ?? free[0]!;
}

/** Un petit objet se touche à quelques centimètres près (m) */
const [SMALL, ROUND_IT] = [0.6, 0.08];

/** Où ce regard entre dans cette boîte ; infini s'il la manque */
export function enters({ from, way }: Ray, box: Box): number {
  let [near, far] = [0, Infinity];
  for (const k of [0, 1, 2] as const) {
    const along = way[k] || 1e-9;
    const a = (box[k] - from[k]) / along;
    const b = (box[(k + 3) as 3 | 4 | 5] - from[k]) / along;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? near : Infinity;
}

/** Ses morceaux, ou sa boîte entière ; un peu plus large s'il est tout petit */
export function touchable(thing: Thing, whole: boolean): readonly Box[] {
  const spec = objectOf(thing.piece);
  const parts = whole ? [] : shapesOf(thing);
  if (!spec || parts.length > 0) {
    return parts;
  }
  const box = placed(spec.box, thing);
  const small = [0, 1, 2].every((k) => box[k + 3]! - box[k]! < SMALL);
  const more = small ? ROUND_IT : 0;
  return [box.map((v, k) => v + (k < 3 ? -more : more)) as unknown as Box];
}

/** L'objet touché par ce regard, à cet étage ; le plus proche */
export function thingAt(
  { things = [] }: Blueprint,
  ray: Ray,
  level: number,
): number | null {
  const here = things.flatMap((thing, at) =>
    storey(thing.level ?? 0, (thing.y ?? 0) + 0.05) === level
      ? [{ thing, at }]
      : [],
  );
  // (d'abord ses formes exactes, puis de quoi toucher entre les pieds d'une table)
  for (const whole of [false, true]) {
    let [best, near]: [number | null, number] = [null, Infinity];
    for (const { thing, at } of here) {
      const first = Math.min(
        ...touchable(thing, whole).map((box) => enters(ray, box)),
      );
      if (first < near) {
        [best, near] = [at, first];
      }
    }
    if (best !== null) {
      return best;
    }
  }
  return null;
}

/**
 * Le point du dessus d'un meuble que ce regard touche, à cet étage : à donner à
 * `settleThing` à la place du point du sol, pour y poser quelque chose.
 */
export function topAt(
  { things = [] }: Blueprint,
  { from, way }: Ray,
  level: number,
): Spot | null {
  let [best, near]: [Spot | null, number] = [null, Infinity];
  for (const thing of things) {
    const top = topOf(thing);
    const t = top ? (top.high - from[1]) / way[1] : -1;
    const spot = { x: from[0] + t * way[0], z: from[2] + t * way[2] };
    const seen = way[1] < 0 && t > 0 && t < near;
    if (seen && storey(0, top!.high) === level && top!.carries(spot)) {
      [best, near] = [spot, t];
    }
  }
  return best;
}
