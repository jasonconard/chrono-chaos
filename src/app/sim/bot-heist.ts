import type { Fighter } from "./fighter";
import type { Bag } from "./heist";
import type { Rng } from "./rng";

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Ce que le mode demande à un bot, tout de suite */
export interface Duty extends Place {
  /** Il se poste au hasard autour de là, jusqu'à cette distance (m) */
  readonly around: number;
  /** Il ne s'arrête pour se battre que si l'autre est plus près que cela (m) */
  readonly nerve: number;
  /** Il y court, sans détour ni soins */
  readonly rush: boolean;
}

interface Field {
  readonly fighters: readonly Fighter[];
  readonly bags?: readonly Bag[];
}

const flat = (a: Pick<Place, "x" | "z">, b: Pick<Place, "x" | "z">) =>
  Math.hypot(a.x - b.x, a.z - b.z);

const duty = (
  { x, y, z }: Place,
  around: number,
  nerve: number,
  rush = false,
): Duty => ({ x, y, z, around, nerve, rush });

/** Sur trois d'un camp, un défenseur ; à deux, tout le monde attaque */
const guards = (count: number): number => Math.floor(count / 3);

/** Le rôle de chacun au magot ; il change dès qu'un sac bouge */
export function heistDuty(bot: Fighter, field: Field): Duty | null {
  const { bags = [], fighters } = field;
  const own = bags.find(({ camp }) => camp === bot.camp);
  const loot = bags.find(({ camp }) => camp !== bot.camp);
  if (!own || !loot) {
    return null;
  }
  const { holder } = loot;
  if (holder === bot) {
    // (le nôtre est dehors : il attend tout près, sans rester planté)
    return duty(own.home, own.out ? 4 : 0, own.out ? 9 : 3, true);
  }
  const mates = fighters.filter(
    ({ camp, brain, alive }) => camp === bot.camp && brain && alive,
  );
  const rank = mates.indexOf(bot);
  if (own.out) {
    return recover(bot, own, loot, mates, rank);
  }
  const team = fighters.filter(({ camp }) => camp === bot.camp).length;
  if (rank >= mates.length - guards(team)) {
    return duty(own.home, 6, 22);
  }
  if (holder) {
    // (il ouvre la route, un peu devant le porteur)
    const gap = flat(own.home, holder.body) || 1;
    const k = Math.min(1, 4 / gap);
    const { x, y, z } = holder.body;
    const ahead = (from: number, to: number) => from + (to - from) * k;
    const front = { x: ahead(x, own.home.x), y, z: ahead(z, own.home.z) };
    return duty(front, 2.5, 14);
  }
  return duty(loot, 0, 9);
}

/** Le nôtre est dehors : le reprendre passe avant tout */
function recover(
  bot: Fighter,
  own: Bag,
  loot: Bag,
  mates: readonly Fighter[],
  rank: number,
): Duty {
  const { holder } = own;
  if (!holder) {
    // Par terre : les deux plus proches y courent, les autres continuent
    const nearer = mates.filter(
      (mate) => flat(mate.body, own) < flat(bot.body, own),
    ).length;
    return nearer < 2 ? duty(own, 0, 4, true) : duty(loot, 0, 9);
  }
  // Volé : les uns aux trousses du voleur, les autres l'attendent chez lui
  const waits = rank % 2 === 1 && loot.holder === null;
  return waits ? duty(loot.home, 3, 12) : duty(holder.body, 0, 10, true);
}

/** Il se bat d'abord contre celui-là */
export const wanted = (other: Fighter, { bags = [] }: Field): boolean =>
  bags.some(({ holder }) => holder === other);

/** Un endroit de son poste, au hasard */
export function post({ x, y, z, around }: Duty, rng: Rng): Place {
  const turn = rng() * Math.PI * 2;
  const far = Math.sqrt(rng()) * around;
  return { x: x + Math.cos(turn) * far, y, z: z + Math.sin(turn) * far };
}
