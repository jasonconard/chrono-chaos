import { BODY } from "../sim/collide";
import type { Point } from "../sim/works";
import { berths } from "./berths";
import {
  type Blueprint,
  DECK,
  type Gadget,
  type GadgetKind,
  MOST_WORKS,
  type Place,
  STOREY,
  type Side,
  type Where,
} from "./blueprint";
import { flightClear, rideClear } from "./clearance";
import { atop } from "./earth";
import { type Hung, hangsIn, hung } from "./hanging";
import { Lattice } from "./lattice";
import { type Passage, isPassage, passageNear } from "./passages";
import { placeAt, solidOf, standing } from "./points";
import { stands } from "./stairs";
import { swept } from "./wires";
import { PAD } from "./works";

/** Le mécanisme lui-même, ou son arrivée */
export type Tip = "start" | "end";

/**
 * Pourquoi il ne se pose pas là : pas de mur, pas de passage, un passage déjà fermé, pas de
 * sol, plus de place, trop de mécanismes, ni sol plat ni bord ; ou son vol ou son trajet
 * que quelque chose gêne.
 */
export type GadgetRefusal =
  | ("wall" | "doorway" | "closed" | "outside" | "taken" | "most" | "edge")
  | ("flight" | "ride");
/** Ce qui cloche une fois posé */
export type Trouble = "wall" | "doorway" | "floor" | "end" | "flight" | "ride";

export type GadgetOutcome =
  | {
      readonly plan: Blueprint;
      readonly picked: { readonly kind: "gadget"; readonly at: number };
    }
  | { readonly refused: GadgetRefusal };

/** Un mécanisme en main : là où il irait, et ce qui l'en empêche */
export interface Trial {
  readonly gadget: Gadget;
  readonly refused: GadgetRefusal | null;
}

type Spot = Place & { readonly to?: Side };

/** Au sol, à la demi-case ; si c'est pris, on cherche jusque-là (m) */
const STEP = 0.5;
const REACH = 2;
/** Entre deux pièces accrochées au même mur (m) */
const APART = 0.45;
/** À quelle distance l'arrivée se pose d'elle-même : la première qui va (m) */
const AWAY = {
  platform: [4, 3, 5, 6, 2],
  spring: [6, 5, 4, 3, 7, 8],
  portal: [4, 3, 5, 2, 6],
} as const;
const WAYS: readonly (readonly [Side, x: number, z: number])[] = [
  ...[["n", 0, -1] as const, ["e", 1, 0] as const],
  ...[["s", 0, 1] as const, ["w", -1, 0] as const],
];
const NEXT: Readonly<Record<Side, Side>> = { n: "e", e: "s", s: "w", w: "n" };

/** Ce qui se ferme en travers d'un passage */
export const isLeaf = (kind: GadgetKind): kind is "door" | "gate" | "secret" =>
  kind === "door" || kind === "gate" || kind === "secret";
/** Ce qui s'accroche à un mur */
export const isHung = (kind: GadgetKind): kind is "button" | "target" =>
  kind === "button" || kind === "target";
/** Ce qui a une arrivée */
export const isSent = (
  kind: GadgetKind,
): kind is "platform" | "portal" | "spring" =>
  kind === "platform" || kind === "portal" || kind === "spring";

/** La moitié de la place qu'il prend au sol (m) */
const halfOf = (kind: GadgetKind): number =>
  kind === "platform"
    ? DECK.wide / 2
    : kind === "plate" || kind === "portal" || kind === "spring"
      ? PAD[kind] / 2
      : 0;

const levelOf = ({ level = 0 }: Place) => level;
const cellOf = (at: Place): readonly [number, number] => [
  Math.floor(at.x),
  Math.floor(at.z),
];
const whereOf = ({ x, z, level = 0 }: Place): Where => ({ x, z, level });
const half = (value: number) => Math.round(value / STEP) * STEP;

/** Ce qui prend déjà de la place au sol ; un vol peut finir n'importe où */
const footprints = (gadgets: readonly Gadget[]): [Place, half: number][] =>
  gadgets.flatMap((one): [Place, number][] => {
    const wide = halfOf(one.kind);
    return wide === 0
      ? []
      : one.end && one.kind !== "spring"
        ? [
            [one, wide],
            [one.end, wide],
          ]
        : [[one, wide]];
  });

