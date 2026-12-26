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
import { NEXT } from "./carried";
import { pendsIn } from "./ceilings";
import { arcOf, flightClear, rideClear } from "./clearance";
import { atop } from "./earth";
import {
  type HungKind,
  isFurniture,
  isHung,
  isLeaf,
  isSent,
  isUnique,
} from "./gadget-kinds";
import { type Hung, hangsIn, hung } from "./hanging";
import { Lattice } from "./lattice";
import { type Passage, isPassage, passageNear } from "./passages";
import { placeAt, solidOf, standing } from "./points";
import { stands } from "./stairs";
import { chamberAt, mountOf } from "./surprises";
import { freshId, swept } from "./wires";
import { DESK, PAD } from "./works";

/** Le mécanisme lui-même, ou son arrivée */
export type Tip = "start" | "end";

/**
 * Pourquoi il ne se pose pas là : pas de mur, pas de passage, un passage déjà fermé, pas de
 * sol, plus de place, trop de mécanismes, ni sol plat ni bord ; pas de plafond pour un
 * lustre, une pièce ouverte pour un plafond piégé, un bureau à l'étroit, un seul par carte ;
 * ou son vol ou son trajet que quelque chose gêne.
 */
export type GadgetRefusal =
  | ("wall" | "doorway" | "closed" | "outside" | "taken" | "most" | "edge")
  | ("hook" | "chamber" | "seat" | "only")
  | ("flight" | "ride");
/** Ce qui cloche une fois posé */
export type Trouble =
  | ("wall" | "doorway" | "floor" | "end" | "flight" | "ride")
  | ("hook" | "chamber" | "seat");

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
/** L'épaisseur d'un mur, à peu près (m) */
const THICK = 0.4;
/** Ce que chacune prend d'un mur, de part et d'autre d'elle, puis de bas en haut (m) */
const TAKES: Readonly<
  Record<HungKind, readonly [half: number, low: number, high: number]>
> = {
  button: [0.225, 0.9, 1.6],
  target: [0.225, 0.9, 2.5],
  ceiling: [0.225, 0.9, 2],
  camera: [0.225, 2.3, 3.1],
  computer: [DESK.wide / 2, 0, 1.4],
};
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

/** La moitié de la place qu'il prend au sol (m) */
const halfOf = (kind: GadgetKind): number =>
  kind === "platform"
    ? DECK.wide / 2
    : Object.hasOwn(PAD, kind)
      ? PAD[kind as keyof typeof PAD] / 2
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

/** Les places à la demi-case autour d'ici, dans la même salle, la plus proche d'abord */
function around(lattice: Lattice, at: Where): readonly Where[] {
  const { level } = at;
  const home = lattice.homeAt(level, ...cellOf(at));
  const [x, z] = [half(at.x), half(at.z)];
  const count = (2 * REACH) / STEP + 1;
  return Array.from({ length: count ** 2 }, (_, k) => ({
    x: x - REACH + (k % count) * STEP,
    z: z - REACH + Math.floor(k / count) * STEP,
  }))
    .map((one) => ({ ...one, far: Math.hypot(one.x - at.x, one.z - at.z) }))
    .filter(({ far }) => far <= REACH)
    .sort((a, b) => a.far - b.far)
    .map((one) => ({ x: one.x, z: one.z, level }))
    .filter((one) => lattice.homeAt(level, ...cellOf(one)) === home);
}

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
  const spot = around(lattice, at).find(
    (one) =>
      !taken.some(
        ([other, size]) =>
          levelOf(other) === level &&
          Math.abs(other.x - one.x) < size + wide &&
          Math.abs(other.z - one.z) < size + wide,
      ) && free(one),
  );
  return spot ? placeAt(spot) : "taken";
}

/** Où s'accrocherait cette pièce ; `others` : les autres mécanismes de la carte */
function onWall(
  { blocks }: ReturnType<typeof solidOf>,
  lattice: Lattice,
  kind: HungKind,
  others: readonly Gadget[],
  at: Where,
): Hung | GadgetRefusal {
  const pads = footprints(others);
  const near = (as: HungKind, suits?: (spot: Hung) => boolean) =>
    hung(blocks, lattice, as, at, suits);
  const spot = near(
    kind,
    kind === "ceiling"
      ? (one) => !!chamberAt(lattice, one)
      : kind === "computer"
        ? (one) =>
            // (du côté du mur où est le doigt : on ne le passe pas à travers)
            before(one, at) > -THICK && !pads.some((pad) => covers(one, pad))
        : undefined,
  );
  if (spot) {
    const crowded = others.some(
      (one) => isHung(one.kind) && crowds(one, one.kind, spot, kind),
    );
    return crowded ? "taken" : spot;
  }
  return kind === "ceiling" && near(kind)
    ? "chamber"
    : kind === "computer" && near("button")
      ? "seat"
      : "wall";
}

