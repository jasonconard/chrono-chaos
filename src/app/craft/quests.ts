import { type DrillPlan, type Place as Point, inSight } from "../sim/drill";
import type { Spot } from "../sim/room";
import { type Blueprint, type QuestKind, STOREY } from "./blueprint";
import { breaks } from "./breakables";
import { shiftOf } from "./build-room";
import type { Lattice } from "./lattice";
import { solidOf } from "./points";

/** Combien d'anneaux ou de cartons il faut, et le plus qu'on en pose */
export const BOUNDS = {
  race: { least: 2, most: 30 },
  range: { least: 6, most: 24 },
} as const;
/** Combien d'objets à casser il faut */
export const FRAGILE = 3;
/** Les temps du casse-tout (s), et celui d'office ; le stand de tir dure une minute */
export const SMASH_TIMES = [60, 90, 120, 180, 300] as const;
export const SMASH_TIME = 90;
export const RANGE_TIME = 60;
/** Combien de temps un carton reste debout, au début puis à la fin (s) */
const STAY = [3, 1.8] as const;

/** Des anneaux ou des cartons se posent pour ce défi */
export const isMarked = (kind: QuestKind): kind is keyof typeof BOUNDS =>
  Object.hasOwn(BOUNDS, kind);

/** Change le défi de la carte ; les marques de l'ancien s'en vont avec lui */
export function withQuest(plan: Blueprint, kind: QuestKind | null): Blueprint {
  if ((plan.quest?.kind ?? null) === kind) {
    return plan;
  }
  const bare: { -readonly [K in keyof Blueprint]: Blueprint[K] } = { ...plan };
  delete bare.quest;
  delete bare.marks;
  return kind ? { ...bare, quest: { kind } } : bare;
}

/** Le milieu de tous ces points, vu de là : vers où se tourner */
function towards(from: Point, points: readonly Point[]): number | null {
  let [dx, dz] = [0, 0];
  for (const { x, z } of points) {
    const far = Math.hypot(x - from.x, z - from.z) || 1;
    dx += (x - from.x) / far;
    dz += (z - from.z) / far;
  }
  return Math.hypot(dx, dz) < 1e-3 ? null : Math.atan2(-dx, -dz);
}

/** Les marques de la carte, à leur place dans l'arène */
function pointsOf(plan: Blueprint, lattice: Lattice): readonly Point[] {
  const [dx, dz] = shiftOf(lattice);
  return (plan.marks ?? []).map(({ x, z, level = 0 }) => ({
    ...{ x: x + dx, z: z + dz },
    y: level * STOREY + (lattice.stepAt(level, x, z) ?? 0),
  }));
}

/**
 * L'épreuve que joue la carte, depuis son premier départ ; nulle sans défi, et pour la
 * survie, qui se joue avec les règles de la horde
 */
export function drillOf(
  plan: Blueprint,
  lattice: Lattice,
  spawn: Spot,
): DrillPlan | null {
  const kind = plan.quest?.kind;
  const points = pointsOf(plan, lattice);
  switch (kind) {
    case "race": {
      const yaw = towards(spawn, points.slice(0, 1)) ?? spawn.yaw;
      return { kind, start: { ...spawn, yaw }, rings: points };
    }
    case "range": {
      const yaw = towards(spawn, points) ?? spawn.yaw;
      return { kind, start: { ...spawn, yaw }, spots: points, stay: STAY };
    }
    case "smash":
      return {
        ...{ kind, start: spawn, extras: [] },
        min: [-Infinity, -Infinity, -Infinity],
        max: [Infinity, Infinity, Infinity],
      };
    default:
      return null;
  }
}

/** Ce que la carte a de cassable */
export const fragileIn = ({ things = [] }: Blueprint): number =>
  things.filter(breaks).length;

/** Ce qui empêche de tenter ce défi ; nul s'il est prêt, ou s'il n'y en a pas */
export function lackIn(plan: Blueprint): "marks" | "props" | null {
  const { quest, marks = [] } = plan;
  if (!quest || quest.kind === "siege") {
    return null;
  }
  return isMarked(quest.kind)
    ? marks.length < BOUNDS[quest.kind].least
      ? "marks"
      : null
    : fragileIn(plan) < FRAGILE
      ? "props"
      : null;
}

/** Elle a un défi, et on peut le tenter */
export const hasQuest = (plan: Blueprint): boolean =>
  !!plan.quest && plan.spawns.length > 0 && !lackIn(plan);

/** Les cartons qu'on ne voit pas du premier départ, ou trop loin : leur rang */
export function unseenIn(plan: Blueprint, lattice: Lattice): readonly number[] {
  const [first] = plan.spawns;
  if (plan.quest?.kind !== "range" || !first) {
    return [];
  }
  const { blocks } = solidOf(plan, lattice);
  const [from] = pointsOf({ ...plan, marks: [first] }, lattice);
  return pointsOf(plan, lattice).flatMap((spot, at) =>
    inSight(from!, spot, blocks) ? [] : at,
  );
}
