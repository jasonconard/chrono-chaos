import type { Ray } from "./ray";
import type { Handicap } from "./handicap";
import type { BoostKind } from "./boosts";
import type { Stunt } from "./perks";
import type { Brain } from "./bot";
import { CASTS, CastId, UNDEAD, Undead } from "./cast";
import type { Custom } from "./look";
import { Player, createPlayer } from "./player";
import type { Spot } from "./room";
import { createRng } from "./rng";
import { REVOLVER, Weapon, WeaponDef, createWeapon } from "./weapon";
import type { Side, Zone } from "./zones";

export { CAST, CASTS } from "./cast";
export type { CastId } from "./cast";

/** `count` personnages tous différents, tirés au sort ; `without` : déjà pris */
export function drawCast(
  seed: number,
  count: number,
  without: readonly CastId[] = [],
): CastId[] {
  const rng = createRng(seed);
  const left = CASTS.filter((cast) => !without.includes(cast));
  return Array.from(
    { length: Math.min(count, left.length) },
    () => left.splice(Math.floor(rng() * left.length), 1)[0]!,
  );
}

export const FIGHT = {
  health: 100,
  respawn: 3.2,
  /** Protection après une réapparition (s) */
  safe: 1.2,
  /** Temps sans être touché avant que la santé remonte (s), puis points par s */
  /** À bout : halo rouge et souffle court */
  low: 35,
  /** Les bots font moins mal que le joueur */
  botStrength: 0.5,
  /** Place prise au sol, entre deux combattants (m) */
  gap: 0.75,
} as const;

/** Réaction en cours à un tir : elle occupe tout le corps */
export interface Gag {
  readonly zone: Zone;
  readonly side: Side;
  since: number;
  readonly length: number;
  /** Direction du recul, vers l'opposé du tireur */
  readonly awayX: number;
  readonly awayZ: number;
  /** Il s'étale de tout son long, puis se relève (perks.ts) */
  readonly fall?: boolean;
}

/** Un des deux camps, en équipe */
export type Camp = 0 | 1;

/** Quelqu'un dans la partie : joueur ou bot, même corps et mêmes règles */
export interface Fighter {
  readonly id: number;
  name: string;
  /** Pour un personnage créé : celui dont il a le corps */
  readonly cast: CastId;
  /** Son apparence, s'il a été créé par le joueur */
  made: Custom | null;
  /** Nul hors du mode en équipe */
  camp: Camp | null;
  body: Player;
  /** Celle avec laquelle il arrive, puis celle en main et les autres, rangées */
  readonly start: WeaponDef;
  weapon: Weapon;
  bag: Weapon[];
  health: number;
  /** Ce que son armure peut encore encaisser */
  armor: number;
  alive: boolean;
  /** Temps vivant, ou depuis la mort (s) */
  since: number;
  /** Temps depuis le dernier tir reçu (s) */
  hurtAge: number;
  safe: number;
  /** Le doigt déjà sur la détente */
  pressed: boolean;
  /** Où pointe son arme, si ce n'est pas là où il regarde : dans un casque, sa main */
  aim?: Ray | null;
  kills: number;
  deaths: number;
  /** Secondes à tenir le sablier, ou à échapper au virus */
  points: number;
  /** Vies rendues : en horde à plusieurs, une vague finie relève ceux qui n'en ont plus */
  extra: number;
  /** Zones prises, ou combattants contaminés */
  deeds: number;
  /** Il a le virus : mains nues, mais plus rapide */
  sick: boolean;
  /** Le Colosse : bien plus grand, et seul contre tous */
  giant: boolean;
  /** Celui qu'on protège : il encaisse plus, et ne revient pas */
  vip: boolean;
  /** Mort-vivant : un tir à la tête la fait sauter ; nul pour les vivants */
  undead: Undead | null;
  /** Abattu de cette façon : le corps marche encore un peu, sans tête */
  headless: boolean;
  /** Assommé, il se relèvera (stealth.ts) */
  asleep: boolean;
  /** Abattu, son corps reste à terre : un collègue peut le trouver (stealth.ts) */
  stays: boolean;
  /** Il est de la horde : il griffe à mains nues, et revient quand elle l'appelle */
  feral: boolean;
  /** Les talismans qu'il porte (wards.ts) */
  charms: number;
  /** Avant son prochain coup de griffes (s) */
  clawing: number;
  /** Son atout dans la horde, et où en est son geste */
  stunt: Stunt | null;
  /** Pressé par un hurlement, encore ce temps (s) */
  hasty: number;
  /** Pris dans la soie de Veuve Filandre, encore ce temps (s) */
  snared: number;
  /** Compte à rebours : ce qu'il lui reste à vivre (s) ; infini dans les autres modes */
  clock: number;
  /** Le bonus en cours, et ce qu'il en reste (s) ; à lire par boostOf (boosts.ts) */
  boost: BoostKind | null;
  boosted: number;
  /** Temps depuis son dernier tir (s) */
  noise: number;
  gag: Gag | null;
  /** Où la balle mortelle a touché : la chute en dépend */
  fatal: Zone;
  killer: Fighter | null;
  /** Le dernier à l'avoir touché : une chute dans le vide lui revient */
  foe: Fighter | null;
  /** Un humain garde toujours la main : pas de gag */
  human: boolean;
  /** Déplacé par un autre appareil : son corps vient du réseau */
  remote: boolean;
  brain: Brain | null;
  strength: number;
  /** Celui d'un joueur ; un bot a son niveau */
  handicap: Handicap | null;
}

