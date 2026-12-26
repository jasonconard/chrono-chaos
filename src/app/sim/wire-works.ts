import type { Fighter } from "./fighter";
import { guide, setLeaf } from "./movers";
import { setSwitch } from "./switches";
import type { Point } from "./works";
import type { World, WorldEvent } from "./world";

/** D'où un invité peut se servir d'un mécanisme, retard compris (m) */
const REACH = 3.5;

const isRank = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

const near = ({ body }: Fighter, { x, y, z }: Point): boolean =>
  Math.hypot(body.x - x, body.y - y, body.z - z) < REACH;

/**
 * Ce qu'un invité annonce : un bouton, une porte sans fil, un téléporteur ou un tremplin.
 * Rend ce qu'il faut lui redire quand l'hôte n'est pas d'accord.
 */
export function claimWork(
  world: World,
  by: Fighter,
  [type, at, value]: readonly unknown[],
  emit: (event: WorldEvent) => void,
): WorldEvent | null {
  const { works } = world;
  if (!works || !isRank(at)) {
    return null;
  }
  const { portals, springs } = works.spec;
  if (type === "switch") {
    const one = works.switches[at];
    if (!one || one.spot.kind !== "button") {
      return null;
    }
    const on = value === true;
    const good = by.alive && near(by, one.spot);
    return good && setSwitch(world, at, on, by, emit)
      ? null
      : { type, by, at, on: one.on };
  }
  if (type === "leaf") {
    const mover = works.movers[at];
    if (!mover?.spot.along || mover.spot.by.length > 0) {
      return null;
    }
    const { min, max } = mover.spot;
    const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    if (by.alive && near(by, { x, y: min[1], z })) {
      setLeaf(world, at, value === 1, emit);
    }
    return { type: "move", at, goal: mover.goal };
  }
  if (type === "warp" && (value === 0 || value === 1)) {
    const portal = portals[at];
    if (portal && by.alive) {
      emit({ type, who: by, at, from: value });
    }
  }
  if (type === "fling" && springs[at] && by.alive) {
    emit({ type, who: by, at });
  }
  return null;
}

/** Applique ce que l'hôte raconte d'un mécanisme, et le rend pour l'image et le son */
export function applyWork(
  world: World,
  [type, a, b, c]: readonly unknown[],
): WorldEvent | null {
  const { works, fighters } = world;
  if (!works || !isRank(a)) {
    return null;
  }
  if (type === "move") {
    const good = works.movers[a] && (b === 0 || b === 1);
    if (!good || typeof c !== "number") {
      return null;
    }
    guide(world, a, b, Math.min(1, Math.max(0, c)));
    return { type, at: a, goal: b };
  }
  const who = fighters[a];
  if (!who || !isRank(b)) {
    return null;
  }
  if (type === "switch") {
    const one = works.switches[b];
    const on = c === 1;
    if (!one || one.on === on) {
      return null;
    }
    one.on = on;
    return { type, by: who, at: b, on };
  }
  if (type === "warp" && works.spec.portals[b] && (c === 0 || c === 1)) {
    return { type, who, at: b, from: c };
  }
  return type === "fling" && works.spec.springs[b]
    ? { type, who, at: b }
    : null;
}