/** Au plus près d'ici, une place libre et assez large pour qu'on y tienne debout */
function onFloor(
  plan: Blueprint,
  lattice: Lattice,
  finger: Where,
  wide: number,
  taken: readonly [Place, number][],
): Place | "outside" | "taken" {
  const at = atop(lattice, finger);
  const { level } = at;
  if (!stands(lattice, level, ...cellOf(at))) {
    return "outside";
  }
  const free = standing(plan, lattice, Math.max(wide, BODY.radius));
  const home = lattice.homeAt(level, ...cellOf(at));
  const [x, z] = [half(at.x), half(at.z)];
  const count = (2 * REACH) / STEP + 1;
  const [spot] = Array.from({ length: count ** 2 }, (_, k) => ({
    x: x - REACH + (k % count) * STEP,
    z: z - REACH + Math.floor(k / count) * STEP,
  }))
    .map((one) => ({ ...one, far: Math.hypot(one.x - at.x, one.z - at.z) }))
    .filter(({ far }) => far <= REACH)
    .sort((a, b) => a.far - b.far)
    .filter(
      (one) =>
        lattice.homeAt(level, ...cellOf(one)) === home &&
        !taken.some(
          ([other, size]) =>
            levelOf(other) === level &&
            Math.abs(other.x - one.x) < size + wide &&
            Math.abs(other.z - one.z) < size + wide,
        ) &&
        free({ ...one, level }),
    );
  return spot ? placeAt({ ...spot, level }) : "taken";
}

/** Où se poserait ce bout-là, sans regarder encore ce qui gêne le vol ou le trajet */
function settle(
  plan: Blueprint,
  lattice: Lattice,
  gadget: Gadget,
  tip: Tip,
  at: Where,
): Spot | GadgetRefusal {
  const { kind } = gadget;
  const others = (plan.gadgets ?? []).filter(({ id }) => id !== gadget.id);
  if (isHung(kind)) {
    const spot = hung(solidOf(plan, lattice).blocks, lattice, kind, at);
    return !spot
      ? "wall"
      : others.some((one) => isHung(one.kind) && crowds(one, spot))
        ? "taken"
        : spot;
  }
  if (isLeaf(kind)) {
    const spot = passageNear(lattice, atop(lattice, at));
    return !spot
      ? "doorway"
      : others.some((one) => isLeaf(one.kind) && meets(one, spot))
        ? "closed"
        : spot;
  }
  if (kind === "platform") {
    const { level } = atop(lattice, at);
    const spot = placeAt({ x: Math.round(at.x), z: Math.round(at.z), level });
    const other = tip === "start" ? gadget.end : gadget;
    return other && meets(other, spot)
      ? "taken"
      : berths(lattice, spot)
        ? spot
        : "edge";
  }
  const landing = kind === "spring" && tip === "end";
  const own: [Place, number][] =
    kind === "portal"
      ? [[tip === "start" ? (gadget.end ?? gadget) : gadget, halfOf(kind)]]
      : [];
  const known = tip === "end" || !!gadget.end;
  return onFloor(
    ...([plan, lattice, at] as const),
    landing ? BODY.radius : halfOf(kind),
    landing ? [] : [...footprints(others), ...(known ? own : [])],
  );
}

const crowds = (a: Gadget, b: Hung) =>
  a.to === b.to &&
  levelOf(a) === levelOf(b) &&
  Math.hypot(a.x - b.x, a.z - b.z) < APART;
const meets = (a: Place, b: Place | Passage) =>
  a.x === b.x && a.z === b.z && levelOf(a) === levelOf(b);

/** Ce bout-là, mis à cette place */
function withTip(gadget: Gadget, tip: Tip, spot: Spot): Gadget {
  const { x, z, level } = spot;
  const place = { x, z, ...(level ? { level } : {}) };
  if (tip === "end") {
    const to = spot.to ?? gadget.end?.to;
    return { ...gadget, end: { ...place, ...(to ? { to } : {}) } };
  }
  const { id, kind, end } = gadget;
  const to = spot.to ?? gadget.to;
  return {
    ...{ id, kind, ...place },
    ...(to ? { to } : {}),
    ...(end ? { end } : {}),
  };
}

