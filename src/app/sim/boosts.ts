import type { Fighter } from "./fighter";
import type { Nav } from "./nav";
import type { Rng } from "./rng";
import type { Room } from "./room";

/** Ce qu'un bonus donne, dans l'ordre où une même place les propose */
export const BOOST_KINDS = ["force", "speed", "ghost", "rapid"] as const;
export type BoostKind = (typeof BOOST_KINDS)[number];

export const BOOST = {
  /** Durée de l'effet (s) */
  lasts: { force: 15, speed: 15, ghost: 12, rapid: 12 },
  /** Dégâts, allure, cadence et rechargement : combien de fois plus */
  force: 2,
  speed: 1.35,
  rapid: 2,
  reload: 4,
  reach: 0.9,
  /** Avant le premier, puis avant le retour (s) */
  first: 10,
  back: 30,
  /** Invisible, un tir ou une blessure le montre un instant (s) */
  shown: 0.8,
  /** D'aussi près, un bot le devine (m) */
  felt: 4,
  /** Un bot tranquille va en chercher un aussi près (m) : à quel point (0 à 1) */
  ...{ near: 26, greed: 0.45 },
} as const;

/** Un bonus posé dans l'arène. Pris, il revient en changeant de sorte. */
export interface Boost {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  gives: BoostKind;
  /** Temps avant son retour (s) ; 0 : il est là */
  wait: number;
}

const startOf = (at: number): BoostKind =>
  // (deux places voisines ne proposent pas la même chose)
  BOOST_KINDS[(at * 2) % BOOST_KINDS.length]!;

const after = (kind: BoostKind): BoostKind =>
  BOOST_KINDS[(BOOST_KINDS.indexOf(kind) + 1) % BOOST_KINDS.length]!;

/** Sur une carte construite : à l'écart des départs, des armes et des soins */
const FAR = { spots: 2, apart: 12, least: 2.5 } as const;

/** Ni marche, ni pente, ni mur à portée de coude */
const flat = (nav: Nav, x: number, y: number, z: number): boolean =>
  SIDES.every(
    ([dx, dz]) => Math.abs(nav.heightAt(x + dx, z + dz, y) - y) < 0.05,
  );
const SIDES = [
  [0.5, 0],
  [-0.5, 0],
  [0, 0.5],
  [0, -0.5],
] as const;

/** Les places d'une carte qui n'en donne pas : là où il n'y a rien d'autre à prendre */
export function boostSpots(room: Room, nav: Nav): NonNullable<Room["boosts"]> {
  const { spawns, pickups, kits = [], areas = [], bases = [] } = room;
  const taken = [...spawns, ...pickups, ...kits, ...areas, ...bases];
  const found: { x: number; y: number; z: number }[] = [];
  const [first] = spawns;
  const path: number[] = [];
  while (first && found.length < FAR.spots) {
    const free: { cell: number; gap: number }[] = [];
    nav.eachCell((cell) => {
      const [x, y, z] = [nav.x(cell), nav.height(cell), nav.z(cell)];
      const from = (p: { x: number; y: number; z: number }) =>
        Math.hypot(p.x - x, p.z - z) + Math.abs(p.y - y);
      const gap = Math.min(...taken.map(from));
      if (
        gap > FAR.least &&
        flat(nav, x, y, z) &&
        found.every((one) => from(one) > FAR.apart)
      ) {
        free.push({ cell, gap });
      }
    });
    free.sort((a, b) => b.gap - a.gap);
    const at = free
      .slice(0, 40)
      .map(({ cell }) => ({
        ...{ x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) },
      }))
      .find((p) => nav.path(first, p, path) && nav.path(p, first, path));
    if (!at) {
      break;
    }
    found.push(at);
  }
  return found;
}

export const createBoosts = (boosts: NonNullable<Room["boosts"]>): Boost[] =>
  boosts.map(({ x, y, z }, at) => ({
    ...{ x, y, z, gives: startOf(at), wait: BOOST.first },
  }));

export const resetBoosts = (boosts: readonly Boost[]): void =>
  boosts.forEach((boost, at) => {
    Object.assign(boost, { gives: startOf(at), wait: BOOST.first });
  });

/** Son bonus du moment, ou rien */
export const boostOf = ({
  alive,
  boost,
  boosted,
}: Pick<Fighter, "alive" | "boost" | "boosted">): BoostKind | null =>
  alive && boosted > 0 ? boost : null;

export const has = (
  who: Pick<Fighter, "alive" | "boost" | "boosted">,
  kind: BoostKind,
): boolean => boostOf(who) === kind;

/** Ni la horde, ni un malade, ni le Colosse, ni le protégé */
const allowed = ({ alive, feral, sick, giant, vip }: Fighter): boolean =>
  alive && !feral && !sick && !giant && !vip;

export function reachesBoost(who: Fighter, boost: Boost): boolean {
  const { x, y, z } = who.body;
  return (
    allowed(who) &&
    boost.wait === 0 &&
    Math.abs(y - boost.y) < BOOST.reach &&
    Math.hypot(x - boost.x, z - boost.z) < BOOST.reach
  );
}

/** Le dernier pris remplace l'autre */
export function useBoost(who: Fighter, boost: Boost): BoostKind {
  const { gives } = boost;
  who.boost = gives;
  who.boosted = BOOST.lasts[gives];
  boost.wait = BOOST.back;
  boost.gives = after(gives);
  return gives;
}

/** Invisible en ce moment : ni tir ni blessure pour le montrer */
export const hidden = (
  who: Pick<Fighter, "alive" | "boost" | "boosted" | "noise" | "hurtAge">,
): boolean =>
  has(who, "ghost") && who.noise >= BOOST.shown && who.hurtAge >= BOOST.shown;

/** Où un bot irait en prendre un ; nul s'il n'en a pas envie */
export function craving(
  bot: Fighter,
  boosts: readonly Boost[],
  nav: Nav,
  rng: Rng,
): Boost | null {
  if (!boosts.some(({ wait }) => wait === 0) || !allowed(bot)) {
    return null;
  }
  if (boostOf(bot) || rng() > BOOST.greed) {
    return null;
  }
  const { x, z } = bot.body;
  let best: Boost | null = null;
  let least: number = BOOST.near;
  for (const boost of boosts) {
    const far = Math.hypot(boost.x - x, boost.z - z);
    if (boost.wait === 0 && far < least) {
      const cell = nav.near(boost.x, boost.y, boost.z);
      if (cell >= 0 && Math.abs(nav.height(cell) - boost.y) < 0.5) {
        [best, least] = [boost, far];
      }
    }
  }
  return best;
}
