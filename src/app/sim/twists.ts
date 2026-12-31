import { LAST, dry, nextWeapon } from "./arsenal";
import { FIGHT, type Camp, type Fighter } from "./fighter";
import { createWeapon, type WeaponId } from "./weapon";
import { hurt, type World, type WorldEvent } from "./world";

/** Les règles tordues des épreuves (game/trials.ts). Seul contre des bots : jamais en ligne. */
export interface Twists {
  /** En équipe : combien nous sommes, moi compris ; les autres sont en face */
  readonly allies?: number;
  /** Jamais plus d'une balle dans mon chargeur */
  readonly single?: true;
  /** Seuls les coups à la tête blessent, pour tout le monde */
  readonly headOnly?: true;
  /** Rester immobile me coûte de la santé */
  readonly restless?: true;
  /** Chaque victime me coûte l'arme que j'ai en main */
  readonly disarm?: true;
  /** Ma seule arme : je n'en ramasse aucune autre */
  readonly only?: WeaponId;
  /** Ma réserve ne s'épuise jamais ; je recharge quand même */
  readonly endless?: true;
  /** Virus : le premier contaminé est un bot */
  readonly healthy?: true;
  /** Planète K : la tempête revient deux fois plus souvent (storm.ts) */
  readonly stormy?: true;
}

/** Ce dont ces règles se souviennent d'un pas à l'autre */
export interface Strain {
  /** Depuis quand je ne bouge plus (s), et avant la prochaine piqûre */
  still: number;
  sting: number;
  /** Une victime de plus : l'arme s'en va au prochain pas */
  strip: boolean;
}

export const TWIST = {
  /** Immobile : avant la première piqûre, puis entre deux (s) */
  patience: 1.2,
  every: 0.5,
  sting: 9,
  /** En dessous, on ne bouge pas (m/s) */
  pace: 1.5,
} as const;

export const createStrain = (): Strain => ({
  ...{ still: 0, sting: 0, strip: false },
});

/** Son camp, et sa place dans son camp */
export const sideOf = (
  place: number,
  allies: number | undefined,
): readonly [camp: Camp, rank: number] =>
  allies === undefined
    ? // (un sur deux : les camps ont le même nombre, ou un de plus pour le premier)
      [place % 2 === 0 ? 0 : 1, Math.floor(place / 2)]
    : place < allies
      ? [0, place]
      : [1, place - allies];

/** Son camp, sa place dans ce camp, et sa place parmi tous */
export type Seat = readonly [camp: Camp, rank: number, place: number];

/** Les joueurs où ils veulent (`camps`), puis chaque bot dans le camp le moins nombreux */
export function seatsOf(
  count: number,
  allies: number | undefined,
  camps?: readonly Camp[],
): readonly Seat[] {
  if (!camps) {
    return Array.from({ length: count }, (_, i) => [...sideOf(i, allies), i]);
  }
  const filled: [number, number] = [0, 0];
  for (const camp of camps) {
    filled[camp]++;
  }
  const ranks: [number, number] = [0, 0];
  return Array.from({ length: count }, (_, i) => {
    let camp = camps[i];
    if (camp === undefined) {
      camp = filled[1] < filled[0] ? 1 : 0;
      filled[camp]++;
    }
    return [camp, ranks[camp]++, i];
  });
}

type Emit = (event: WorldEvent) => void;

/** Avant que chacun n'agisse */
export function stepTwists(world: World, dt: number, emit: Emit): void {
  const { twists, strain, me } = world;
  if (!twists) {
    return;
  }
  if (!me.alive) {
    Object.assign(strain, createStrain());
    return;
  }
  if (strain.strip) {
    strain.strip = false;
    strip(me, emit);
  }
  if (twists.single) {
    unload(me);
  }
  if (twists.restless) {
    const { vx, vz } = me.body;
    const moving = Math.hypot(vx, vz) > TWIST.pace;
    strain.still = moving ? 0 : strain.still + dt;
    strain.sting = Math.max(0, strain.sting - dt);
    if (strain.still > TWIST.patience && strain.sting === 0) {
      strain.sting = TWIST.every;
      hurt(world, me, me, "leg", "R", TWIST.sting, emit, "burn");
    }
  }
}

/** L'arme en main s'en va ; il reste la suivante, puis la poêle */
function strip(who: Fighter, emit: Emit): void {
  if (who.weapon.def === LAST) {
    return;
  }
  const next = nextWeapon(who);
  who.bag = who.bag.filter((one) => one !== next && !dry(one));
  who.weapon = next ?? createWeapon(LAST);
  emit({ type: "swap", who });
}

/** Une seule balle reste engagée ; les autres rejoignent la réserve */
export function unload({ weapon }: Pick<Fighter, "weapon">): void {
  if (weapon.def.melee || weapon.ammo === 0) {
    return;
  }
  weapon.spare += weapon.ammo - 1;
  weapon.ammo = 1;
  // (un fusil à pompe s'arrête à la première cartouche)
  weapon.reloading = 0;
  weapon.wanted = false;
}

/** À bout de patience : de quoi prévenir le joueur avant la piqûre */
export const fidgety = ({ twists, strain, me }: World): boolean =>
  !!twists?.restless &&
  me.alive &&
  me.health <= FIGHT.health &&
  strain.still > TWIST.patience * 0.4;