/** Un bout de vol ou de trajet, là où sont les blocs (m) */
export function pointOf(lattice: Lattice, kind: GadgetKind, at: Place): Point {
  const { x, z, level = 0 } = at;
  const [i, j] = cellOf(at);
  const { bounds } = lattice;
  const step = lattice.stepAt(level, x, z) ?? 0;
  // (au bord du vide, une plateforme affleure le sol d'à côté)
  const down = kind === "platform" && !lattice.cell(level, i, j)?.floor;
  return {
    x: x - bounds.x - bounds.w / 2,
    y: level * STOREY + step - (down ? DECK.thick : 0),
    z: z - bounds.z - bounds.d / 2,
  };
}

/** Ce qui gêne ce vol ou ce trajet, dans la carte où il est posé */
function hindrance(
  plan: Blueprint,
  lattice: Lattice,
  gadget: Gadget,
): "flight" | "ride" | null {
  const { kind, end } = gadget;
  if (!end || (kind !== "spring" && kind !== "platform")) {
    return null;
  }
  if (kind === "spring") {
    const { blocks, gravity } = solidOf(plan, lattice);
    const [from, to] = [gadget, end].map((one) => pointOf(lattice, kind, one));
    return flightClear(blocks, from!, to!, gravity) ? null : "flight";
  }
  // (une plateforme ouvre les balustrades de ses quais : on regarde avec elle)
  const { gadgets = [] } = plan;
  const placed = gadgets.includes(gadget);
  const next = placed
    ? plan
    : {
        ...plan,
        gadgets: [...gadgets.filter(({ id }) => id !== gadget.id), gadget],
      };
  const own = placed ? lattice : new Lattice(next);
  const [from, to] = [gadget, end].map((one) => pointOf(own, kind, one));
  return rideClear(solidOf(next, own).blocks, from!, to!) ? null : "ride";
}

/** Essaie de poser ce bout-là ici ; refusé, il se voit quand même sous le doigt */
export function tryGadget(
  plan: Blueprint,
  lattice: Lattice,
  gadget: Gadget,
  tip: Tip,
  at: Where,
): Trial {
  const spot = settle(plan, lattice, gadget, tip, at);
  if (typeof spot === "string") {
    const { level } = atop(lattice, at);
    const loose = placeAt({ x: half(at.x), z: half(at.z), level });
    return { gadget: withTip(gadget, tip, loose), refused: spot };
  }
  const next = withTip(gadget, tip, spot);
  return { gadget: next, refused: hindrance(plan, lattice, next) };
}

/** Lui trouve une arrivée tout près ; sinon, ce qui l'en empêche */
export function withEnd(
  plan: Blueprint,
  lattice: Lattice,
  gadget: Gadget,
): Gadget | GadgetRefusal {
  const { kind } = gadget;
  if (!isSent(kind)) {
    return gadget;
  }
  const { x, z, level = 0 } = gadget;
  const bare = { ...gadget, end: undefined };
  type Step = readonly [dx: number, dz: number, level: number];
  const spots: readonly Step[] = [
    ...(kind === "platform"
      ? [[0, 0, level + 1] as const, [0, 0, level - 1] as const]
      : []),
    ...AWAY[kind].flatMap((far) =>
      WAYS.map(([, dx, dz]): Step => [dx * far, dz * far, level]),
    ),
  ];
  const home = lattice.homeAt(level, ...cellOf(gadget));
  let why: GadgetRefusal =
    kind === "platform" ? "ride" : kind === "spring" ? "flight" : "taken";
  for (const [dx, dz, up] of spots) {
    const at = { x: x + dx, z: z + dz, level: up };
    // (un téléporteur reste dans sa salle : on le traîne plus loin ensuite)
    if (kind === "portal" && lattice.homeAt(up, ...cellOf(at)) !== home) {
      continue;
    }
    const { gadget: next, refused } = tryGadget(plan, lattice, bare, "end", at);
    if (!refused && next.end && (next.end.level ?? 0) === up) {
      return kind === "portal" ? turnedOut(plan, lattice, next) : next;
    }
    why = refused === "flight" || refused === "ride" ? refused : why;
  }
  return why;
}

/** Chaque bout d'un téléporteur regarde là où il y a de la place */
function turnedOut(plan: Blueprint, lattice: Lattice, gadget: Gadget): Gadget {
  return {
    ...gadget,
    to: gadget.to ?? openWay(plan, lattice, gadget),
    end: { ...gadget.end!, to: openWay(plan, lattice, gadget.end!) },
  };
}

