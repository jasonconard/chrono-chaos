import type { TuneId } from "../audio/tunes";
import type { Device } from "../input/actions";
import type { PlayState } from "../net/play";
import type { BoostKind } from "../sim/boosts";
import type { Mode } from "../sim/stance";
import type { WeaponDef } from "../sim/weapon";
import type { GameMode } from "../sim/world";
import type { Death } from "./death-show";
import type { Result } from "./ligue";
import type { Medal, Outcome } from "./medals";
import type { Rank, ZoneState } from "./standings";
import type { StealthHud, StealthTale } from "./stealth-hud";

/** Le dernier tir au but. Un nouvel objet à chaque fois. */
export interface HitMark {
  readonly id: number;
  /** Mouche d'une cible, ou tête d'un adversaire */
  readonly bull: boolean;
  readonly down: boolean;
}

/** Le dernier coup reçu. `angle` : 0 devant, positif vers la droite (rad) */
export interface Hurt {
  readonly id: number;
  readonly angle: number;
}

/**
 * Un bout de phrase. `side` : c'est un nom, écrit en gras ; en équipe, à la couleur de
 * son camp.
 */
export interface Part {
  readonly text: string;
  readonly side?: "us" | "them" | null;
}

/** Une petite ligne sous le score : qui a eu qui */
export interface Line {
  readonly id: number;
  readonly parts: readonly Part[];
}

export interface Notice {
  readonly id: number;
  readonly text: string;
  /** Le même texte, quand des noms y sont en couleur */
  readonly parts?: readonly Part[];
  /** Une grosse annonce : elle arrive en zoom */
  readonly big?: boolean;
  /** Compte à rebours : les secondes gagnées, ou perdues */
  readonly gain?: number;
  /** Une alerte : elle reste entière tant que le danger dure */
  readonly held?: boolean;
}

/** Ce que fait le bouton d'action */
type Hint =
  | "Assommer"
  | "Ouvrir"
  | "Fermer"
  | "Appuyer"
  | "Talisman"
  | "Tourelle"
  | "Caméras"
  | "Quitter";

/** Derrière un ordinateur : le rang de la caméra, parmi celles qui marchent encore */
export interface CameraLook {
  readonly at: number;
  readonly of: number;
}

/** Ce que le HUD sait du jeu. Envoyé seulement quand une valeur change. */
export interface HudState {
  readonly paused: boolean;
  /** L'état de la partie en ligne ; nul hors ligne */
  readonly online: PlayState | null;
  readonly device: Device;
  /** Souris capturée par le jeu */
  readonly locked: boolean;
  /** Au clavier, il va au pas au lieu de courir */
  readonly walks: boolean;
  readonly firing: boolean;
  readonly weapon: WeaponDef["id"];
  /** L'arme suivante ; nulle s'il n'en porte qu'une */
  readonly other: WeaponDef["id"] | null;
  /** L'arc : au repos, en train de se tendre, ou tendu à fond ; et en combien (s) */
  readonly draw: "none" | "pull" | "full";
  readonly drawTime: number;
  readonly alive: boolean;
  readonly stance: Mode;
  /** Un obstacle est assez près pour se couvrir */
  readonly shelter: boolean;
  /** Ce que ferait un appui sur ce qui est devant soi ; nul s'il n'y a rien */
  readonly door: Hint | null;
  /** À la tourelle ou derrière une caméra : sa chaleur, de 0 à 100 ; bloquée à 100 */
  readonly heat?: number | null;
  /** Le même objet tant qu'on regarde par la même caméra ; nul : par ses yeux */
  readonly camera?: CameraLook | null;
  /** 0 à 100 */
  readonly health: number;
  /** 0 : pas d'armure */
  readonly armor: number;
  /** Les talismans qu'il porte (Horde des yōkai) */
  readonly charms?: number;
  /** Le bonus en cours, et les secondes qui restent */
  readonly boost?: HudBoost | null;
  /** À bout, de 0 à 1 : la force du halo rouge */
  readonly peril: number;
  readonly ammo: number;
  /** Munitions portées en plus */
  readonly spare: number;
  /** Corps à corps ou tourelle : ni munitions ni rechargement */
  readonly melee: boolean;
  readonly magazine: number;
  readonly reloading: boolean;
  readonly mode: GameMode;
  /** Cibles, ou ce que compte `Scoreboard` : points, points du camp ou vies */
  readonly score: number;
  /** Partie seulement : points à atteindre, ma place, le mieux placé des autres, secondes restantes */
  readonly goal: number | null;
  readonly place: number;
  /** Un défi : ce que compte le score */
  readonly unit?: string;
  readonly rival: string;
  readonly rivalScore: number;
  /** Le sablier et le virus : où en est l'objectif */
  readonly quest?: string;
  /** Le morceau de la partie ; nul s'il n'y en a pas */
  readonly tune?: TuneId | null;
  /** Vide hors du mode « Zones » */
  readonly zones?: readonly ZoneState[];
  /** Contaminé : mains nues */
  readonly sick?: boolean;
  /** Infini : sans limite, on montre plutôt le temps écoulé. En compte à rebours : mon chrono */
  readonly left: number;
  readonly played: number;
  readonly mark: HitMark | null;
  readonly hurt: Hurt | null;
  readonly notice: Notice | null;
  /** Le dernier coup des autres */
  readonly line?: Line | null;
  /** Éliminé : le nom de celui qu'on regarde jouer */
  readonly watching: string | null;
  /** Le classement, une fois la partie finie */
  readonly ranks: readonly Rank[] | null;
  /** Une épreuve : la médaille à viser et ce qu'elle demande ; nul après l'or */
  readonly aim?: { readonly medal: Medal; readonly line: string } | null;
  /** Une épreuve finie, jugée */
  readonly result?: Result | null;
  /** Le défi d'une carte construite est fini : ce qu'on y a fait */
  readonly tried?: Outcome | null;
  /** L'infiltration : où l'on en est, et ce que pensent les gardes ; nul ailleurs */
  readonly stealth?: StealthHud | null;
  /** Son décompte, une fois au coffre */
  readonly tale?: StealthTale | null;
  /** Le radar est dans les règles de cette partie */
  readonly radar?: boolean;
  /** Mort : la scène à montrer, un nouvel objet à chaque fois */
  readonly death?: Death | null;
  /** Le ralenti du dernier coup : ce qu'il raconte */
  readonly finale: string | null;
}

/** Un bonus à l'écran ; le même objet tant que la seconde ne change pas */
export interface HudBoost {
  readonly kind: BoostKind;
  readonly left: number;
}

export const sameHud = (a: HudState, b: HudState): boolean =>
  (Object.keys(a) as (keyof HudState)[]).every((key) => a[key] === b[key]);

/** Compte à rebours : en dessous, le chrono s'alarme (s) */
export const ALARM = 10;

/** Des secondes en « 2:05 » */
export const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
