import type { Brain } from "./bot";
import { Player, createPlayer } from "./player";
import type { Spot } from "./room";
import { createRng } from "./rng";
import { REVOLVER, Weapon, createWeapon } from "./weapon";
import type { Build, Side, Zone } from "./zones";

export type CastId =
  "cowboy" | "rosa" | "rascasse" | "noel" | "alba" | "anselme" | "johnny";

/** Les voix enregistrées (cris) : un personnage peut emprunter celle d'un autre */
export type Voice = "cowboy" | "rosa" | "rascasse";

export interface Role extends Build {
  readonly name: string;
  readonly voice: Voice;
}

export const CAST: Readonly<Record<CastId, Role>> = {
  cowboy: { name: "Le Cow-boy", voice: "cowboy", legs: 0.13 },
  rosa: { name: "Rosa", voice: "rosa", legs: 0.26 },
  rascasse: { name: "Rascasse", voice: "rascasse", legs: 0.18 },
  noel: { name: "Père Noël", voice: "rascasse", legs: 0.15, belly: 0.3 },
  alba: { name: "Capitaine Alba", voice: "rosa", legs: 0.2 },
  anselme: { name: "Anselme", voice: "cowboy", legs: 0.12 },
  johnny: { name: "Johnny Flamingo", voice: "cowboy", legs: 0.14 },
};

export const CASTS = Object.keys(CAST) as readonly CastId[];

/** `count` personnages tous différents, tirés au sort */
export function drawCast(seed: number, count: number): CastId[] {
  const rng = createRng(seed);
  const left = [...CASTS];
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
  healDelay: 5,
  heal: 14,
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
}

/** Quelqu'un dans la partie : joueur ou bot, même corps et mêmes règles */
export interface Fighter {
  readonly id: number;
  name: string;
  readonly cast: CastId;
  body: Player;
  weapon: Weapon;
  health: number;
  alive: boolean;
  /** Temps vivant, ou depuis la mort (s) */
  since: number;
  /** Temps depuis le dernier tir reçu (s) */
  hurtAge: number;
  safe: number;
  kills: number;
  deaths: number;
  gag: Gag | null;
  /** Où la balle mortelle a touché : la chute en dépend */
  fatal: Zone;
  killer: Fighter | null;
  /** Un humain garde toujours la main : pas de gag */
  human: boolean;
  /** Déplacé par un autre appareil : son corps vient du réseau */
  remote: boolean;
  brain: Brain | null;
  strength: number;
}

export function createFighter(
  id: number,
  name: string,
  cast: CastId,
  spot: Spot,
  brain: Brain | null,
): Fighter {
  return {
    ...{ id, name, cast, brain, body: createPlayer(spot) },
    ...{ weapon: createWeapon(REVOLVER), health: FIGHT.health, alive: true },
    ...{ since: 0, hurtAge: Infinity, safe: 0, kills: 0, deaths: 0 },
    ...{ gag: null, fatal: "torso", killer: null },
    ...{ human: brain === null, remote: false },
    strength: brain ? FIGHT.botStrength : 1,
  };
}

/** Remet sur pied à cet endroit, sans toucher au score */
export function revive(fighter: Fighter, spot: Spot): void {
  fighter.body = createPlayer(spot);
  fighter.weapon = createWeapon(REVOLVER);
  fighter.health = FIGHT.health;
  fighter.alive = true;
  fighter.since = 0;
  fighter.hurtAge = Infinity;
  fighter.safe = FIGHT.safe;
  fighter.gag = null;
  fighter.killer = null;
}

/** Fait passer le temps : santé, protection, fin de la réaction */
export function stepFighter(fighter: Fighter, dt: number): void {
  fighter.since += dt;
  fighter.hurtAge += dt;
  fighter.safe = Math.max(0, fighter.safe - dt);
  const { gag } = fighter;
  if (gag && (gag.since += dt) >= gag.length) {
    fighter.gag = null;
  }
  if (fighter.alive && fighter.hurtAge > FIGHT.healDelay) {
    fighter.health = Math.min(FIGHT.health, fighter.health + FIGHT.heal * dt);
  }
}