/** Celui dont il a la voix */
export const voiceIn = ({ cast, made }: Fighter): CastId => made?.voice ?? cast;

export function createFighter(
  id: number,
  name: string,
  cast: CastId,
  spot: Spot,
  brain: Brain | null,
  start: WeaponDef = REVOLVER,
): Fighter {
  return {
    ...{
      id,
      name,
      cast,
      brain,
      camp: null,
      made: null,
      body: createPlayer(spot),
    },
    ...{ weapon: createWeapon(start), health: FIGHT.health, armor: 0 },
    alive: true,
    ...{ start, bag: [] },
    pressed: false,
    ...{ since: 0, hurtAge: Infinity, safe: 0, kills: 0, deaths: 0 },
    ...{ points: 0, extra: 0, deeds: 0, sick: false, giant: false, vip: false },
    ...{ undead: UNDEAD[cast] ?? null, headless: false },
    ...{ asleep: false, stays: false },
    charms: 0,
    ...{ feral: false, clawing: 0, stunt: null, hasty: 0, snared: 0 },
    clock: Infinity,
    ...{ boost: null, boosted: 0, noise: Infinity },
    ...{ gag: null, fatal: "torso", killer: null, foe: null },
    ...{ human: brain === null, remote: false },
    strength: brain ? FIGHT.botStrength : 1,
    handicap: null,
  };
}

/** Remet sur pied à cet endroit, sans toucher au score */
export function revive(fighter: Fighter, spot: Spot): void {
  fighter.body = createPlayer(spot);
  fighter.weapon = createWeapon(fighter.start);
  fighter.bag = [];
  fighter.health = FIGHT.health;
  fighter.armor = 0;
  fighter.alive = true;
  fighter.headless = fighter.asleep = fighter.stays = false;
  fighter.clawing = 0;
  fighter.hasty = 0;
  fighter.snared = 0;
  fighter.boosted = 0;
  fighter.noise = Infinity;
  fighter.since = 0;
  fighter.hurtAge = Infinity;
  fighter.safe = FIGHT.safe;
  fighter.gag = null;
  fighter.killer = null;
  fighter.foe = null;
}

/** Fait passer le temps : protection, fin de la réaction */
export function stepFighter(fighter: Fighter, dt: number): void {
  fighter.since += dt;
  fighter.hurtAge += dt;
  fighter.noise += dt;
  fighter.boosted = Math.max(0, fighter.boosted - dt);
  fighter.snared = Math.max(0, fighter.snared - dt);
  fighter.safe = Math.max(0, fighter.safe - dt);
  const { gag } = fighter;
  if (gag && (gag.since += dt) >= gag.length) {
    fighter.gag = null;
  }
}
