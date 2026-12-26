import { BODY, surfaceAt } from "../sim/collide";
import type { KitKind } from "../sim/kits";
import { nearby } from "../sim/nearby";
import type { Block, Room } from "../sim/room";
import {
  type Blueprint,
  type Choice,
  POINTS,
  type Place,
  type PointKind,
  STOREY,
  type Where,
} from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { levelled } from "./contents";
import { atop } from "./earth";
import { isFurniture } from "./gadget-kinds";
import type { Lattice } from "./lattice";
import { stands } from "./stairs";
import { surprisesOf } from "./surprises";

/** Ce qu'on choisit dans la bande des points de jeu, prêt à poser */
export type PointChoice =
  | { readonly kind: "spawn" | "area" | "base" | "gate" | "mark" }
  | { readonly kind: "arm"; readonly slot: 2 | 3 | 4 | 5 }
  | { readonly kind: "kit"; readonly gives: KitKind };

/** `outside` : pas de sol, ou un escalier ; `taken` : pas de place, ou trop près du même */
export type PointRefusal = "outside" | "taken" | "most";
export type PointOutcome =
  | { readonly plan: Blueprint; readonly picked: Choice }
  | { readonly refused: PointRefusal };

/** Les points se posent au quart de case (m) */
const STEP = 0.25;
/** Dans un meuble, on cherche une place jusque-là (m) */
const REACH = 1;
/** Entre deux points de la même sorte (m) */
const APART = 0.5;

/** Ce qui arrête un corps ne dépend que de ceci : on ne le recalcule pas à chaque geste */
const SOLID = [
  ...(["ground", "edges", "houses", "flights", "things"] as const),
  ...(["mounds", "ramps", "soft", "pools", "fences"] as const),
] as const;
type Solid = Pick<Room, "blocks" | "gravity">;
interface Known {
  readonly plan: Blueprint;
  readonly docks: string;
  readonly solid: Solid;
  /** Les mêmes blocs, avec les bureaux et le pied de la tourelle */
  readonly stocked: Map<string, Solid>;
}
const solids = new WeakMap<Blueprint["halls"], readonly Known[]>();
/** La carte, et ce qu'on essaie dessus : on en garde quelques-unes à la fois */
const KEPT = 3;

/** Des mécanismes, seules les plateformes changent les murs : elles ouvrent les rebords */
const docksOf = ({ gadgets = [] }: Blueprint): string =>
  JSON.stringify(
    gadgets.flatMap(({ kind, x, z, level = 0, end }) =>
      kind === "platform" && end
        ? [x, z, level, end.x, end.z, end.level ?? 0]
        : [],
    ),
  );

/** Les blocs de cette carte, et ce qui y retombe */
export function solidOf(plan: Blueprint, lattice: Lattice): Solid {
  const { solid, stocked } = knownOf(plan, lattice);
  const furniture = plan.gadgets?.filter(isFurniture) ?? [];
  if (furniture.length === 0) {
    return solid;
  }
  const key = JSON.stringify(
    furniture.map(({ kind, x, z, level, to }) => [kind, x, z, level, to]),
  );
  let full = stocked.get(key);
  if (!full) {
    const shift = shiftOf(lattice);
    const { feet } = surprisesOf(
      ...([{ ...plan, gadgets: furniture }, lattice, shift, []] as const),
    );
    full = { ...solid, blocks: [...solid.blocks, ...feet] };
    if (stocked.size >= KEPT) {
      stocked.delete(stocked.keys().next().value!);
    }
    stocked.set(key, full);
  }
  return full;
}

/** Sans ses bureaux ni sa tourelle, une carte change bien moins souvent */
function knownOf(plan: Blueprint, lattice: Lattice): Known {
  const all = solids.get(plan.halls) ?? [];
  const docks = docksOf(plan);
  const known = all.find(
    (one) =>
      one.docks === docks &&
      one.plan.mood?.gravity === plan.mood?.gravity &&
      SOLID.every((part) => one.plan[part] === plan[part]),
  );
  if (known) {
    return known;
  }
  const gadgets = plan.gadgets?.filter((one) => !isFurniture(one));
  const { blocks, gravity } = buildRoom({ ...plan, gadgets }, lattice);
  const solid: Solid = { blocks, ...(gravity ? { gravity } : {}) };
  const fresh: Known = { plan, docks, solid, stocked: new Map() };
  solids.set(plan.halls, [fresh, ...all].slice(0, KEPT));
  return fresh;
}

/** Dit si un corps large de `radius` tient debout là : ni mur, ni meuble, ni plafond bas */
export const standing = (
  plan: Blueprint,
  lattice: Lattice,
  radius?: number,
): ((at: Where) => boolean) =>
  standingIn(solidOf(plan, lattice).blocks, lattice, radius);

/** Pareil, quand on a déjà les blocs de cette carte */
export function standingIn(
  blocks: readonly Block[],
  lattice: Lattice,
  radius: number = BODY.radius,
): (at: Where) => boolean {
  const [dx, dz] = shiftOf(lattice);
  return (at) => {
    if (!stands(lattice, at.level, Math.floor(at.x), Math.floor(at.z))) {
      return false;
    }
    const step = lattice.stepAt(at.level, at.x, at.z);
    if (step === null) {
      return false;
    }
    const [x, y, z] = [at.x + dx, at.level * STOREY + step, at.z + dz];
    return nearby(blocks, x, z).every((block) => {
      const { min, max } = block;
      const nx = Math.min(max[0], Math.max(min[0], x));
      const nz = Math.min(max[2], Math.max(min[2], z));
      const gap = Math.hypot(x - nx, z - nz);
      // (à côté d'une marche basse, on tient ; dedans, non)
      const free = y + (gap === 0 ? 1e-3 : BODY.stride);
      return (
        gap >= radius ||
        min[1] >= y + BODY.height ||
        surfaceAt(block, nx, nz) <= free
      );
    });
  };
}

