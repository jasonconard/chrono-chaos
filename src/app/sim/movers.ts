import type { Block } from "./room";
import type { Mover, MoverSpot, Moving, Works, WorksSpec } from "./works";

/** Ce que parcourt une porte ou une plateforme, d'un bout à l'autre */
const sweepOf = ({ min, max, way }: MoverSpot): Moving["sweep"] => {
  const low = min.map((v, k) => v + Math.min(0, way[k]!));
  const high = max.map((v, k) => v + Math.max(0, way[k]!));
  return {
    min: low as unknown as Block["min"],
    max: high as unknown as Block["max"],
  };
};

const moverOf = (spot: MoverSpot): Mover => ({
  ...{ spot, k: 0, goal: 0, rest: 0 },
  block: {
    look: "plank",
    hidden: true,
    min: [...spot.min],
    max: [...spot.max],
    sweep: sweepOf(spot),
    ...(spot.kind === "gate" ? { open: true } : {}),
  },
});

/** Les mécanismes d'une partie, au repos ; chaque partie a les siens */
export const createWorks = (spec: WorksSpec | undefined): Works | null =>
  spec
    ? {
        spec,
        switches: spec.switches.map((spot) => ({ spot, on: false, left: 0 })),
        movers: spec.movers.map(moverOf),
      }
    : null;