/** Le côté où l'on marche le plus loin (jusqu'à 4 m) ; à égalité, le nord d'abord */
function openWay(plan: Blueprint, lattice: Lattice, at: Place): Side {
  const free = standing(plan, lattice);
  const room = ([, dx, dz]: (typeof WAYS)[number]) => {
    const steps = [1, 2, 3, 4].findIndex(
      (far) =>
        !free({ ...whereOf(at), x: at.x + dx * far, z: at.z + dz * far }),
    );
    return steps < 0 ? 4 : steps;
  };
  return WAYS.reduce((a, b) => (room(b) > room(a) ? b : a))[0];
}

const freshId = ({ gadgets = [], wires = [] }: Blueprint): number =>
  1 +
  Math.max(
    0,
    ...gadgets.map(({ id }) => id),
    ...wires.flatMap((wire) =>
      "to" in wire ? [wire.from, wire.to] : wire.from,
    ),
  );

/** Pose un mécanisme au plus près du doigt, avec son arrivée, et le choisit */
export function addGadget(
  plan: Blueprint,
  lattice: Lattice,
  kind: GadgetKind,
  at: Where,
): GadgetOutcome {
  const { gadgets = [] } = plan;
  if (gadgets.length >= MOST_WORKS.gadgets) {
    return { refused: "most" };
  }
  const bare: Gadget = { id: freshId(plan), kind, x: at.x, z: at.z };
  const { gadget, refused } = tryGadget(plan, lattice, bare, "start", at);
  const done = refused ?? withEnd(plan, lattice, gadget);
  return typeof done === "string"
    ? { refused: done }
    : {
        plan: { ...plan, gadgets: [...gadgets, done] },
        picked: { kind: "gadget", at: gadgets.length },
      };
}

/** Met ce bout-là ailleurs ; refusé, rien ne bouge */
export function moveGadget(
  plan: Blueprint,
  lattice: Lattice,
  rank: number,
  tip: Tip,
  at: Where,
): GadgetOutcome {
  const { gadgets = [] } = plan;
  const { gadget, refused } = tryGadget(
    ...([plan, lattice, gadgets[rank]!, tip, at] as const),
  );
  return refused
    ? { refused }
    : {
        plan: withGadget(plan, rank, gadget),
        picked: { kind: "gadget", at: rank },
      };
}

/** Le même, changé */
export const withGadget = (
  plan: Blueprint,
  rank: number,
  gadget: Gadget,
): Blueprint => ({
  ...plan,
  gadgets: plan.gadgets?.map((one, k) => (k === rank ? gadget : one)),
});

/** L'enlève, avec ses fils */
export const removeGadget = (plan: Blueprint, rank: number): Blueprint =>
  swept({ ...plan, gadgets: plan.gadgets?.filter((_, k) => k !== rank) });

/** Un quart de tour : par où l'on sort de ce bout d'un téléporteur */
export function turnGadget(plan: Blueprint, rank: number, tip: Tip): Blueprint {
  const gadget = plan.gadgets![rank]!;
  const { end, to = "n" } = gadget;
  return withGadget(
    plan,
    rank,
    tip === "end" && end
      ? { ...gadget, end: { ...end, to: NEXT[end.to ?? "n"] } }
      : { ...gadget, to: NEXT[to] },
  );
}

/** Ce qui cloche avec ce mécanisme, là où il est ; nul si tout va bien */
export function troubleOf(
  plan: Blueprint,
  lattice: Lattice,
  gadget: Gadget,
): Trouble | null {
  const { kind, end, to = "n" } = gadget;
  if (isHung(kind)) {
    const { blocks } = solidOf(plan, lattice);
    return hangsIn(blocks, lattice, kind)({ ...gadget, to }) ? null : "wall";
  }
  if (isLeaf(kind)) {
    return isPassage(lattice, gadget) ? null : "doorway";
  }
  const free = standing(plan, lattice);
  const sound = (at: Place) =>
    kind === "platform" ? berths(lattice, at) : free(whereOf(at));
  return !sound(gadget)
    ? "floor"
    : isSent(kind) && (!end || !sound(end))
      ? "end"
      : hindrance(plan, lattice, gadget);
}
