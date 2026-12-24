import { type Duty, duty } from "./duty";
import type { Fighter } from "./fighter";

/** Il se bat dès qu'il le voit à cette portée (m) */
const RANGE = 20;

/** Le Colosse marche sur le plus proche ; les autres convergent vers lui, à bonne distance */
export function reignDuty(
  bot: Fighter,
  fighters: readonly Fighter[],
): Duty | null {
  if (!bot.giant) {
    const giant = fighters.find((f) => f.giant && f.alive);
    return giant ? duty(giant.body, 5, RANGE) : null;
  }
  let prey: Fighter | null = null;
  let least = Infinity;
  for (const other of fighters) {
    if (other === bot || !other.alive) {
      continue;
    }
    const { x, y, z } = other.body;
    const gap =
      Math.hypot(x - bot.body.x, z - bot.body.z) + Math.abs(y - bot.body.y) * 4;
    if (gap < least) {
      least = gap;
      prey = other;
    }
  }
  return prey && duty(prey.body, 1.5, RANGE);
}
