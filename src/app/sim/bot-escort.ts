import { type Duty, duty, flat } from "./duty";
import type { Escort } from "./escort";
import type { Fighter } from "./fighter";

/** Le rôle de chacun autour du protégé */
export function escortDuty(
  bot: Fighter,
  { camp, vips, den }: Escort,
  fighters: readonly Fighter[],
): Duty | null {
  const vip = vips[camp];
  if (bot === vip) {
    // (il ne s'arrête que pour celui qui est sur lui)
    return den && duty(den, 0.6, 7);
  }
  const mates = fighters.filter(
    (f) => f.camp === bot.camp && f !== vip && f.brain && f.alive,
  );
  const rank = mates.indexOf(bot);
  if (bot.camp !== camp) {
    // Les attaquants : la moitié fonce sur lui, les autres nettoient en chemin
    return duty(vip.body, 2, rank % 2 === 0 ? 9 : 20);
  }
  // Les gardes : on lui tire dessus, ils rappliquent tous
  if (vip.hurtAge < 2) {
    return duty(vip.foe?.body ?? vip.body, 2, 24);
  }
  if (rank % 3 === 2) {
    // (un sur trois va au-devant du plus proche)
    let prey: Fighter | null = null;
    for (const f of fighters) {
      const nearer: boolean =
        !prey || flat(f.body, vip.body) < flat(prey.body, vip.body);
      prey = f.alive && f.camp !== camp && nearer ? f : prey;
    }
    if (prey && flat(prey.body, vip.body) < 26) {
      return duty(prey.body, 3, 24);
    }
  }
  return duty(den ?? vip.body, 4.5, 20);
}
