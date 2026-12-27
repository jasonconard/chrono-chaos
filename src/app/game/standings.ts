import { colossusQuest } from "./colossus-tale";
import { escortQuest } from "./escort-tale";
import { heistQuest } from "./heist-tale";
import type { CastId } from "../sim/cast";
import { Award, tell } from "../sim/feats";
import { leftOf, timesOf } from "../sim/drill";
import type { Fighter } from "../sim/fighter";
import { remaining } from "../sim/horde";
import { type Area, sided } from "../sim/quests";
import {
  byRank,
  campTotal,
  isOut,
  livesLeft,
  standing,
  wins,
} from "../sim/score";
import { type Handicap, carried } from "../sim/handicap";
import type { Look } from "../sim/look";
import { fidgety } from "../sim/twists";
import type { GameMode, World } from "../sim/world";

export interface Rank {
  readonly name: string;
  readonly cast: CastId;
  /** Le numéro d'un personnage créé ; nul pour la troupe */
  readonly made: string | null;
  /** Son apparence, s'il est créé */
  readonly look: Look | null;
  readonly kills: number;
  readonly deaths: number;
  readonly me: boolean;
  /** Celui d'un joueur, s'il a compté ; absent : aucun */
  readonly handicap?: Handicap;
  /** De mon camp ; nul hors du mode en équipe */
  readonly mine: boolean | null;
  /** Vies restantes ; nulles hors de la survie */
  readonly lives: number | null;
  /** Combien de temps il a tenu (s) ; nul hors du compte à rebours */
  readonly held: number | null;
  /** Secondes avec le sablier, ou sans le virus ; zones prises, ou contaminés */
  readonly points?: number;
  /** En horde : la vague atteinte */
  readonly wave?: number;
  readonly deeds?: number;
  /** Les points de son camp */
  readonly total?: number;
  readonly won?: boolean;
  /** Ses succès, et ce qui les explique ; vide tant qu'ils ne sont pas connus */
  readonly feats: readonly { name: string; line: string }[];
}

/** Du meilleur au dernier, camp par camp en équipe */
export const standings = (
  world: World,
  awards: readonly Award[] = [],
): readonly Rank[] =>
  // (la horde n'a pas de classement)
  world.fighters
    .filter((f) => !f.feral)
    .sort(byRank(world))
    .map((f) => ({
      ...{
        name: f.name,
        cast: f.cast,
        made: f.made?.id ?? null,
        look: f.made?.look ?? null,
        kills: f.kills,
        deaths: f.deaths,
        me: f === world.me,
        ...(world.rules.lethal ? {} : carried(f.handicap)),
        wave: world.siege?.wave,
        ...{ points: f.points, deeds: f.deeds, won: wins(world, f) },
        ...sideOf(world, f),
        lives: world.rules.mode === "survival" ? livesLeft(world, f) : null,
        held: world.rules.mode === "countdown" ? heldBy(world, f) : null,
        feats: awards
          .filter(({ who }) => who === f.id)
          .map((award) => tell(award, world)),
      },
    }));

/** Au virus, on change de camp : ce n'est pas une équipe */
const sideOf = (world: World, { camp }: Fighter) =>
  sided(world.rules.mode) && camp !== null
    ? { mine: camp === world.me.camp, total: campTotal(world, camp) }
    : { mine: null };

const heldBy = (world: World, who: Fighter): number =>
  (world.match?.played ?? 0) - (isOut(world, who) ? who.since : 0);

/** Ma place, et le mieux placé des autres */
export function placeOf(world: World) {
  const { fighters, me } = world;
  const order = byRank(world);
  let place = 1;
  let rival: Fighter | null = null;
  for (const other of fighters) {
    if (other !== me) {
      place += order(other, me) < 0 ? 1 : 0;
      rival = !rival || order(other, rival) < 0 ? other : rival;
    }
  }
  return { place, rival };
}

/** Le score en cours, tel que le montre le haut de l'écran */
export interface Scoreboard {
  readonly mode: GameMode;
  /** Mes points, ceux de mon camp, ou mes vies */
  readonly score: number;
  readonly goal: number;
  readonly place: number;
  /** Un défi : ce que compte le score */
  readonly unit?: string;
  /** À qui se comparer ; quand on peut être éliminé, combien sont encore debout */
  readonly rival: string;
  readonly rivalScore: number;
  /** Où en est l'objectif, en une phrase */
  readonly quest?: string;
  readonly zones?: readonly ZoneState[];
  /** Le temps d'une manche (s), quand ce n'est pas celui de la partie */
  readonly left?: number;
}