/** À combien devant ce mur est le doigt (m) */
function before({ x, z, to }: Hung, at: Where): number {
  const [, dx, dz] = WAYS.find(([side]) => side === to)!;
  return (at.x - x) * dx + (at.z - z) * dz;
}

/** Ce bureau empiète-t-il sur cette place au sol ? */
function covers({ x, z, level = 0, to }: Hung, [pad, size]: [Place, number]) {
  const [, dx, dz] = WAYS.find(([side]) => side === to)!;
  const { wide, deep } = DESK;
  const [mx, mz] = [x + (dx * deep) / 2, z + (dz * deep) / 2];
  const [a, b] = dx === 0 ? [wide / 2, deep / 2] : [deep / 2, wide / 2];
  return (
    levelOf(pad) === level &&
    Math.abs(pad.x - mx) < size + a &&
    Math.abs(pad.z - mz) < size + b
  );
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
  // (un bureau ou un pied de tourelle ne se gêne pas lui-même)
  const rest = without(plan, gadget);
  const { gadgets: others = [] } = rest;
  if (isUnique(kind) && others.some((one) => one.kind === kind)) {
    return "only";
  }
  if (isHung(kind)) {
    return onWall(solidOf(rest, lattice), lattice, kind, others, at);
  }
  if (kind === "lustre") {
    const pends = pendsIn(solidOf(rest, lattice).blocks, lattice);
    const spot = around(lattice, atop(lattice, at)).find(pends);
    return spot ? placeAt(spot) : "hook";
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
    ...([rest, lattice, at] as const),
    landing ? BODY.radius : halfOf(kind),
    landing ? [] : [...footprints(others), ...(known ? own : [])],
  );
}

/** Sans celui-là : c'est la même carte s'il n'y est pas encore */
const without = (plan: Blueprint, { id }: Gadget): Blueprint =>
  plan.gadgets?.some((one) => one.id === id)
    ? { ...plan, gadgets: plan.gadgets.filter((one) => one.id !== id) }
    : plan;

function crowds(a: Gadget, one: HungKind, b: Hung, two: HungKind): boolean {
  const [[wide, low, high], [other, from, to]] = [TAKES[one], TAKES[two]];
  return (
    a.to === b.to &&
    levelOf(a) === levelOf(b) &&
    low < to &&
    from < high &&
    Math.hypot(a.x - b.x, a.z - b.z) < wide + other
  );
}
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

/** Par où l'on passe, dans le repère de la carte (m) : un vol, un trajet, ou d'un bout à l'autre */
export function trackOf(
  plan: Blueprint,
  lattice: Lattice,
  { kind, end, ...start }: Gadget,
): readonly Point[] | null {
  if (!end) {
    return null;
  }
  const { x, z, w, d } = lattice.bounds;
  const [from, to] = [start, end].map((one) => pointOf(lattice, kind, one));
  const points =
    kind === "spring"
      ? arcOf(from!, to!, solidOf(plan, lattice).gravity)
      : [from!, to!];
  const up = kind === "platform" ? DECK.thick : 0;
  return points.map((one) => ({
    ...{ x: one.x + x + w / 2, y: one.y + up, z: one.z + z + d / 2 },
  }));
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
export function turnedOut(
  plan: Blueprint,
  lattice: Lattice,
  gadget: Gadget,
): Gadget {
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
  const done =
    refused ??
    (kind === "turret"
      ? { ...gadget, to: openWay(plan, lattice, gadget) }
      : withEnd(plan, lattice, gadget));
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

/** Un quart de tour : par où l'on sort de ce bout d'un téléporteur, où tire la tourelle */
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
  const alone = isFurniture(gadget) ? without(plan, gadget) : plan;
  if (isHung(kind)) {
    const { blocks } = solidOf(alone, lattice);
    const hangs = (as: HungKind) =>
      hangsIn(blocks, lattice, as)({ ...gadget, to });
    return !hangs(kind)
      ? kind === "computer" && hangs("button")
        ? "seat"
        : "wall"
      : kind === "ceiling" && !chamberAt(lattice, gadget)
        ? "chamber"
        : null;
  }
  if (kind === "lustre") {
    const { blocks } = solidOf(plan, lattice);
    return pendsIn(blocks, lattice)(gadget) ? null : "hook";
  }
  if (isLeaf(kind)) {
    return isPassage(lattice, gadget) ? null : "doorway";
  }
  const free = standing(alone, lattice);
  const sound = (at: Place) =>
    kind === "platform"
      ? berths(lattice, at)
      : free(whereOf(at)) &&
        // (derrière la tourelle, il faut la place d'un tireur)
        (kind !== "turret" ||
          free(whereOf({ ...at, ...mountOf(gadget).seat })));
  return !sound(gadget)
    ? "floor"
    : isSent(kind) && (!end || !sound(end))
      ? "end"
      : hindrance(plan, lattice, gadget);
}
