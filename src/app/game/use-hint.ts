import { doorAt } from "../sim/doors";
import { leafAt } from "../sim/movers";
import { buttonAt } from "../sim/switches";
import { canWatch, seated } from "../sim/screens";
import { preyOf } from "../sim/stealth";
import { turretNear } from "../sim/turret";
import { wardAt } from "../sim/wards";
import type { World } from "../sim/world";
import type { HudState } from "./hud-state";

/** Ce que ferait le bouton d'action, ici et maintenant, dans l'ordre de `act` (world.ts) */
export function useHint(world: World): HudState["door"] {
  const { doors, me, works } = world;
  if (seated(world, me)) {
    return "Quitter";
  }
  if (!me.alive) {
    return null;
  }
  if (preyOf(world)) {
    return "Assommer";
  }
  const door = doorAt(doors, me.body);
  if (door >= 0) {
    return doors[door]!.open ? "Fermer" : "Ouvrir";
  }
  if (wardAt(world, me) >= 0) {
    return "Talisman";
  }
  if (buttonAt(world, me) >= 0) {
    return "Appuyer";
  }
  const leaf = leafAt(world, me);
  if (leaf >= 0) {
    return works!.movers[leaf]!.want ? "Fermer" : "Ouvrir";
  }
  if (turretNear(world, me)) {
    return "Tourelle";
  }
  return canWatch(world, me) ? "Caméras" : null;
}
