import { momentOf } from "./escort";
import { gloom } from "./thunder";
import type { World } from "./world";

/**
 * La tempête de sable d'une carte. Tout vient du temps de la partie, que l'hôte
 * envoie déjà : elle est la même pour tous, sans un message de plus.
 */
export const STORM = {
  /** La première, puis le temps d'une à l'autre (s) */
  first: 40,
  period: 75,
  /** Annoncée d'avance, puis sa durée, et le temps de se lever ou de retomber (s) */
  warn: 3,
  last: 12,
  rise: 1.5,
  /** Au plus fort, on ne voit pas plus loin (m) */
  sight: 12,
  /** Encore et encore (twists.ts) : la première, puis d'une à l'autre (s) */
  eager: { first: 15, period: 32 },
} as const;

export interface Storm {
  /** Annoncée, pas encore là */
  readonly near: boolean;
  /** De 0 à 1 */
  readonly force: number;
}

/** Où elle en est après `played` secondes de partie */
export function stormAt(
  played: number,
  { first, period }: { first: number; period: number } = STORM,
): Storm {
  const { warn, last, rise } = STORM;
  const since = played - first;
  // (depuis le début de la dernière ; négatif juste avant la suivante)
  const t = since < 0 ? since : ((since + warn) % period) - warn;
  if (t < 0) {
    return { near: t >= -warn, force: 0 };
  }
  return {
    near: false,
    force: Math.max(0, Math.min(1, t / rise, (last - t) / rise)),
  };
}

type Sky = Pick<World, "room" | "match"> &
  Partial<Pick<World, "twists" | "escort">>;

const CALM: Storm = { near: false, force: 0 };

/** Celle de cette partie ; jamais à l'entraînement ni dans les autres cartes */
export const stormOf = (world: Sky): Storm =>
  world.room.storms && world.match
    ? stormAt(momentOf(world), world.twists?.stormy ? STORM.eager : STORM)
    : CALM;

/** Jusqu'où l'on voit (m) ; infini : aussi loin que d'habitude */
export function sightIn(world: Sky): number {
  const { force } = stormOf(world);
  return force > 0 ? STORM.sight / force : gloom(world);
}
