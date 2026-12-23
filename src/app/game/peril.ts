import { FIGHT, Fighter } from "../sim/fighter";

/** À quel point il est à bout, de 0 à 1 : la force du halo rouge et du souffle */
export function perilOf({ alive, health }: Pick<Fighter, "alive" | "health">) {
  if (!alive || health > FIGHT.low) {
    return 0;
  }
  // (par paliers : le HUD et le son ne changent pas à chaque point)
  return Math.round((0.4 + 0.6 * (1 - health / FIGHT.low)) * 10) / 10;
}
