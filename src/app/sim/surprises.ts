import type { Fighter } from "./fighter";
import { snap } from "./chandelier";
import { spring } from "./trap";
import type { World, WorldEvent } from "./world";

/**
 * Ce déclencheur vient de servir : il décroche le lustre, ou lâche le plafond piégé. Un
 * bouton et une cible à chaque fois, une dalle quand elle s'enfonce. L'hôte seul en décide.
 */
export function rouse(
  { works, chandelier, trap, mirror, match }: World,
  at: number,
  by: Fighter,
  emit: (event: WorldEvent) => void,
): void {
  const { spot, on } = works!.switches[at]!;
  if (mirror || match?.over || (spot.kind === "plate" && !on)) {
    return;
  }
  const { lustre = [], trap: slab = [] } = works!.spec;
  if (chandelier?.mode === "hung" && lustre.includes(at)) {
    snap(chandelier, by);
    emit({ type: "snap", by });
  }
  if (trap?.mode === "set" && slab.includes(at)) {
    spring(trap, by);
    emit({ type: "spring", by });
  }
}
