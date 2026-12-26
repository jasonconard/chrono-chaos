import type { Fighter } from "../sim/fighter";
import type { TrapSpot } from "../sim/trap";
import type { World } from "../sim/world";

/** Ce qui l'a écrasé : une carte peut avoir les deux, chacun à sa place */
export function crushedBy(
  { trap, chandelier }: Pick<World, "trap" | "chandelier">,
  { body: { x, z } }: Fighter,
): "le plafond" | "le lustre" {
  if (trap && chandelier) {
    const { min, max } = trap.spot;
    const inside = x > min[0] && x < max[0] && z > min[2] && z < max[2];
    return inside ? "le plafond" : "le lustre";
  }
  return trap ? "le plafond" : "le lustre";
}

/** Pour celui qui est pris dedans ; seule la villa a une cheminée */
export const trapAlert = ({ out }: TrapSpot): string =>
  `Un piège ! Tirez sur la poulie${out ? ", ou fuyez par la cheminée" : ""}`;

/** Pour les autres ; dans la villa, c'est un fusil au mur qui le déclenche */
export const springNews = ({ out }: TrapSpot, name: string): string =>
  out
    ? `${name} a déclenché le piège du fusil`
    : `${name} a fait descendre le plafond`;
