import type { MatchRules } from "../game/match-rules";
import type { Parcel } from "../game/parcel";
import type { CastId } from "../sim/cast";
import type { Camp } from "../sim/fighter";
import type { Persona, PlayerInput, World, WorldEvent } from "../sim/world";
import type { Award } from "../sim/feats";
import type { MapId } from "../sim/maps";
import type { WeaponSet } from "../sim/armory";
import type { LinkInfo } from "./link";

/** `waiting` : les autres chargent ; `away` : l'hôte ne répond plus ; `lost` : fini */
export type PlayState = "waiting" | "on" | "away" | "lost";

export type Emit = (event: WorldEvent) => void;

/** Une partie en ligne, vue par le jeu : elle remplace le pas de simulation */
export interface Play {
  readonly state: PlayState;
  /** Vrai si cet appareil peut relancer une partie */
  readonly host: boolean;
  /** Reçoit les nouvelles à afficher : départs, retours */
  say: (text: string) => void;
  /** Appelé quand une nouvelle partie commence */
  onAgain: () => void;
  /** L'hôte partage les succès de la partie ; les autres les reçoivent */
  honour(awards: readonly Award[]): void;
  onHonour: (awards: readonly Award[]) => void;
  step(input: PlayerInput, dt: number, emit: Emit): void;
  again(): void;
  /** Le jeu passe en arrière-plan, ou en revient */
  away(on: boolean): void;
  info(): Promise<LinkInfo>;
  leave(): void;
}

/** Ce que tous les appareils doivent savoir pour construire la même partie */
export interface Plan {
  readonly seed: number;
  readonly humans: readonly Persona[];
  /** Le camp de chaque joueur, dans les modes à deux camps */
  readonly camps: readonly Camp[];
  /** De la troupe, ou créés par l'hôte */
  readonly bots: readonly (CastId | Persona)[];
  readonly rules: MatchRules;
  /** Les armes de la carte, choisies par l'hôte */
  readonly set: WeaponSet;
  /** La carte, déjà tirée au sort s'il le fallait */
  readonly map: MapId;
  /** Le numéro de la carte créée où l'on joue ; `map` n'en donne alors que l'époque */
  readonly craft: number | null;
}

/** Ma place dans une partie prête à commencer */
export interface Party {
  readonly plan: Plan;
  readonly me: number;
  readonly host: boolean;
  /** La carte créée où l'on joue, la même chez tous ; nulle sur une officielle */
  readonly parcel: Parcel | null;
  join(world: World): Play;
  /** On en sort, commencée ou non : l'hôte y met fin pour tous, un invité part seul */
  leave(): void;
}

/** Un état sur deux pas : 30 par seconde */
export const EVERY = 2;
