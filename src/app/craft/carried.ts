import {
  type Blueprint,
  type Gadget,
  MOST_WORKS,
  type Place,
  type Side,
  type Where,
  type Wire,
} from "./blueprint";
import { type Hanging, bearerOf, homeOf, levelled, round } from "./contents";
import { thinned } from "./extras";
import { isHung, isLeaf, isUnique } from "./gadget-kinds";
import type { Lattice } from "./lattice";
import { freeCircuits, freshId, isLamp } from "./wires";

type Arrival = NonNullable<Gadget["end"]>;
/** L'arrivée d'un mécanisme qui n'est pas du même côté que lui */
interface Parted {
  readonly id: number;
  readonly end: Arrival;
}

/** Ce qu'une salle ou un bâtiment emporte de mécanismes */
export interface Carried {
  readonly gadgets?: readonly Gadget[];
  /** Les siens dont l'arrivée est dehors : elle reste où elle est dans la carte */
  readonly away?: readonly Parted[];
  /** Les arrivées qui sont chez lui, d'un mécanisme resté dehors */
  readonly ends?: readonly Parted[];
}

/** Ce qui est à cette salle ou à ce bâtiment */
export interface Owner {
  readonly mine: (spot: Where) => boolean;
  /** Une chose accrochée : à qui est son mur, ou la salle d'où on la voit */
  readonly hangs: (one: Hanging, level: number) => boolean;
}

/** Ce que cette salle a à elle, sa terrasse comprise */
export const ownerOf = (lattice: Lattice, hall: number): Owner => ({
  mine: (spot) => homeOf(lattice, spot) === hall,
  hangs: (one, level) => bearerOf(lattice, one, level) === hall,
});

/** Le même quart de tour que la salle */
export const NEXT = { n: "e", e: "s", s: "w", w: "n" } as const;
const WAYS: Readonly<Record<Side, readonly [x: number, z: number]>> = {
  ...{ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] },
};
const DECK_CELLS = [-0.5, 0.5].flatMap((dx) =>
  [-0.5, 0.5].map((dz) => [dx, dz] as const),
);

function owns({ mine, hangs }: Owner, { kind }: Gadget, at: Arrival): boolean {
  const { x, z, level = 0, to = "n" } = at;
  if (isHung(kind)) {
    return hangs({ x, z, to }, level);
  }
  if (isLeaf(kind)) {
    // (une porte regarde dehors : sa salle est derrière elle)
    const [dx, dz] = WAYS[to];
    return mine({ x: x - dx / 2, z: z - dz / 2, level });
  }
  return kind === "platform"
    ? DECK_CELLS.every(([dx, dz]) => mine({ x: x + dx, z: z + dz, level }))
    : mine({ x, z, level });
}

/** Partage les mécanismes : ce que cette salle emporte, et ce qui reste dans la carte */
export function parted(
  { gadgets }: Blueprint,
  owner: Owner,
): { readonly own: Carried; readonly rest: Pick<Blueprint, "gadgets"> } {
  if (!gadgets) {
    return { own: {}, rest: {} };
  }
  const own = gadgets.filter((one) => owns(owner, one, one));
  const sent = (list: readonly Gadget[], here: boolean): readonly Parted[] =>
    list.flatMap(({ id, end, ...one }) =>
      end && owns(owner, { id, ...one }, end) === here ? { id, end } : [],
    );
  const rest = gadgets.filter((one) => !own.includes(one));
  return {
    own: { gadgets: own, away: sent(own, false), ends: sent(rest, true) },
    rest: { gadgets: rest },
  };
}

/** Déplace ce qu'elle emporte : `to` dit où va chaque point, `up` de combien d'étages */
export function carriedTo(
  { gadgets, away, ends }: Carried,
  to: (x: number, z: number) => readonly [number, number],
  up: number,
  spun = false,
): Carried {
  if (!gadgets) {
    return {};
  }
  const move = <T extends Place & { readonly to?: Side }>(one: T): T => {
    const [x, z] = to(one.x, one.z);
    return {
      ...{ ...one, x: round(x), z: round(z) },
      ...levelled((one.level ?? 0) + up),
      ...(spun && one.to ? { to: NEXT[one.to] } : {}),
    };
  };
  const still = new Set(away?.map(({ id }) => id));
  return {
    gadgets: gadgets.map((one) => ({
      ...move(one),
      // (son arrivée est restée dehors : on la lui rendra en la reposant)
      ...(one.end ? { end: still.has(one.id) ? one.end : move(one.end) } : {}),
    })),
    away,
    ends: ends?.map(({ id, end }) => ({ id, end: move(end) })),
  };
}

/**
 * Une salle de la bande, prête pour cette carte : des numéros neufs si les siens y sont déjà
 * pris, et ni second lustre ni second piège.
 */