type Side = "us" | "them" | null;

/** Une zone vue par mon camp ; `taken` : où en est sa prise (0 à 1) */
export interface ZoneState {
  readonly side: Side;
  readonly taker: Side;
  readonly taken: number;
}

function zoneOf({ owner, taker, taken }: Area, { camp }: Fighter): ZoneState {
  const side = (of: number | null): Side =>
    of === null ? null : of === camp ? "us" : "them";
  const part = Math.floor(taken * 10) / 10;
  return {
    ...{ side: side(owner), taken: part },
    taker: part > 0 ? side(taker) : null,
  };
}

export function scoreboard(world: World): Scoreboard {
  const { rules, fighters, me, sand, siege } = world;
  const { mode, goal, points, bags } = rules;
  if (world.drill) {
    const { plan, score, rings, next } = world.drill;
    const left = leftOf(world);
    const times = timesOf(world.drill);
    const race = plan.kind === "race";
    const base = { mode, goal: 1, place: 1, score: race ? next : score };
    return {
      ...base,
      unit: race ? `/ ${rings.length} anneaux` : `point${score > 1 ? "s" : ""}`,
      rival: plan.kind === "smash" ? `restant${left > 1 ? "s" : ""}` : "",
      rivalScore: left,
      quest: times > 1 ? `Points ×${times}` : undefined,
    };
  }
  if (sided(mode)) {
    const score = campTotal(world, me.camp!);
    const rivalScore = campTotal(world, me.camp === 0 ? 1 : 0);
    const place = score < rivalScore ? 2 : 1;
    const board = { mode, score, place, rival: "Eux", rivalScore };
    if (world.escort) {
      return {
        ...{ ...board, goal: 1, quest: escortQuest(world) },
        ...{ score: Math.floor(score), rivalScore: Math.floor(rivalScore) },
        left: world.escort.left,
      };
    }
    if (mode === "heist") {
      return { ...board, goal: bags, quest: heistQuest(world) };
    }
    return mode === "zones"
      ? {
          ...{ ...board, goal: points },
          zones: world.areas.map((area) => zoneOf(area, me)),
        }
      : { ...board, goal };
  }
  if (mode === "virus") {
    const sick = fighters.filter((f) => f.sick).length;
    return {
      ...{ mode, goal, place: 1, score: fighters.length - sick },
      ...{ rival: `contaminé${sick > 1 ? "s" : ""}`, rivalScore: sick },
      quest: me.sick ? "Touchez les sains !" : "Ne vous laissez pas toucher",
    };
  }
  if (siege) {
    const left = remaining(world);
    const lives = livesLeft(world, me);
    const s = me.points > 1 ? "s" : "";
    return {
      ...{ mode, goal, place: 1, score: siege.wave },
      ...{ rival: `restant${left > 1 ? "s" : ""}`, rivalScore: left },
      quest: siege.resting
        ? `Prochaine vague dans ${Math.max(0, Math.ceil(siege.wait))} s`
        : `${me.points} point${s} · ${lives} vie${lives > 1 ? "s" : ""}`,
    };
  }
  const { place, rival } = placeOf(world);
  if (world.reign) {
    return {
      ...{ mode, place, goal: points, score: Math.floor(me.points) },
      rival: rival?.name ?? "",
      rivalScore: Math.floor(rival?.points ?? 0),
      quest: colossusQuest(world),
    };
  }
  if (sand) {
    const { holder } = sand;
    return {
      ...{ mode, place, goal: points, score: Math.floor(me.points) },
      rival: rival?.name ?? "",
      rivalScore: Math.floor(rival?.points ?? 0),
      quest: !holder
        ? "Le sablier attend preneur"
        : holder === me
          ? "Vous avez le sablier : tenez bon !"
          : `${holder.name} a le sablier`,
    };
  }
  if (mode === "survival") {
    return {
      ...{ mode, place, score: livesLeft(world, me), goal: rules.lives },
      ...{ rival: "debout", rivalScore: standing(world) },
    };
  }
  if (mode === "countdown") {
    return {
      ...{ mode, place, goal, score: me.kills },
      ...{ rival: "debout", rivalScore: standing(world) },
    };
  }
  return {
    ...{ mode, place, goal, score: me.kills },
    ...{ rival: rival?.name ?? "", rivalScore: rival?.kills ?? 0 },
    quest: fidgety(world) ? "Bougez !" : undefined,
  };
}
