import { doorAt } from "../sim/doors";
import { leafAt } from "../sim/movers";
import { buttonAt } from "../sim/switches";
import { manning, turretNear } from "../sim/turret";
import type { World } from "../sim/world";
import type { HudState } from "./hud-state";

/** Ce que ferait le bouton d'action, ici et maintenant, dans l'ordre de `act` (world.ts) */
export function useHint(world: World): HudState["door"] {
  const { doors, me, works } = world;
  if (manning(world, me)) {
    return "Quitter";
  }
  if (!me.alive) {
    return null;
  }
  const door = doorAt(doors, me.body);
  if (door >= 0) {
    return doors[door]!.open ? "Fermer" : "Ouvrir";
  }
  if (buttonAt(world, me) >= 0) {
    return "Appuyer";
  }
  const leaf = leafAt(world, me);
  if (leaf >= 0) {
    return works!.movers[leaf]!.want ? "Fermer" : "Ouvrir";
  }
  return turretNear(world, me) ? "Tourelle" : null;
}
