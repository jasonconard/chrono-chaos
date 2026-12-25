import { heistDuty, wanted } from "./bot-heist";
import { type Duty, post } from "./duty";
import { escortDuty } from "./bot-escort";
import type { Escort } from "./escort";
import { reignDuty } from "./bot-colossus";
import type { Reign } from "./colossus";
import type { Fighter } from "./fighter";
import type { Bag } from "./heist";
import type { Nav } from "./nav";
import { Area, Sand, inside } from "./quests";
import type { Rng } from "./rng";
import { allied } from "./score";

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

interface Field {
  readonly fighters: readonly Fighter[];
  readonly nav: Nav;
  readonly sand?: Sand | null;
  readonly areas?: readonly Area[];
  readonly bags?: readonly Bag[];
  readonly reign?: Reign | null;
  readonly escort?: Escort | null;
}

const flat = ({ body }: Fighter, { x, z }: Place) =>
  Math.hypot(body.x - x, body.z - z);

/** Sa mission du moment, dans les modes où chacun a un rôle */
export const dutyOf = (bot: Fighter, field: Field): Duty | null =>
  field.bags?.length
    ? heistDuty(bot, field)
    : field.reign
      ? reignDuty(bot, field.fighters)
      : field.escort
        ? escortDuty(bot, field.escort, field.fighters)
        : null;

/** Celui qu'il vise d'abord : combien il compte dans son choix (1 : comme un autre) */
export const lureOf = (other: Fighter, field: Field): number =>
  field.sand?.holder === other || wanted(other, field)
    ? 0.4
    : other.vip
      ? 0.6
      : 1;

/** Où l'appelle le mode de jeu ; nul : il fait ce qu'il veut */
export function callOf(bot: Fighter, field: Field, rng: Rng): Place | null {
  const { sand, areas = [] } = field;
  const duty = dutyOf(bot, field);
  if (duty) {
    return post(duty, rng);
  }
  if (sand) {
    return sand.holder === bot ? hideaway(bot, field, rng) : { ...sand };
  }
  // (la plus proche à prendre, sans que tout le camp y coure ; sinon il en garde une)
  let best: Area | null = null;
  let least = Infinity;
  for (const area of areas) {
    const mates = field.fighters.filter(
      (f) => f !== bot && allied(f, bot) && inside(f, area),
    ).length;
    const cost =
      (flat(bot, area) + 6) * (0.6 + rng() * 0.8) * (1 + mates) +
      (area.owner === bot.camp ? 40 : 0);
    if (cost < least) {
      least = cost;
      best = area;
    }
  }
  if (!best) {
    return null;
  }
  const { x, y, z } = best;
  const [dx, dz] = [rng() - 0.5, rng() - 0.5];
  return { x: x + dx * 2.6, y, z: z + dz * 2.6 };
}

/** Dans une zone à prendre, il y reste */
export const busyHolding = (bot: Fighter, { areas = [] }: Field): boolean =>
  areas.some((area) => area.owner !== bot.camp && inside(bot, area));

/** Loin de tous les autres : de quoi garder le sablier au chaud */
function hideaway(bot: Fighter, { fighters, nav }: Field, rng: Rng): Place {
  let best = { x: bot.body.x, y: bot.body.y, z: bot.body.z };
  let most = -1;
  for (let i = 0; i < 6; i++) {
    const cell = nav.anywhere(rng);
    const place = { x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) };
    const near = Math.min(
      ...fighters
        .filter((f) => f !== bot && f.alive && !allied(f, bot))
        .map((f) => flat(f, place)),
    );
    if (near > most) {
      most = near;
      best = place;
    }
  }
  return best;
}

/** Le sain, ou le vivant, le plus proche d'un contaminé ou d'un zombie, à son étage de préférence */
export function preyOf(
  bot: Fighter,
  fighters: readonly Fighter[],
): Fighter | null {
  let prey: Fighter | null = null;
  let least = Infinity;
  for (const other of fighters) {
    const kin = other === bot || other.sick || allied(bot, other);
    if (kin || !other.alive) {
      continue;
    }
    const gap = flat(bot, other.body) + Math.abs(other.body.y - bot.body.y) * 4;
    if (gap < least) {
      least = gap;
      prey = other;
    }
  }
  return prey;
}
