import type { Blueprint, Era } from "../blueprint";
import { inspect } from "../check";
import { EXTENTS, SHAPES, invent } from "../invent";
import { FULL } from "../model";
import { LONGEST_MAP_NAME, readBlueprint } from "../read";
import { weightOf } from "./weight";

const saved = (plan: Blueprint): unknown => JSON.parse(JSON.stringify(plan));

/**
 * Chaque forme à cette taille : prête à jouer, et prête à être partagée. Peu de graines :
 * tools/craft-invent.mjs en tire des centaines.
 */
export function expectReady(
  extent: (typeof EXTENTS)[number],
  seeds: readonly number[],
  soil: Era = "town",
): void {
  it.each(SHAPES)(
    `est prête à jouer dans tous les modes : %s de ${extent} m, sol ${soil}`,
    (shape) => {
      for (const seed of seeds) {
        const plan = invent({ shape, extent, soil }, seed);
        const { faults, modes } = inspect(plan);
        expect(faults).toEqual([]);
        expect(modes).toHaveLength(11);
        const { w, d } = plan.ground!;
        expect(Math.max(w, d)).toBe(extent);
        expect(plan.name.length).toBeLessThanOrEqual(LONGEST_MAP_NAME);
        expect(weightOf(plan)).toBeLessThan(0.86 * FULL);
        // Un ami la reçoit telle quelle
        expect(readBlueprint(saved(plan))).toEqual(saved(plan));
      }
    },
    60_000,
  );
}
