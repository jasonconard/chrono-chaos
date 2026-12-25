import { momentOf } from "./escort";
import type { World } from "./world";

/**
 * L'orage au-dessus d'une carte. Comme la tempête de sable (storm.ts), tout vient du
 * temps de la partie : il est le même pour tous, sans un message de plus.
 */
export const THUNDER = {
  /** D'un éclair au suivant (s) */
  every: [20, 40],
  /** Le ciel clignote (s) */
  flash: 0.55,
  /** Un éclair sur trois coupe le courant : pour combien de temps (s) */
  cut: 3,
  out: 6,
  /** Dans le noir, on ne voit pas plus loin (m) */
  sight: 10,
} as const;

export interface Thunder {
  /** Combien d'éclairs depuis le début */
  readonly count: number;
  /** Depuis le dernier (s) ; infini avant le premier */
  readonly since: number;
  /** De 0 à 1 */
  readonly flash: number;
  /** Le courant est coupé : de 0 à 1 */
  readonly dark: number;
}

const [LEAST, MOST] = THUNDER.every;
const BEAT = (LEAST + MOST) / 2;

/** Un hasard toujours pareil, de 0 à 1 */
const luck = (k: number): number => {
  const n = Math.sin(k * 127.1 + 11.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Quand tombe l'éclair `k`, à partir de 1 : l'écart au rythme reste dans les bornes */
const strike = (k: number): number =>
  k * BEAT + ((luck(k) - 0.5) * (MOST - LEAST)) / 2;

/** Où il en est après `played` secondes de partie */
export function thunderAt(played: number): Thunder {
  let count = Math.max(0, Math.floor(played / BEAT) + 1);
  while (count > 0 && strike(count) > played) {
    count--;
  }
  if (count === 0) {
    return CALM;
  }
  const since = played - strike(count);
  // (deux coups rapprochés, le second plus faible)
  const again = since > 0.2 ? 0.7 : 1;
  const beat = since > 0.2 ? since - 0.2 : since;
  const flash =
    since < THUNDER.flash ? again * Math.max(0, 1 - beat / 0.35) : 0;
  const cut = count % THUNDER.cut === 2 && since < THUNDER.out;
  const dark = cut ? Math.min(1, since / 0.15) : 0;
  return { count, since, flash, dark };
}

type Sky = Pick<World, "room" | "match"> & Partial<Pick<World, "escort">>;

const CALM: Thunder = { count: 0, since: Infinity, flash: 0, dark: 0 };

/** Celui de cette partie ; jamais à l'entraînement ni dans les autres cartes */
export const thunderOf = (world: Sky) =>
  world.room.thunder && world.match ? thunderAt(momentOf(world)) : CALM;

/** Dans le noir, jusqu'où l'on voit (m) ; un éclair montre tout */
export function gloom(world: Sky): number {
  const { dark, flash } = thunderOf(world);
  return dark > 0.5 && flash < 0.3 ? THUNDER.sight : Infinity;
}