/** Une place telle qu'elle s'enregistre : l'étage 0 ne s'écrit pas */
export const placeAt = ({ x, z, level }: Where): Place =>
  level ? { x, z, level } : { x, z };

/** Tous les points de cette sorte */
export const pointsOf = (plan: Blueprint, kind: PointKind): readonly Place[] =>
  plan[POINTS[kind].list] ?? [];

export const isPoint = (
  pick: Choice,
): pick is { readonly kind: PointKind; readonly at: number } =>
  Object.hasOwn(POINTS, pick.kind);

const quarter = (value: number) => Math.round(value / STEP) * STEP;

/** Au plus près d'ici, là où l'on tient debout, loin des `others` */
function settle(
  plan: Blueprint,
  lattice: Lattice,
  others: readonly Place[],
  finger: Where,
): Place | PointRefusal {
  const at = atop(lattice, finger);
  const { level } = at;
  const homeOf = (spot: Place) =>
    lattice.homeAt(level, Math.floor(spot.x), Math.floor(spot.z));
  if (!stands(lattice, level, Math.floor(at.x), Math.floor(at.z))) {
    return "outside";
  }
  const crowded = (spot: Place) =>
    others.some(
      (one) =>
        (one.level ?? 0) === level &&
        Math.hypot(one.x - spot.x, one.z - spot.z) < APART,
    );
  const [x, z] = [quarter(at.x), quarter(at.z)];
  if (crowded({ x, z })) {
    return "taken";
  }
  const free = standing(plan, lattice);
  const home = homeOf(at);
  const count = 2 * Math.ceil(REACH / STEP) + 1;
  const [spot] = Array.from({ length: count ** 2 }, (_, k) => ({
    x: x - REACH + (k % count) * STEP,
    z: z - REACH + Math.floor(k / count) * STEP,
  }))
    .map((one) => ({ ...one, far: Math.hypot(one.x - at.x, one.z - at.z) }))
    .filter(({ far }) => far <= REACH)
    .sort((a, b) => a.far - b.far)
    .filter(
      (one) => homeOf(one) === home && !crowded(one) && free({ ...one, level }),
    );
  return spot ? placeAt({ x: spot.x, z: spot.z, level }) : "taken";
}

/** La première lettre, ou le premier camp, que personne n'a */
const vacant = <T extends number>(all: readonly T[], used: readonly T[]): T =>
  all.find((one) => !used.includes(one))!;

/** Pose un point de jeu, et le choisit */
export function addPoint(
  plan: Blueprint,
  lattice: Lattice,
  choice: PointChoice,
  at: Where,
): PointOutcome {
  const { kind } = choice;
  const list = pointsOf(plan, kind);
  if (list.length >= POINTS[kind].most) {
    return { refused: "most" };
  }
  const place = settle(plan, lattice, list, at);
  return typeof place === "string"
    ? { refused: place }
    : {
        plan: withPoint(plan, choice, place),
        picked: { kind, at: list.length },
      };
}

/** Ajoute ce point là où l'on dit, sans rien vérifier */
export function withPoint(
  plan: Blueprint,
  choice: PointChoice,
  place: Place,
): Blueprint {
  const { areas = [], bases = [], kits = [], gates = [], marks = [] } = plan;
  switch (choice.kind) {
    case "spawn":
      return { ...plan, spawns: [...plan.spawns, place] };
    case "gate":
      return { ...plan, gates: [...gates, place] };
    case "mark":
      return { ...plan, marks: [...marks, place] };
    case "arm": {
      const { slot } = choice;
      return { ...plan, arms: [...plan.arms, { ...place, slot }] };
    }
    case "kit": {
      const { gives } = choice;
      return { ...plan, kits: [...kits, { ...place, gives }] };
    }
    case "area": {
      const used = areas.map(({ rank }) => rank);
      const rank = vacant([0, 1, 2] as const, used);
      return { ...plan, areas: [...areas, { ...place, rank }] };
    }
    case "base": {
      const used = bases.map(({ camp }) => camp);
      const camp = vacant([0, 1] as const, used);
      return { ...plan, bases: [...bases, { ...place, camp }] };
    }
  }
}

/** Le met ailleurs ; il garde sa lettre, son arme ou son soin */
export function movePoint(
  plan: Blueprint,
  lattice: Lattice,
  pick: Choice,
  at: Where,
): PointOutcome {
  if (!isPoint(pick)) {
    return { plan, picked: pick };
  }
  const list = pointsOf(plan, pick.kind);
  const place = settle(
    plan,
    lattice,
    list.filter((_, k) => k !== pick.at),
    at,
  );
  return typeof place === "string"
    ? { refused: place }
    : { plan: shifted(plan, pick, place), picked: pick };
}

/** Change la place de ce point, sans rien vérifier */
export function shifted(
  plan: Blueprint,
  { kind, at }: { readonly kind: PointKind; readonly at: number },
  { x, z, level }: Place,
): Blueprint {
  const { list } = POINTS[kind];
  return {
    ...plan,
    [list]: pointsOf(plan, kind).map((one, k) =>
      k === at ? { ...one, x, z, ...levelled(level ?? 0) } : one,
    ),
  };
}

export function removePoint(plan: Blueprint, pick: Choice): Blueprint {
  if (!isPoint(pick)) {
    return plan;
  }
  const { list } = POINTS[pick.kind];
  return plan[list]
    ? { ...plan, [list]: plan[list].filter((_, k) => k !== pick.at) }
    : plan;
}
