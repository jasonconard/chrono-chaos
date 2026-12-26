import { BODY, surfaceAt } from "../sim/collide";
import { along, flightTo } from "../sim/leaps";
import { nearby } from "../sim/nearby";
import type { Block } from "../sim/room";
import type { Point } from "../sim/works";
import { DECK, HALF } from "./blueprint";

/** Où l'on en est tous les dixièmes de mètre, et si quelque chose gêne */
const STEP = 0.1;
/** Au départ et à l'arrivée, un vol ne gêne pas encore (m) */
const ENDS = 0.4;
/** Ce qu'il faut de libre au-dessus d'une plateforme (m) */
const HEADROOM = 1.8;
/** Un frôlement ne compte pas (m) */
const TINY = 0.02;
/** De combien le terrain peut dépasser sous une plateforme : elle est posée en pente (m) */
const SOIL = 0.4;

const apart = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Le vol d'un tremplin, point par point, d'un bout à l'autre */
export function arcOf(
  from: Point,
  to: Point,
  gravity?: number,
): readonly Point[] {
  const flight = flightTo(from, to, gravity);
  const speed = Math.hypot(flight.vx, flight.vy, flight.vz);
  const count = Math.max(2, Math.ceil((flight.time * speed) / STEP));
  return Array.from({ length: count + 1 }, (_, k) =>
    along(from, flight, (flight.time * k) / count),
  );
}

/** Ce vol ne touche rien : un corps debout y passe d'un bout à l'autre */
export function flightClear(
  blocks: readonly Block[],
  from: Point,
  to: Point,
  gravity?: number,
): boolean {
  return arcOf(from, to, gravity).every((at) => {
    if (apart(at, from) < ENDS || apart(at, to) < ENDS) {
      return true;
    }
    return nearby(blocks, at.x, at.z).every((block) => {
      const { min, max } = block;
      const x = Math.min(max[0], Math.max(min[0], at.x));
      const z = Math.min(max[2], Math.max(min[2], at.z));
      return (
        Math.hypot(at.x - x, at.z - z) >= BODY.radius ||
        min[1] >= at.y + BODY.height - TINY ||
        surfaceAt(block, x, z) <= at.y + TINY
      );
    });
  });
}

/** Le haut d'un bloc sous ce carré : au plus haut de ses coins et de son milieu (m) */
function topIn(block: Block, { x, z }: Point, half: number): number {
  const { min, max, rise, corners } = block;
  if (!rise && !corners) {
    return max[1];
  }
  const tops = [-half, 0, half].flatMap((dx) =>
    [-half, 0, half].map((dz) =>
      surfaceAt(
        block,
        Math.min(max[0], Math.max(min[0], x + dx)),
        Math.min(max[2], Math.max(min[2], z + dz)),
      ),
    ),
  );
  return Math.max(...tops);
}

/** Une plateforme passe d'ici à là, avec quelqu'un debout dessus ; `y` : son dessous */
export function rideClear(
  blocks: readonly Block[],
  from: Point,
  to: Point,
): boolean {
  // (elle longe les murs, qui débordent de leur ligne)
  const half = DECK.wide / 2 - HALF - TINY;
  const count = Math.max(1, Math.ceil(apart(from, to) / STEP));
  return Array.from({ length: count + 1 }, (_, k) => k / count).every((t) => {
    const at = {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      z: from.z + (to.z - from.z) * t,
    };
    return nearby(blocks, at.x, at.z).every((block) => {
      const { min, max, soil } = block;
      return (
        min[0] >= at.x + half ||
        max[0] <= at.x - half ||
        min[2] >= at.z + half ||
        max[2] <= at.z - half ||
        min[1] >= at.y + DECK.thick + HEADROOM - TINY ||
        topIn(block, at, half) <= at.y + (soil ? SOIL : TINY)
      );
    });
  });
}