export function numbered<T extends Carried & Pick<Blueprint, "wires">>(
  plan: Blueprint,
  stamp: T,
): T {
  const { gadgets: all = [], wires = [] } = stamp;
  const { gadgets: old = [] } = plan;
  const used = new Set(old.map(({ id }) => id));
  const gadgets = all.filter(
    ({ kind }) => !isUnique(kind) || !old.some((one) => one.kind === kind),
  );
  if (gadgets.length === all.length && !all.some(({ id }) => used.has(id))) {
    return stamp;
  }
  const first = freshId(plan);
  const ids = new Map(gadgets.map(({ id }, k) => [id, first + k]));
  return {
    ...stamp,
    gadgets: gadgets.map((one) => ({ ...one, id: ids.get(one.id)! })),
    wires: wires.flatMap((wire): Wire[] => {
      const from = ids.get(wire.from);
      const to = "to" in wire ? ids.get(wire.to) : 0;
      return from === undefined || to === undefined
        ? []
        : ["to" in wire ? { from, to } : { ...wire, from }];
    }),
  };
}

/** Repose dans la carte ce que cette salle emportait */
export function dropped(
  plan: Blueprint,
  { gadgets = [], ends = [], wires }: Carried & Pick<Blueprint, "wires">,
): Pick<Blueprint, "gadgets" | "wires"> {
  const known = new Map(ends.map(({ id, end }) => [id, end]));
  const all = [
    ...(plan.gadgets ?? []).map((one) =>
      known.has(one.id) ? { ...one, end: known.get(one.id) } : one,
    ),
    ...gadgets,
  ];
  const more = wires?.filter((wire) => !plan.wires?.includes(wire)) ?? [];
  return {
    ...(all.length > 0 ? { gadgets: all } : {}),
    ...(more.length > 0 ? { wires: [...(plan.wires ?? []), ...more] } : {}),
  };
}

/**
 * Sa copie : des numéros et un circuit neufs, et les seuls fils dont elle a les deux bouts.
 * `at` : d'où elle vient ; une arrivée restée dehors est aussi loin de la copie.
 */
export function doubled<T extends Carried & Partial<Blueprint>>(
  plan: Blueprint,
  stamp: T,
  at: Where,
): T {
  const { gadgets: old = [], wires: known = [], things: there = [] } = plan;
  // (les figurants de trop restent sur place)
  const things =
    stamp.things && thinned([...there, ...stamp.things]).slice(there.length);
  // (une seule tourelle, un seul lustre, un seul plafond piégé par carte)
  const all = (stamp.gadgets ?? []).filter(
    ({ kind }) => !isUnique(kind) || !old.some((one) => one.kind === kind),
  );
  const fits = old.length + all.length <= MOST_WORKS.gadgets;
  const gadgets = fits ? all : [];
  const first = freshId(plan);
  const ids = new Map(gadgets.map(({ id }, k) => [id, first + k]));
  const lit = new Set(
    things?.flatMap((one) => (isLamp(one) ? (one.circuit ?? 0) : [])),
  );
  const own = known.filter(
    (wire) =>
      ids.has(wire.from) &&
      ("to" in wire ? ids.has(wire.to) : lit.has(wire.lamps)),
  );
  const inner =
    known.length + own.length <= MOST_WORKS.wires ? own : ([] as Wire[]);
  // Un circuit neuf pour chacun des siens, tant qu'il en reste
  const led = new Set(
    inner.flatMap((wire) => ("lamps" in wire ? wire.lamps : [])),
  );
  const free = freeCircuits(plan);
  const circuits = new Map(
    [...led].flatMap((one, k) => (free[k] ? [[one, free[k]] as const] : [])),
  );
  const still = new Set(stamp.away?.map(({ id }) => id));
  const near = (end: Arrival): Arrival => ({
    ...{ ...end, x: round(end.x - at.x), z: round(end.z - at.z) },
    ...levelled((end.level ?? 0) - at.level),
  });
  return {
    ...stamp,
    ...(stamp.gadgets
      ? {
          gadgets: gadgets.map((one) => ({
            ...{ ...one, id: ids.get(one.id)! },
            ...(one.end && still.has(one.id) ? { end: near(one.end) } : {}),
          })),
        }
      : {}),
    ...{ ends: undefined, away: undefined },
    wires: inner.flatMap((wire): Wire[] => {
      const from = ids.get(wire.from)!;
      if ("to" in wire) {
        return [{ from, to: ids.get(wire.to)! }];
      }
      const lamps = circuits.get(wire.lamps);
      return lamps ? [{ from, lamps }] : [];
    }),
    things: things?.map((one) =>
      one.circuit
        ? {
            ...one,
            circuit: circuits.get(one.circuit as 1 | 2 | 3) ?? undefined,
          }
        : one,
    ),
  };
}
